-- ============================================================================
-- Migration 008: Learning platform
-- Purpose: 1. Seven kinds of quiz questions, final course quizzes and a daily challenge.
--          2. Learning cards, daily goals, configurable XP, statistics.
--          3. Lessons open one after another, and a course is completed by a practical assessment only.
-- Safe to run more than once, but run it again after repeating 005 or 006. Deletes no learner data.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Configuration
-- ----------------------------------------------------------------------------
create table if not exists public.xp_rules (
  key text primary key,
  amount integer not null check (amount >= 0),
  description text not null default ''
);
insert into public.xp_rules (key, amount, description) values
  ('quiz_complete', 10, 'Lulus sebuah kuis untuk pertama kali'),
  ('quiz_perfect', 10, 'Semua jawaban benar untuk pertama kali di kuis itu'),
  ('daily_challenge', 30, 'Lulus tantangan harian, sekali sehari'),
  ('module_complete', 50, 'Menyelesaikan semua pelajaran sebuah modul'),
  ('course_assessment', 100, 'Lulus ujian praktik sebuah kursus')
on conflict (key) do nothing;

create or replace function public.xp_rule(p_key text) returns integer
language sql stable security definer set search_path = public
as $$ select amount from public.xp_rules where key = p_key $$;

/* The score that passes a quiz. */
create or replace function public.pass_score() returns integer language sql immutable as $$ select 70 $$;

/* The learning day of every streak, goal and challenge. */
create or replace function public.jakarta_day(p_at timestamptz default now()) returns date
language sql stable as $$ select (p_at at time zone 'Asia/Jakarta')::date $$;

alter table public.profiles
  add column if not exists daily_goal_kind text not null default 'xp' check (daily_goal_kind in ('xp', 'lessons', 'questions')),
  add column if not exists daily_goal_target integer not null default 50 check (daily_goal_target between 1 and 500);

alter table public.lessons
  -- Announced, but without verified material yet: cannot be opened and is not required.
  add column if not exists is_coming_soon boolean not null default false;
alter table public.lessons alter column xp_reward set default 20;

-- ----------------------------------------------------------------------------
-- 2. Questions and attempts
-- ----------------------------------------------------------------------------
alter table public.quiz_questions
  add column if not exists kind text not null default 'sign_choice' check (
    kind in ('sign_choice', 'meaning_choice', 'true_false', 'fill_blank', 'matching', 'ordering')
  ),
  -- What the question shows. The video wins when both are set.
  add column if not exists pose_id text,
  add column if not exists video_url text;
alter table public.quiz_options
  add column if not exists video_url text,
  alter column pose_id drop not null,
  alter column pose_id drop default;

-- Labels and their order are the key of some kinds, and the target word of others.
revoke select on public.quiz_options, public.quiz_questions from anon, authenticated;
revoke select (id, question_id, label, sublabel, pose_id, sort_order) on public.quiz_options from anon, authenticated;
revoke select (prompt, context, target_word, xp_reward, created_at) on public.quiz_questions from anon, authenticated;
grant select (id, lesson_id, kind, sort_order, is_published) on public.quiz_questions to anon, authenticated;

alter table public.quiz_attempts
  add column if not exists scope text check (scope in ('lesson', 'mixed', 'course', 'daily')),
  add column if not exists course_id uuid references public.courses(id) on delete set null,
  add column if not exists challenge_day date;
update public.quiz_attempts set scope = case when lesson_id is null then 'mixed' else 'lesson' end where scope is null;
alter table public.quiz_attempts alter column scope set default 'lesson', alter column scope set not null;
alter table public.quiz_answers add column if not exists answer jsonb;
create index if not exists idx_quiz_answers_attempt on public.quiz_answers(attempt_id);

-- ----------------------------------------------------------------------------
-- 3. Learning cards
-- ----------------------------------------------------------------------------
create table if not exists public.learning_cards (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  term text not null,
  meaning text not null,
  note text not null default '',
  pose_id text,
  video_url text,
  sort_order integer not null default 0
);
create index if not exists idx_learning_cards_lesson on public.learning_cards(lesson_id, sort_order);

