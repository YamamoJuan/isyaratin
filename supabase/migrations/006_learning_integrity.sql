-- ============================================================================
-- Migration 006: Learning integrity
-- Purpose: 1. Progress is written by functions only, never by learners directly.
--          2. Which option is right leaves the database only after answering.
--          3. Quizzes are graded one answer at a time; a question pays XP once, ever.
--          4. Locked modules and unfinished exercises are refused here, not just hidden.
-- Safe to run more than once. Changes no existing progress.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Table access
-- ----------------------------------------------------------------------------
drop policy if exists "Users create own enrollments" on public.course_enrollments;
drop policy if exists "Users update own enrollments" on public.course_enrollments;
drop policy if exists "Users upsert own lesson progress" on public.lesson_progress;
drop policy if exists "Users update own lesson progress" on public.lesson_progress;

-- Row level security does not cover truncate, and Supabase grants everything by default.
revoke insert, update, delete, truncate on
  public.course_enrollments, public.lesson_progress, public.quiz_attempts, public.quiz_answers,
  public.xp_transactions, public.user_achievements, public.user_streaks, public.learning_activity
from anon, authenticated;

-- Admins sign in with the same database role, so they cannot read the key through the API either.
revoke select on public.quiz_options, public.quiz_questions from anon, authenticated;
grant select (id, question_id, label, sublabel, pose_id, sort_order)
  on public.quiz_options to anon, authenticated;
grant select (id, lesson_id, prompt, context, target_word, xp_reward, sort_order, is_published, created_at)
  on public.quiz_questions to anon, authenticated;

revoke execute on function public.complete_daily_challenge_secure(text) from public, anon, authenticated;
revoke execute on function public.submit_quiz_attempt_secure(uuid, jsonb) from public, anon, authenticated;

alter table public.quiz_attempts
  add column if not exists status text not null default 'finished' check (status in ('open', 'finished')),
  -- The questions this attempt was started with, so later edits to the quiz cannot change it.
  add column if not exists question_ids uuid[] not null default '{}';

