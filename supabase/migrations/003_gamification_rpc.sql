-- ============================================================================
-- Migration 003: Server-Validated Gamification & Progress RPC Functions
-- Purpose: Guarantees idempotent XP awards, timezone-safe streak updates,
--          authoritative quiz grading, module/course completion rollups,
--          and automatic achievement unlocks inside PostgreSQL transactions.
-- ============================================================================

-- Internal: Timezone-aware streak updater
create or replace function public.update_user_streak_internal(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_today date;
  v_last_date date;
  v_current integer;
  v_longest integer;
begin
  select coalesce(timezone, 'Asia/Jakarta') into v_tz
  from public.profiles
  where id = p_user_id;

  v_today := (now() at time zone coalesce(v_tz, 'Asia/Jakarta'))::date;

  insert into public.user_streaks (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select current_streak, longest_streak, last_activity_date
  into v_current, v_longest, v_last_date
  from public.user_streaks
  where user_id = p_user_id
  for update;

  if v_last_date = v_today then
    return v_current;
  elsif v_last_date = (v_today - 1) then
    v_current := v_current + 1;
  else
    v_current := 1;
  end if;

  v_longest := greatest(v_longest, v_current);

  update public.user_streaks
  set current_streak = v_current,
      longest_streak = v_longest,
      last_activity_date = v_today,
      updated_at = now()
  where user_id = p_user_id;

  return v_current;
end;
$$;

-- Internal: Idempotent XP grant (prevents duplicate rewards)
create or replace function public.award_xp_internal(
  p_user_id uuid,
  p_source_type text,
  p_source_id text,
  p_amount integer,
  p_idempotency_key text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted integer := 0;
begin
  if p_amount <= 0 then
    return 0;
  end if;

  insert into public.xp_transactions (user_id, source_type, source_id, amount, idempotency_key)
  values (p_user_id, p_source_type, p_source_id, p_amount, p_idempotency_key)
  on conflict (idempotency_key) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted > 0 then
    return p_amount;
  end if;
  return 0;
end;
$$;

-- Internal: Evaluate & unlock earned achievements
create or replace function public.evaluate_achievements_internal(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lessons_done integer;
  v_streak integer;
  v_quizzes_done integer;
  v_courses_done integer;
  v_daily_done integer;
  v_ach record;
  v_newly_unlocked jsonb := '[]'::jsonb;
  v_inserted integer;
begin
  select count(*) into v_lessons_done
  from public.lesson_progress
  where user_id = p_user_id and status = 'completed';

  select coalesce(current_streak, 0) into v_streak
  from public.user_streaks
  where user_id = p_user_id;

  select count(*) into v_quizzes_done
  from public.quiz_attempts
  where user_id = p_user_id and score_percent >= 70;

  select count(*) into v_courses_done
  from public.course_enrollments
  where user_id = p_user_id and status = 'completed';

  select count(*) into v_daily_done
  from public.xp_transactions
  where user_id = p_user_id and source_type = 'daily_challenge';

  for v_ach in select * from public.achievements loop
    if (v_ach.rule_type = 'lessons_completed' and v_lessons_done >= v_ach.rule_threshold)
       or (v_ach.rule_type = 'streak_days' and v_streak >= v_ach.rule_threshold)
       or (v_ach.rule_type = 'quizzes_completed' and v_quizzes_done >= v_ach.rule_threshold)
       or (v_ach.rule_type = 'courses_completed' and v_courses_done >= v_ach.rule_threshold)
       or (v_ach.rule_type = 'daily_challenges' and v_daily_done >= v_ach.rule_threshold)
    then
      insert into public.user_achievements (user_id, achievement_id)
      values (p_user_id, v_ach.id)
      on conflict (user_id, achievement_id) do nothing;

      get diagnostics v_inserted = row_count;
      if v_inserted > 0 then
        perform public.award_xp_internal(
          p_user_id,
          'achievement',
          v_ach.code,
          v_ach.xp_bonus,
          'achievement:' || p_user_id::text || ':' || v_ach.code
        );

        insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta)
        values (p_user_id, 'achievement_unlocked', v_ach.code, 'Pencapaian dibuka: ' || v_ach.title, v_ach.xp_bonus);

        v_newly_unlocked := v_newly_unlocked || jsonb_build_object(
          'code', v_ach.code,
          'title', v_ach.title,
          'xp_bonus', v_ach.xp_bonus
        );
      end if;
    end if;
  end loop;

  return v_newly_unlocked;
end;
$$;

-- Public RPC: Complete a lesson securely (no client-trusted XP)
create or replace function public.complete_lesson_secure(
  p_lesson_id uuid,
  p_time_spent_seconds integer default 120
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_lesson record;
  v_course_id uuid;
  v_xp_awarded integer := 0;
  v_module_xp integer := 0;
  v_streak integer;
  v_remaining_in_module integer;
  v_remaining_in_course integer;
  v_unlocked jsonb;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select l.id, l.title, l.xp_reward, l.module_id, m.course_id
  into v_lesson
  from public.lessons l
  join public.modules m on m.id = l.module_id
  where l.id = p_lesson_id and l.is_published = true;

  if not found then
    raise exception 'Pelajaran tidak ditemukan.';
  end if;

  v_course_id := v_lesson.course_id;

  -- Ensure enrollment exists
  insert into public.course_enrollments (user_id, course_id, last_accessed_lesson_id)
  values (v_user_id, v_course_id, p_lesson_id)
  on conflict (user_id, course_id)
  do update set last_accessed_lesson_id = excluded.last_accessed_lesson_id;

  -- Mark lesson completed
  insert into public.lesson_progress (user_id, lesson_id, status, time_spent_seconds, completed_at, updated_at)
  values (v_user_id, p_lesson_id, 'completed', greatest(0, p_time_spent_seconds), now(), now())
  on conflict (user_id, lesson_id)
  do update set
    status = 'completed',
    time_spent_seconds = public.lesson_progress.time_spent_seconds + greatest(0, excluded.time_spent_seconds),
    completed_at = coalesce(public.lesson_progress.completed_at, now()),
    updated_at = now();

  -- Idempotent lesson XP
  v_xp_awarded := public.award_xp_internal(
    v_user_id,
    'lesson_complete',
    p_lesson_id::text,
    v_lesson.xp_reward,
    'lesson:' || v_user_id::text || ':' || p_lesson_id::text
  );

  -- Check module completion bonus (50 XP once)
  select count(*) into v_remaining_in_module
  from public.lessons l
  where l.module_id = v_lesson.module_id
    and l.is_published = true
    and not exists (
      select 1 from public.lesson_progress lp
      where lp.user_id = v_user_id and lp.lesson_id = l.id and lp.status = 'completed'
    );

  if v_remaining_in_module = 0 then
    v_module_xp := public.award_xp_internal(
      v_user_id,
      'module_complete',
      v_lesson.module_id::text,
      50,
      'module:' || v_user_id::text || ':' || v_lesson.module_id::text
    );
  end if;

  -- Check course completion
  select count(*) into v_remaining_in_course
  from public.lessons l
  join public.modules m on m.id = l.module_id
  where m.course_id = v_course_id
    and l.is_published = true
    and m.is_published = true
    and not exists (
      select 1 from public.lesson_progress lp
      where lp.user_id = v_user_id and lp.lesson_id = l.id and lp.status = 'completed'
    );

  if v_remaining_in_course = 0 then
    update public.course_enrollments
    set status = 'completed', completed_at = coalesce(completed_at, now())
    where user_id = v_user_id and course_id = v_course_id;
  end if;

  v_streak := public.update_user_streak_internal(v_user_id);

  if v_xp_awarded > 0 then
    insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta)
    values (v_user_id, 'lesson_completed', p_lesson_id::text, 'Menyelesaikan: ' || v_lesson.title, v_xp_awarded + v_module_xp);
  end if;

  v_unlocked := public.evaluate_achievements_internal(v_user_id);

  return jsonb_build_object(
    'xp_awarded', v_xp_awarded + v_module_xp,
    'already_completed', (v_xp_awarded = 0),
    'current_streak', v_streak,
    'newly_unlocked_achievements', v_unlocked
  );
end;
$$;

-- Public RPC: Grade and record a quiz attempt securely
create or replace function public.submit_quiz_attempt_secure(
  p_lesson_id uuid default null,
  p_answers jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item jsonb;
  v_question_id uuid;
  v_option_id uuid;
  v_is_correct boolean;
  v_correct_count integer := 0;
  v_total integer := 0;
  v_score integer := 0;
  v_xp_to_award integer := 0;
  v_xp_awarded integer := 0;
  v_attempt_id uuid;
  v_streak integer;
  v_unlocked jsonb;
  v_today text;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) = 0 then
    raise exception 'Jawaban kuis tidak boleh kosong.';
  end if;

  -- First pass to grade answers
  for v_item in select * from jsonb_array_elements(p_answers) loop
    v_question_id := (v_item ->> 'question_id')::uuid;
    v_option_id := (v_item ->> 'option_id')::uuid;
    v_total := v_total + 1;

    select coalesce(o.is_correct, false) into v_is_correct
    from public.quiz_options o
    where o.id = v_option_id and o.question_id = v_question_id;

    if coalesce(v_is_correct, false) then
      v_correct_count := v_correct_count + 1;
    end if;
  end loop;

  v_score := round((v_correct_count::numeric / greatest(1, v_total)::numeric) * 100)::integer;
  v_xp_to_award := v_correct_count * 25;

  insert into public.quiz_attempts (user_id, lesson_id, score_percent, correct_count, total_questions, xp_awarded)
  values (v_user_id, p_lesson_id, v_score, v_correct_count, v_total, 0)
  returning id into v_attempt_id;

  -- Record individual answers
  for v_item in select * from jsonb_array_elements(p_answers) loop
    v_question_id := (v_item ->> 'question_id')::uuid;
    v_option_id := (v_item ->> 'option_id')::uuid;

    select coalesce(o.is_correct, false) into v_is_correct
    from public.quiz_options o
    where o.id = v_option_id and o.question_id = v_question_id;

    insert into public.quiz_answers (attempt_id, question_id, selected_option_id, is_correct)
    values (v_attempt_id, v_question_id, v_option_id, coalesce(v_is_correct, false));
  end loop;

  -- Idempotency: full quiz XP granted once per day per lesson/general quiz to prevent farming
  v_today := to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM-DD');
  v_xp_awarded := public.award_xp_internal(
    v_user_id,
    'quiz_attempt',
    coalesce(p_lesson_id::text, 'general'),
    v_xp_to_award,
    'quiz:' || v_user_id::text || ':' || coalesce(p_lesson_id::text, 'general') || ':' || v_today
  );

  update public.quiz_attempts
  set xp_awarded = v_xp_awarded
  where id = v_attempt_id;

  v_streak := public.update_user_streak_internal(v_user_id);

  insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta, metadata)
  values (
    v_user_id,
    'quiz_completed',
    v_attempt_id::text,
    'Menyelesaikan kuis (' || v_score || '%)',
    v_xp_awarded,
    jsonb_build_object('score_percent', v_score, 'correct_count', v_correct_count, 'total_questions', v_total)
  );

  v_unlocked := public.evaluate_achievements_internal(v_user_id);

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score_percent', v_score,
    'correct_count', v_correct_count,
    'total_questions', v_total,
    'xp_awarded', v_xp_awarded,
    'current_streak', v_streak,
    'newly_unlocked_achievements', v_unlocked
  );
end;
$$;

-- Public RPC: Daily challenge (once per local day)
create or replace function public.complete_daily_challenge_secure(p_challenge_label text default 'Tantangan Harian')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_tz text;
  v_today text;
  v_xp_awarded integer;
  v_streak integer;
  v_unlocked jsonb;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select coalesce(timezone, 'Asia/Jakarta') into v_tz
  from public.profiles where id = v_user_id;

  v_today := to_char(now() at time zone coalesce(v_tz, 'Asia/Jakarta'), 'YYYY-MM-DD');

  v_xp_awarded := public.award_xp_internal(
    v_user_id,
    'daily_challenge',
    v_today,
    35,
    'daily:' || v_user_id::text || ':' || v_today
  );

  v_streak := public.update_user_streak_internal(v_user_id);

  if v_xp_awarded > 0 then
    insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta)
    values (v_user_id, 'daily_challenge', v_today, 'Menyelesaikan ' || p_challenge_label, v_xp_awarded);
  end if;

  v_unlocked := public.evaluate_achievements_internal(v_user_id);

  return jsonb_build_object(
    'xp_awarded', v_xp_awarded,
    'already_completed', (v_xp_awarded = 0),
    'current_streak', v_streak,
    'newly_unlocked_achievements', v_unlocked
  );
end;
$$;