create table if not exists public.card_reviews (
  user_id uuid not null references public.profiles(id) on delete cascade,
  card_id uuid not null references public.learning_cards(id) on delete cascade,
  understood boolean not null,
  reviewed_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

-- ----------------------------------------------------------------------------
-- 4. Practical assessment
-- ----------------------------------------------------------------------------
create table if not exists public.practical_assessments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null unique references public.courses(id) on delete cascade,
  title text not null,
  instructions jsonb not null default '[]'::jsonb,
  -- [{"label": "ANGKA_1", "title": "Angka 1"}]: every sign that has to be verified.
  tasks jsonb not null default '[]'::jsonb,
  pass_score integer not null default 80 check (pass_score between 1 and 100),
  -- 'ready' only once a tested gesture verifier is connected.
  integration_status text not null default 'pending' check (integration_status in ('pending', 'ready'))
);

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  assessment_id uuid not null references public.practical_assessments(id) on delete cascade,
  status text not null default 'started' check (status in ('started', 'abandoned', 'passed', 'failed')),
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists idx_assessment_attempts_user on public.assessment_attempts(user_id, assessment_id);

create table if not exists public.assessment_results (
  attempt_id uuid primary key references public.assessment_attempts(id) on delete cascade,
  passed boolean not null,
  score integer not null check (score between 0 and 100),
  -- Which model or person judged, and what they found per sign.
  verifier text not null check (verifier <> ''),
  details jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.course_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

-- ----------------------------------------------------------------------------
-- 5. Access
-- ----------------------------------------------------------------------------
alter table public.xp_rules enable row level security;
alter table public.learning_cards enable row level security;
alter table public.card_reviews enable row level security;
alter table public.practical_assessments enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.assessment_results enable row level security;
alter table public.course_certificates enable row level security;

drop policy if exists "XP rules readable" on public.xp_rules;
create policy "XP rules readable" on public.xp_rules for select using (true);
drop policy if exists "Admins manage XP rules" on public.xp_rules;
create policy "Admins manage XP rules" on public.xp_rules for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Cards readable for published lessons" on public.learning_cards;
create policy "Cards readable for published lessons" on public.learning_cards for select
  using (exists (select 1 from public.lessons l where l.id = lesson_id and l.is_published));
drop policy if exists "Admins manage cards" on public.learning_cards;
create policy "Admins manage cards" on public.learning_cards for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Assessments readable for published courses" on public.practical_assessments;
create policy "Assessments readable for published courses" on public.practical_assessments for select
  using (exists (select 1 from public.courses c where c.id = course_id and c.is_published));
drop policy if exists "Admins manage assessments" on public.practical_assessments;
create policy "Admins manage assessments" on public.practical_assessments for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own card reviews" on public.card_reviews;
create policy "Users read own card reviews" on public.card_reviews for select using (auth.uid() = user_id);
drop policy if exists "Users read own assessment attempts" on public.assessment_attempts;
create policy "Users read own assessment attempts" on public.assessment_attempts for select using (auth.uid() = user_id);
drop policy if exists "Users read own assessment results" on public.assessment_results;
create policy "Users read own assessment results" on public.assessment_results for select
  using (exists (select 1 from public.assessment_attempts a where a.id = attempt_id and a.user_id = auth.uid()));
drop policy if exists "Users read own certificates" on public.course_certificates;
create policy "Users read own certificates" on public.course_certificates for select using (auth.uid() = user_id);

revoke insert, update, delete, truncate on
  public.card_reviews, public.assessment_attempts, public.assessment_results, public.course_certificates
from anon, authenticated;
revoke truncate on public.xp_rules, public.learning_cards, public.practical_assessments from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. Streaks and achievements
-- ----------------------------------------------------------------------------
create or replace function public.update_user_streak_internal(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := public.jakarta_day();
  v_streak record;
  v_current integer;
begin
  insert into public.user_streaks (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select * into v_streak from public.user_streaks where user_id = p_user_id for update;

  -- Tomorrow is possible for learners whose streak was once counted in a zone further east.
  if v_streak.last_activity_date in (v_today, v_today + 1) then
    return v_streak.current_streak;
  end if;
  v_current := case when v_streak.last_activity_date = v_today - 1 then v_streak.current_streak + 1 else 1 end;

  update public.user_streaks
  set current_streak = v_current, longest_streak = greatest(longest_streak, v_current),
      last_activity_date = v_today, updated_at = now()
  where user_id = p_user_id;
  return v_current;
end;
$$;

alter table public.achievements drop constraint if exists achievements_rule_type_check;
alter table public.achievements add constraint achievements_rule_type_check check (
  rule_type in ('lessons_completed', 'streak_days', 'quizzes_completed', 'perfect_quizzes', 'courses_completed', 'daily_challenges')
);
alter table public.xp_transactions drop constraint if exists xp_transactions_source_type_check;
alter table public.xp_transactions add constraint xp_transactions_source_type_check check (
  source_type in ('lesson_complete', 'quiz_attempt', 'daily_challenge', 'module_complete', 'achievement', 'course_assessment')
);
alter table public.learning_activity drop constraint if exists learning_activity_activity_type_check;
alter table public.learning_activity add constraint learning_activity_activity_type_check check (
  activity_type in ('lesson_completed', 'quiz_completed', 'course_enrolled', 'daily_challenge', 'achievement_unlocked', 'course_completed')
);

create or replace function public.evaluate_achievements_internal(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ach record;
  v_new jsonb := '[]'::jsonb;
begin
  for v_ach in
    select a.* from public.achievements a
    where a.rule_threshold <= case a.rule_type
        when 'lessons_completed' then
          (select count(*) from public.lesson_progress where user_id = p_user_id and status = 'completed')
        when 'streak_days' then
          (select coalesce(max(current_streak), 0) from public.user_streaks where user_id = p_user_id)
        when 'quizzes_completed' then
          (select count(*) from public.quiz_attempts
           where user_id = p_user_id and status = 'finished' and score_percent >= public.pass_score())
        when 'perfect_quizzes' then
          (select count(*) from public.quiz_attempts
           where user_id = p_user_id and status = 'finished' and score_percent = 100)
        when 'courses_completed' then
          (select count(*) from public.course_enrollments where user_id = p_user_id and status = 'completed')
        when 'daily_challenges' then
          (select count(*) from public.xp_transactions where user_id = p_user_id and source_type = 'daily_challenge')
      end
    order by a.code
  loop
    insert into public.user_achievements (user_id, achievement_id)
    values (p_user_id, v_ach.id)
    on conflict (user_id, achievement_id) do nothing;
    if found then
      perform public.award_xp_internal(
        p_user_id, 'achievement', v_ach.code, v_ach.xp_bonus, 'achievement:' || p_user_id || ':' || v_ach.code
      );
      insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta)
      values (p_user_id, 'achievement_unlocked', v_ach.code, 'Pencapaian dibuka: ' || v_ach.title, v_ach.xp_bonus);
      v_new := v_new || jsonb_build_object('code', v_ach.code, 'title', v_ach.title, 'xp_bonus', v_ach.xp_bonus);
    end if;
  end loop;
  return v_new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. Lessons
-- ----------------------------------------------------------------------------

/* The lesson that has to be finished before this one, or null when it is open. Mirrored by lockedBy() in the app. */
create or replace function public.lesson_blocker_internal(p_user_id uuid, p_lesson_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select b.title
  from public.lessons l
  join public.modules m on m.id = l.module_id
  join public.lessons b
    on b.module_id = m.unlock_after_module_id
    or (b.module_id = l.module_id and (b.sort_order, b.id) < (l.sort_order, l.id))
  join public.modules bm on bm.id = b.module_id
  where l.id = p_lesson_id and b.is_published and bm.is_published and not b.is_coming_soon
    -- A finished lesson stays open, also when lessons are added before it.
    and not exists (
      select 1 from public.lesson_progress p
      where p.user_id = p_user_id and p.status = 'completed' and p.lesson_id in (b.id, l.id)
    )
  order by bm.sort_order, b.sort_order, b.id
  limit 1
$$;

create or replace function public.open_lesson_internal(p_user_id uuid, p_lesson_id uuid)
returns table (title text, xp_reward integer, module_id uuid, course_id uuid)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_lesson record;
  v_blocker text;
begin
  if p_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select l.title, l.xp_reward, l.module_id, m.course_id, l.is_coming_soon
  into v_lesson
  from public.lessons l
  join public.modules m on m.id = l.module_id
  join public.courses c on c.id = m.course_id
  where l.id = p_lesson_id and l.is_published and m.is_published and c.is_published;
  if not found then
    raise exception 'Pelajaran tidak ditemukan.';
  end if;
  if v_lesson.is_coming_soon then
    raise exception 'Pelajaran ini belum tersedia.';
  end if;
  v_blocker := public.lesson_blocker_internal(p_user_id, p_lesson_id);
  if v_blocker is not null then
    raise exception 'Selesaikan “%” dulu.', v_blocker;
  end if;

  insert into public.course_enrollments (user_id, course_id, last_accessed_lesson_id)
  values (p_user_id, v_lesson.course_id, p_lesson_id)
  on conflict (user_id, course_id)
  do update set last_accessed_lesson_id = excluded.last_accessed_lesson_id;

  return query select v_lesson.title, v_lesson.xp_reward, v_lesson.module_id, v_lesson.course_id;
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
    where l.module_id = v_lesson.module_id and l.is_published and not l.is_coming_soon
      and not exists (
        select 1 from public.lesson_progress lp
        where lp.user_id = v_user_id and lp.lesson_id = l.id and lp.status = 'completed'
      )
  ) then
    v_module_xp := public.award_xp_internal(
      v_user_id, 'module_complete', v_lesson.module_id::text, public.xp_rule('module_complete'),
      'module:' || v_user_id || ':' || v_lesson.module_id
    );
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

create or replace function public.review_card_secure(p_card_id uuid, p_understood boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lesson_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Autentikasi diperlukan.';
  end if;
  select c.lesson_id into v_lesson_id
  from public.learning_cards c join public.lessons l on l.id = c.lesson_id
  where c.id = p_card_id and l.is_published;
  if not found then
    raise exception 'Kartu tidak ditemukan.';
  end if;
  if public.lesson_blocker_internal(auth.uid(), v_lesson_id) is not null then
    raise exception 'Pelajaran kartu ini masih terkunci.';
  end if;
  insert into public.card_reviews (user_id, card_id, understood)
  values (auth.uid(), p_card_id, p_understood)
  on conflict (user_id, card_id) do update set understood = excluded.understood, reviewed_at = now();
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. Quizzes
-- ----------------------------------------------------------------------------
/* What a course still needs before its practical assessment opens. */
create or replace function public.course_requirements_internal(p_user_id uuid, p_course_id uuid)
returns table (lessons_done boolean, quizzes_passed boolean, final_quiz_passed boolean)
language sql
stable
security definer
set search_path = public
as $$
  with required as (
    select l.id,
      exists (
        select 1 from public.lesson_progress p
        where p.user_id = p_user_id and p.lesson_id = l.id and p.status = 'completed'
      ) as done,
      not exists (select 1 from public.quiz_questions q where q.lesson_id = l.id and q.is_published) or exists (
        select 1 from public.quiz_attempts a
        where a.user_id = p_user_id and a.lesson_id = l.id and a.scope = 'lesson'
          and a.status = 'finished' and a.score_percent >= public.pass_score()
      ) as passed
    from public.lessons l
    join public.modules m on m.id = l.module_id
    where m.course_id = p_course_id and l.is_published and m.is_published and not l.is_coming_soon
  )
  select
    -- Null for a course without lessons, which counts as not done.
    coalesce((select bool_and(done) from required), false),
    coalesce((select bool_and(passed) from required), false),
    exists (
      select 1 from public.quiz_attempts a
      where a.user_id = p_user_id and a.course_id = p_course_id and a.scope = 'course'
        and a.status = 'finished' and a.score_percent >= public.pass_score()
    )
$$;

drop function if exists public.start_quiz_secure(uuid);
create or replace function public.start_quiz_secure(
  p_lesson_id uuid default null,
  p_course_id uuid default null,
  p_daily boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_scope text;
  v_limit integer;
  v_seed text;
  v_blocker text;
  v_question_ids uuid[];
  v_attempt_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;
  if (p_lesson_id is not null)::integer + (p_course_id is not null)::integer + coalesce(p_daily, false)::integer > 1 then
    raise exception 'Pilih satu kuis.';
  end if;

  v_scope := case when p_lesson_id is not null then 'lesson' when p_course_id is not null then 'course'
                  when p_daily then 'daily' else 'mixed' end;
  v_limit := case v_scope when 'daily' then 5 when 'mixed' then 10 when 'course' then 12 end;
  v_seed := case when v_scope = 'daily' then public.jakarta_day()::text else gen_random_uuid()::text end;

  if v_scope = 'lesson' then
    v_blocker := public.lesson_blocker_internal(v_user_id, p_lesson_id);
    if v_blocker is not null then
      raise exception 'Selesaikan “%” dulu.', v_blocker;
    end if;
  elsif v_scope = 'course' and not (
    select r.lessons_done from public.course_requirements_internal(v_user_id, p_course_id) r
  ) then
    raise exception 'Selesaikan semua pelajaran kursus ini dulu.';
  end if;

  select array_agg(id order by position) into v_question_ids
  from (
    select q.id, row_number() over (
      order by
        case when v_scope = 'lesson' then q.sort_order end,
        -- Mixed quizzes ask about finished lessons first.
        case when v_scope <> 'lesson' then (p.lesson_id is null) end,
        case when v_scope <> 'lesson' then md5(q.id::text || v_seed) end,
        q.id
    ) as position
    from public.quiz_questions q
    left join public.lessons l on l.id = q.lesson_id
    left join public.modules m on m.id = l.module_id
    left join public.courses c on c.id = m.course_id
    left join public.lesson_progress p on p.lesson_id = q.lesson_id and p.user_id = v_user_id and p.status = 'completed'
    where q.is_published
      and (q.lesson_id is null or (l.is_published and not l.is_coming_soon and m.is_published and c.is_published))
      and (p_lesson_id is null or q.lesson_id = p_lesson_id)
      and (p_course_id is null or m.course_id = p_course_id)
  ) ranked
  where v_limit is null or position <= v_limit;
  if v_question_ids is null then
    raise exception 'Belum ada soal untuk kuis ini.';
  end if;

  delete from public.quiz_attempts
  where user_id = v_user_id and status = 'open' and scope = v_scope
    and lesson_id is not distinct from p_lesson_id and course_id is not distinct from p_course_id;

  insert into public.quiz_attempts
    (user_id, lesson_id, course_id, scope, challenge_day, score_percent, correct_count, total_questions, status, question_ids)
  values
    (v_user_id, p_lesson_id, p_course_id, v_scope, case when v_scope = 'daily' then public.jakarta_day() end,
     0, 0, cardinality(v_question_ids), 'open', v_question_ids)
  returning id into v_attempt_id;

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'questions', (
      select jsonb_agg(
        jsonb_build_object(
          'id', q.id,
          'kind', q.kind,
          'prompt', q.prompt,
          'pose_id', q.pose_id,
          'video_url', q.video_url,
          'options', case when q.kind = 'fill_blank' then '[]'::jsonb else (
            select coalesce(jsonb_agg(
              jsonb_build_object(
                'id', o.id,
                'pose_id', o.pose_id,
                'video_url', o.video_url,
                'description', o.sublabel,
                -- Where a picture is asked about, the label is part of the answer.
                'label', case when q.kind in ('sign_choice', 'matching') or (q.kind = 'ordering' and o.pose_id is not null)
                  then null else o.label end
              )
              order by case when q.kind = 'true_false' then o.sort_order end, md5(o.id::text || v_attempt_id::text)
            ), '[]'::jsonb)
            from public.quiz_options o where o.question_id = q.id
          ) end,
          'labels', case when q.kind = 'matching' then (
            select jsonb_agg(o.label order by o.label) from public.quiz_options o where o.question_id = q.id
          ) else '[]'::jsonb end
        )
        order by array_position(v_question_ids, q.id)
      )
      from public.quiz_questions q
      where q.id = any (v_question_ids)
    )
  );
end;
$$;

/* The right answer in the form learners send it. */
create or replace function public.right_answer_internal(p_question_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case q.kind
    when 'fill_blank' then
      (select to_jsonb(label) from public.quiz_options where question_id = q.id and is_correct order by sort_order limit 1)
    when 'matching' then
      (select jsonb_object_agg(id, label) from public.quiz_options where question_id = q.id)
    when 'ordering' then
      (select jsonb_agg(id order by sort_order) from public.quiz_options where question_id = q.id)
    else
      (select to_jsonb(id) from public.quiz_options where question_id = q.id and is_correct order by sort_order limit 1)
  end
  from public.quiz_questions q where q.id = p_question_id
$$;

drop function if exists public.answer_quiz_secure(uuid, uuid, uuid);
create or replace function public.answer_quiz_secure(p_attempt_id uuid, p_question_id uuid, p_answer jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt record;
  v_kind text;
  v_option record;
  v_option_id uuid;
  v_expected integer;
  v_given integer;
  v_known integer;
  v_text text;
  v_right jsonb;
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

  v_right := public.right_answer_internal(p_question_id);
  select is_correct into v_is_correct from public.quiz_answers
  where attempt_id = p_attempt_id and question_id = p_question_id;

  if not found then
    select kind into v_kind from public.quiz_questions where id = p_question_id;
    select count(*) into v_expected from public.quiz_options where question_id = p_question_id;

    if v_kind = 'fill_blank' then
      v_text := lower(regexp_replace(trim(p_answer #>> '{}'), '\s+', ' ', 'g'));
      if jsonb_typeof(p_answer) is distinct from 'string' or v_text = '' or length(v_text) > 100 then
        raise exception 'Isi jawabanmu dulu.';
      end if;
      v_is_correct := exists (
        select 1 from public.quiz_options where question_id = p_question_id and is_correct and lower(label) = v_text
      );
    elsif v_kind in ('matching', 'ordering') then
      if jsonb_typeof(p_answer) is distinct from (case v_kind when 'matching' then 'object' else 'array' end) then
        raise exception 'Jawaban tidak lengkap.';
      end if;
      -- Every option once, and nothing else.
      select count(*), count(distinct o.id) into v_given, v_known
      from (
        select k from jsonb_object_keys(case v_kind when 'matching' then p_answer else '{}' end) k
        union all
        select k from jsonb_array_elements_text(case v_kind when 'ordering' then p_answer else '[]' end) k
      ) given
      left join public.quiz_options o on o.id::text = given.k and o.question_id = p_question_id;
      if v_given <> v_expected or v_known <> v_expected then
        raise exception 'Jawaban tidak lengkap.';
      end if;
      v_is_correct := p_answer = v_right;
    else
      select id, is_correct into v_option from public.quiz_options
      where question_id = p_question_id and id::text = p_answer #>> '{}';
      if not found then
        raise exception 'Pilihan jawaban tidak ditemukan.';
      end if;
      v_is_correct := v_option.is_correct;
      v_option_id := v_option.id;
    end if;

    insert into public.quiz_answers (attempt_id, question_id, selected_option_id, answer, is_correct)
    values (p_attempt_id, p_question_id, v_option_id, p_answer, v_is_correct);
  end if;

  return jsonb_build_object(
    'is_correct', v_is_correct,
    'correct_answer', v_right,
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
  v_ref text;
  v_streak integer;
  v_unlocked jsonb := '[]'::jsonb;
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

    if v_score >= public.pass_score() then
      if v_attempt.scope = 'daily' then
        v_xp_awarded := public.award_xp_internal(
          v_user_id, 'daily_challenge', v_attempt.challenge_day::text, public.xp_rule('daily_challenge'),
          'daily:' || v_user_id || ':' || v_attempt.challenge_day
        );
      else
        v_ref := v_attempt.scope || ':' || coalesce(v_attempt.lesson_id, v_attempt.course_id)::text;
        v_ref := coalesce(v_ref, v_attempt.scope);
        v_xp_awarded := public.award_xp_internal(
          v_user_id, 'quiz_attempt', v_ref, public.xp_rule('quiz_complete'), 'quiz:' || v_user_id || ':' || v_ref
        );
        if v_score = 100 then
          v_xp_awarded := v_xp_awarded + public.award_xp_internal(
            v_user_id, 'quiz_attempt', v_ref, public.xp_rule('quiz_perfect'),
            'quiz:' || v_user_id || ':' || v_ref || ':perfect'
          );
        end if;
      end if;
    end if;

    update public.quiz_attempts
    set status = 'finished', score_percent = v_score, correct_count = v_correct,
        xp_awarded = v_xp_awarded, completed_at = now()
    where id = p_attempt_id;

    v_streak := public.update_user_streak_internal(v_user_id);

    insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta, metadata)
    values (
      v_user_id, case v_attempt.scope when 'daily' then 'daily_challenge' else 'quiz_completed' end,
      p_attempt_id::text, 'Menyelesaikan kuis (' || v_score || '%)', v_xp_awarded,
      jsonb_build_object(
        'score_percent', v_score, 'correct_count', v_correct, 'total_questions', v_attempt.total_questions
      )
    );

    v_unlocked := public.evaluate_achievements_internal(v_user_id);
  end if;

  return jsonb_build_object(
    'correct_count', v_correct,
    'total_questions', v_attempt.total_questions,
    'score_percent', v_score,
    'passed', v_score >= public.pass_score(),
    'xp_awarded', v_xp_awarded,
    'current_streak', coalesce(v_streak, 0),
    'newly_unlocked_achievements', v_unlocked
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 9. Practical assessment and course completion
-- ----------------------------------------------------------------------------
create or replace function public.start_assessment_secure(p_course_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_assessment record;
  v_attempt_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;
  select * into v_assessment from public.practical_assessments where course_id = p_course_id;
  if not found then
    raise exception 'Ujian praktik tidak ditemukan.';
  end if;
  if not (
    select r.lessons_done and r.quizzes_passed and r.final_quiz_passed
    from public.course_requirements_internal(v_user_id, p_course_id) r
  ) then
    raise exception 'Syarat ujian praktik belum terpenuhi.';
  end if;
  if v_assessment.integration_status <> 'ready' then
    raise exception 'Penilaian kamera belum tersedia.';
  end if;

  update public.assessment_attempts set status = 'abandoned', finished_at = now()
  where user_id = v_user_id and assessment_id = v_assessment.id and status = 'started';
  insert into public.assessment_attempts (user_id, assessment_id) values (v_user_id, v_assessment.id)
  returning id into v_attempt_id;
  return v_attempt_id;
end;
$$;

/* Called by the server with the verifier's findings, never by a browser: only service_role may.
   p_details: [{"label": "ANGKA_1", "verified": true, ...}]. Seeing a hand is not enough for "verified". */
create or replace function public.record_assessment_result(p_attempt_id uuid, p_verifier text, p_details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt record;
  v_total integer;
  v_judged integer;
  v_verified integer;
  v_score integer;
  v_passed boolean;
  v_xp_awarded integer := 0;
  v_unlocked jsonb := '[]'::jsonb;
begin
  select a.id, a.user_id, a.status, p.course_id, p.tasks, p.pass_score, p.integration_status, c.title as course_title
  into v_attempt
  from public.assessment_attempts a
  join public.practical_assessments p on p.id = a.assessment_id
  join public.courses c on c.id = p.course_id
  where a.id = p_attempt_id
  for update of a;
  if not found or v_attempt.status <> 'started' or v_attempt.integration_status <> 'ready' then
    raise exception 'Percobaan ujian ini tidak bisa dinilai.';
  end if;
  if jsonb_typeof(p_details) is distinct from 'array' then
    raise exception 'Hasil ujian tidak lengkap.';
  end if;

  select count(*),
    count(*) filter (where exists (
      select 1 from jsonb_array_elements(p_details) d
      where d ->> 'label' = t ->> 'label' and jsonb_typeof(d -> 'verified') = 'boolean')),
    count(*) filter (where p_details @> jsonb_build_array(jsonb_build_object('label', t -> 'label', 'verified', true))
      and not p_details @> jsonb_build_array(jsonb_build_object('label', t -> 'label', 'verified', false)))
  into v_total, v_judged, v_verified
  from jsonb_array_elements(v_attempt.tasks) t;
  if v_total = 0 or v_judged < v_total then
    raise exception 'Hasil ujian tidak lengkap.';
  end if;

  v_score := floor(v_verified * 100.0 / v_total);
  v_passed := v_score >= v_attempt.pass_score;
  insert into public.assessment_results (attempt_id, passed, score, verifier, details)
  values (p_attempt_id, v_passed, v_score, p_verifier, p_details);
  update public.assessment_attempts
  set status = case when v_passed then 'passed' else 'failed' end, finished_at = now()
  where id = p_attempt_id;

  if v_passed then
    update public.course_enrollments
    set status = 'completed', completed_at = coalesce(completed_at, now())
    where user_id = v_attempt.user_id and course_id = v_attempt.course_id;
    insert into public.course_certificates (user_id, course_id, attempt_id)
    values (v_attempt.user_id, v_attempt.course_id, p_attempt_id)
    on conflict (user_id, course_id) do nothing;
    v_xp_awarded := public.award_xp_internal(
      v_attempt.user_id, 'course_assessment', v_attempt.course_id::text, public.xp_rule('course_assessment'),
      'assessment:' || v_attempt.user_id || ':' || v_attempt.course_id
    );
    if v_xp_awarded > 0 then
      insert into public.learning_activity (user_id, activity_type, reference_id, title, xp_delta)
      values (v_attempt.user_id, 'course_completed', v_attempt.course_id::text, 'Lulus kursus: ' || v_attempt.course_title, v_xp_awarded);
    end if;
  end if;
  perform public.update_user_streak_internal(v_attempt.user_id);
  v_unlocked := public.evaluate_achievements_internal(v_attempt.user_id);

  return jsonb_build_object(
    'passed', v_passed, 'score', v_score, 'xp_awarded', v_xp_awarded, 'newly_unlocked_achievements', v_unlocked
  );
end;
$$;

-- The last line of defence: whoever writes it, a course is completed only with a passed assessment and its quizzes.
create or replace function public.guard_course_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') and not (
    exists (
      select 1 from public.assessment_results r
      join public.assessment_attempts a on a.id = r.attempt_id
      join public.practical_assessments p on p.id = a.assessment_id
      where r.passed and a.user_id = new.user_id and p.course_id = new.course_id
    )
    and (
      select r.lessons_done and r.quizzes_passed and r.final_quiz_passed
      from public.course_requirements_internal(new.user_id, new.course_id) r
    )
  ) then
    raise exception 'Kursus selesai hanya setelah ujian praktik lulus.';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_course_completion on public.course_enrollments;
create trigger trg_guard_course_completion
  before insert or update of status on public.course_enrollments
  for each row execute procedure public.guard_course_completion();

-- ----------------------------------------------------------------------------
-- 10. Statistics
-- ----------------------------------------------------------------------------
create or replace function public.get_learning_stats_secure()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := public.jakarta_day();
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;
  return jsonb_build_object(
    'xp', (select coalesce(sum(amount), 0) from public.xp_transactions where user_id = v_user_id),
    'today', jsonb_build_object(
      'xp', (
        select coalesce(sum(amount), 0) from public.xp_transactions
        where user_id = v_user_id and public.jakarta_day(created_at) = v_today
      ),
      'lessons', (
        select count(*) from public.lesson_progress
        where user_id = v_user_id and status = 'completed' and public.jakarta_day(completed_at) = v_today
      ),
      'questions', (
        select count(*) from public.quiz_answers q join public.quiz_attempts a on a.id = q.attempt_id
        where a.user_id = v_user_id and a.status = 'finished' and public.jakarta_day(q.answered_at) = v_today
      )
    ),
    'week', (
      select jsonb_agg(jsonb_build_object('day', d::date, 'xp', (
        select coalesce(sum(amount), 0) from public.xp_transactions
        where user_id = v_user_id and public.jakarta_day(created_at) = d::date
      )) order by d)
      from generate_series(v_today - 6, v_today, interval '1 day') d
    ),
    'answered', (
      select coalesce(sum(total_questions), 0) from public.quiz_attempts where user_id = v_user_id and status = 'finished'
    ),
    'correct', (
      select coalesce(sum(correct_count), 0) from public.quiz_attempts where user_id = v_user_id and status = 'finished'
    ),
    'challenge_done', exists (
      select 1 from public.xp_transactions
      where user_id = v_user_id and source_type = 'daily_challenge' and source_id = v_today::text
    ),
    'passed_quizzes', (
      select coalesce(jsonb_agg(distinct coalesce(lesson_id, course_id)), '[]'::jsonb) from public.quiz_attempts
      where user_id = v_user_id and status = 'finished' and scope in ('lesson', 'course')
        and score_percent >= public.pass_score() and coalesce(lesson_id, course_id) is not null
    ),
    'certificates', (
      select coalesce(jsonb_agg(course_id), '[]'::jsonb) from public.course_certificates where user_id = v_user_id
    )
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 11. Who may call what
-- ----------------------------------------------------------------------------
revoke execute on function
  public.xp_rule(text),
  public.lesson_blocker_internal(uuid, uuid),
  public.course_requirements_internal(uuid, uuid),
  public.right_answer_internal(uuid),
  public.guard_course_completion(),
  public.record_assessment_result(uuid, text, jsonb)
from public, anon, authenticated;
grant execute on function public.record_assessment_result(uuid, text, jsonb) to service_role;

revoke execute on function
  public.review_card_secure(uuid, boolean),
  public.start_quiz_secure(uuid, uuid, boolean),
  public.answer_quiz_secure(uuid, uuid, jsonb),
  public.start_assessment_secure(uuid),
  public.get_learning_stats_secure()
from public, anon;
grant execute on function
  public.review_card_secure(uuid, boolean),
  public.start_quiz_secure(uuid, uuid, boolean),
  public.answer_quiz_secure(uuid, uuid, jsonb),
  public.start_assessment_secure(uuid),
  public.get_learning_stats_secure()
to authenticated;