-- ----------------------------------------------------------------------------
-- 2. Streaks: the time zone comes from the learner, and Postgres accepts made-up ones like 'X-100',
--    which moved "today" days ahead. Only the zones offered in the profile count.
-- ----------------------------------------------------------------------------
create or replace function public.update_user_streak_internal(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_today date;
  v_streak record;
  v_current integer;
begin
  select timezone into v_tz from public.profiles where id = p_user_id;
  if v_tz is null or v_tz not in ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura') then
    v_tz := 'Asia/Jakarta';
  end if;
  v_today := (now() at time zone v_tz)::date;

  insert into public.user_streaks (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select * into v_streak from public.user_streaks where user_id = p_user_id for update;

  -- One day later than today happens just after moving to a zone further west.
  -- Anything further ahead was made with a forged zone and starts over.
  if v_streak.last_activity_date in (v_today, v_today + 1) then
    return v_streak.current_streak;
  end if;
  v_current := case when v_streak.last_activity_date = v_today - 1 then v_streak.current_streak + 1 else 1 end;

  update public.user_streaks
  set current_streak = v_current,
      longest_streak = greatest(longest_streak, v_current),
      last_activity_date = v_today,
      updated_at = now()
  where user_id = p_user_id;

  return v_current;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Lessons
-- ----------------------------------------------------------------------------

-- Internal: the lesson if this learner may open it, otherwise an exception. Also enrolls the learner.
create or replace function public.open_lesson_internal(p_user_id uuid, p_lesson_id uuid)
returns table (title text, xp_reward integer, module_id uuid, course_id uuid)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_lesson record;
begin
  if p_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select l.title, l.xp_reward, l.module_id, m.course_id, m.unlock_after_module_id
  into v_lesson
  from public.lessons l
  join public.modules m on m.id = l.module_id
  join public.courses c on c.id = m.course_id
  where l.id = p_lesson_id and l.is_published and m.is_published and c.is_published;
  if not found then
    raise exception 'Pelajaran tidak ditemukan.';
  end if;

  -- An unpublished module cannot be finished, so it locks nothing.
  if exists (
    select 1
    from public.lessons l
    join public.modules m on m.id = l.module_id
    where m.id = v_lesson.unlock_after_module_id and m.is_published and l.is_published
      and not exists (
        select 1 from public.lesson_progress lp
        where lp.user_id = p_user_id and lp.lesson_id = l.id and lp.status = 'completed'
      )
  ) then
    raise exception 'Selesaikan modul sebelumnya dulu.';
  end if;

  insert into public.course_enrollments (user_id, course_id, last_accessed_lesson_id)
  values (p_user_id, v_lesson.course_id, p_lesson_id)
  on conflict (user_id, course_id)
  do update set last_accessed_lesson_id = excluded.last_accessed_lesson_id;

  return query select v_lesson.title, v_lesson.xp_reward, v_lesson.module_id, v_lesson.course_id;
end;
$$;

create or replace function public.start_lesson_secure(p_lesson_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_status text;
begin
  perform public.open_lesson_internal(v_user_id, p_lesson_id);

  insert into public.lesson_progress as lp (user_id, lesson_id, status)
  values (v_user_id, p_lesson_id, 'in_progress')
  on conflict (user_id, lesson_id) do update set
    status = case when lp.status = 'completed' then 'completed' else 'in_progress' end,
    updated_at = now()
  returning lp.status into v_status;

  return jsonb_build_object('lesson_id', p_lesson_id, 'status', v_status);
end;
$$;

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
  v_seconds integer := least(greatest(coalesce(p_time_spent_seconds, 0), 0), 3600);
  v_xp_awarded integer;
  v_module_xp integer := 0;
  v_streak integer;
  v_unlocked jsonb;
begin
  select * into v_lesson from public.open_lesson_internal(v_user_id, p_lesson_id);

  if exists (select 1 from public.quiz_questions where lesson_id = p_lesson_id and is_published)
     and not exists (
       select 1 from public.quiz_attempts
       where user_id = v_user_id and lesson_id = p_lesson_id and status = 'finished'
     )
  then
    raise exception 'Kerjakan latihannya dulu.';
  end if;

  insert into public.lesson_progress as lp (user_id, lesson_id, status, time_spent_seconds, completed_at)
  values (v_user_id, p_lesson_id, 'completed', v_seconds, now())
  on conflict (user_id, lesson_id) do update set
    status = 'completed',
    time_spent_seconds = least(lp.time_spent_seconds::bigint + v_seconds, 2147483647)::integer,
    completed_at = coalesce(lp.completed_at, now()),
    updated_at = now();

  v_xp_awarded := public.award_xp_internal(
    v_user_id, 'lesson_complete', p_lesson_id::text, v_lesson.xp_reward,
    'lesson:' || v_user_id || ':' || p_lesson_id
  );

  if not exists (
    select 1 from public.lessons l
    where l.module_id = v_lesson.module_id and l.is_published
      and not exists (
        select 1 from public.lesson_progress lp
        where lp.user_id = v_user_id and lp.lesson_id = l.id and lp.status = 'completed'
      )
  ) then
    v_module_xp := public.award_xp_internal(
      v_user_id, 'module_complete', v_lesson.module_id::text, 50,
      'module:' || v_user_id || ':' || v_lesson.module_id
    );
  end if;

  if not exists (
    select 1 from public.lessons l
    join public.modules m on m.id = l.module_id
    where m.course_id = v_lesson.course_id and l.is_published and m.is_published
      and not exists (
        select 1 from public.lesson_progress lp
        where lp.user_id = v_user_id and lp.lesson_id = l.id and lp.status = 'completed'
      )
  ) then
    update public.course_enrollments
    set status = 'completed', completed_at = coalesce(completed_at, now())
    where user_id = v_user_id and course_id = v_lesson.course_id;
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

-- ----------------------------------------------------------------------------
-- 4. Quizzes: start, answer one by one, finish
-- ----------------------------------------------------------------------------
create or replace function public.start_quiz_secure(p_lesson_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_question_ids uuid[];
  v_attempt_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select array_agg(id order by sort_order, id) into v_question_ids
  from public.quiz_questions
  where is_published and (p_lesson_id is null or lesson_id = p_lesson_id);
  if v_question_ids is null then
    raise exception 'Belum ada soal untuk kuis ini.';
  end if;

  delete from public.quiz_attempts
  where user_id = v_user_id and status = 'open' and lesson_id is not distinct from p_lesson_id;

  insert into public.quiz_attempts (user_id, lesson_id, score_percent, correct_count, total_questions, status, question_ids)
  values (v_user_id, p_lesson_id, 0, 0, cardinality(v_question_ids), 'open', v_question_ids)
  returning id into v_attempt_id;

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'questions', (
      select jsonb_agg(
        jsonb_build_object(
          'id', q.id,
          'prompt', q.prompt,
          'target_word', q.target_word,
          'options', (
            select coalesce(jsonb_agg(
              jsonb_build_object('id', o.id, 'pose_id', o.pose_id, 'description', o.sublabel)
              order by md5(o.id::text || v_attempt_id::text)
            ), '[]'::jsonb)
            from public.quiz_options o
            where o.question_id = q.id
          )
        )
        order by q.sort_order, q.id
      )
      from public.quiz_questions q
      where q.id = any (v_question_ids)
    )
  );
end;
$$;

create or replace function public.answer_quiz_secure(p_attempt_id uuid, p_question_id uuid, p_option_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt record;
  v_is_correct boolean;
begin
  if auth.uid() is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select * into v_attempt from public.quiz_attempts
  where id = p_attempt_id and user_id = auth.uid()
  for update;
  if not found then
    raise exception 'Kuis tidak ditemukan.';
  end if;
  if v_attempt.status <> 'open' then
    raise exception 'Kuis ini sudah selesai.';
  end if;
  if p_question_id is null or p_question_id <> all (v_attempt.question_ids) then
    raise exception 'Soal kuis tidak ditemukan.';
  end if;

  select is_correct into v_is_correct from public.quiz_answers
  where attempt_id = p_attempt_id and question_id = p_question_id;

  if not found then
    select is_correct into v_is_correct from public.quiz_options
    where id = p_option_id and question_id = p_question_id;
    if not found then
      raise exception 'Pilihan jawaban tidak ditemukan.';
    end if;

    insert into public.quiz_answers (attempt_id, question_id, selected_option_id, is_correct)
    values (p_attempt_id, p_question_id, p_option_id, v_is_correct);
  end if;

  return jsonb_build_object(
    'is_correct', v_is_correct,
    'correct_option_id', (
      select id from public.quiz_options where question_id = p_question_id and is_correct order by sort_order limit 1
    ),
    'explanation', (select explanation from public.quiz_questions where id = p_question_id)
  );
end;
$$;

create or replace function public.finish_quiz_secure(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt record;
  v_answered integer;
  v_correct integer;
  v_score integer;
  v_xp_awarded integer := 0;
  v_streak integer;
  v_unlocked jsonb := '[]'::jsonb;
  v_question record;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select * into v_attempt from public.quiz_attempts
  where id = p_attempt_id and user_id = v_user_id
  for update;
  if not found then
    raise exception 'Kuis tidak ditemukan.';
  end if;

  if v_attempt.status = 'finished' then
    v_correct := v_attempt.correct_count;
    v_score := v_attempt.score_percent;
    v_xp_awarded := v_attempt.xp_awarded;
    select current_streak into v_streak from public.user_streaks where user_id = v_user_id;
  else
    select count(*), count(*) filter (where is_correct) into v_answered, v_correct
    from public.quiz_answers where attempt_id = p_attempt_id;
    if v_answered < v_attempt.total_questions then
      raise exception 'Jawab semua soal dulu.';
    end if;
    v_score := round(v_correct * 100.0 / v_attempt.total_questions);

    -- Always in the same order, so two quizzes finishing at once cannot deadlock.
    for v_question in
      select q.id, q.xp_reward
      from public.quiz_answers a
      join public.quiz_questions q on q.id = a.question_id
      where a.attempt_id = p_attempt_id and a.is_correct
      order by q.id
    loop
      v_xp_awarded := v_xp_awarded + public.award_xp_internal(
        v_user_id, 'quiz_attempt', v_question.id::text, v_question.xp_reward,
        'quiz:' || v_user_id || ':question:' || v_question.id
      );
    end loop;

    update public.quiz_attempts
    set status = 'finished', score_percent = v_score, correct_count = v_correct,
        xp_awarded = v_xp_awarded, completed_at = now()
    where id = p_attempt_id;

    v_streak := public.update_user_streak_internal(v_user_id);

    insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta, metadata)
    values (
      v_user_id, 'quiz_completed', p_attempt_id::text, 'Menyelesaikan kuis (' || v_score || '%)', v_xp_awarded,
      jsonb_build_object(
        'score_percent', v_score, 'correct_count', v_correct, 'total_questions', v_attempt.total_questions
      )
    );

    -- Open attempts keep a score of 0, so the 70% rule in here only ever counts finished ones.
    v_unlocked := public.evaluate_achievements_internal(v_user_id);
  end if;

  return jsonb_build_object(
    'correct_count', v_correct,
    'total_questions', v_attempt.total_questions,
    'score_percent', v_score,
    'xp_awarded', v_xp_awarded,
    'current_streak', coalesce(v_streak, 0),
    'newly_unlocked_achievements', v_unlocked
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Who may call what
-- ----------------------------------------------------------------------------
revoke execute on function public.open_lesson_internal(uuid, uuid) from public, anon, authenticated;

revoke execute on function
  public.start_lesson_secure(uuid),
  public.complete_lesson_secure(uuid, integer),
  public.start_quiz_secure(uuid),
  public.answer_quiz_secure(uuid, uuid, uuid),
  public.finish_quiz_secure(uuid)
from public, anon;
grant execute on function
  public.start_lesson_secure(uuid),
  public.complete_lesson_secure(uuid, integer),
  public.start_quiz_secure(uuid),
  public.answer_quiz_secure(uuid, uuid, uuid),
  public.finish_quiz_secure(uuid)
to authenticated;
