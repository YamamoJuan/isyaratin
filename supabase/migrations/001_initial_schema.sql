-- ============================================================================
-- Migration 001: Initial Schema for IsyaratIN LMS & Gamification
-- Purpose: Creates normalized tables for user profiles, structured LMS
--          hierarchy (learning_paths -> courses -> modules -> lessons ->
--          lesson_contents), quizzes, persistent progress, XP ledger,
--          streaks, achievements, and activity history.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. User Profiles & Role Guard
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Pemelajar IsyaratIN',
  avatar_seed text not null default 'cobalt',
  bio text not null default '',
  daily_goal_minutes integer not null default 10 check (daily_goal_minutes between 5 and 120),
  timezone text not null default 'Asia/Jakarta',
  role text not null default 'learner' check (role in ('learner', 'admin')),
  show_on_leaderboard boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_streaks (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_activity_date date,
  updated_at timestamptz not null default now()
);

-- Automatically initialize profile & streak row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'Pemelajar'), '@', 1)
  );

  insert into public.profiles (id, full_name)
  values (new.id, v_name)
  on conflict (id) do nothing;

  insert into public.user_streaks (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Prevent authenticated learners from self-escalating their role to 'admin'
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role then
    if current_setting('request.jwt.claim.role', true) = 'authenticated' then
      raise exception 'Perubahan peran akun tidak diizinkan melalui klien.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_self_escalation on public.profiles;
create trigger trg_prevent_role_self_escalation
  before update on public.profiles
  for each row execute procedure public.prevent_role_self_escalation();

-- ----------------------------------------------------------------------------
-- 2. Structured LMS Hierarchy
-- ----------------------------------------------------------------------------
create table if not exists public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  accent text not null default 'cobalt' check (accent in ('cobalt', 'tangerine', 'lime', 'lavender')),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  learning_path_id uuid not null references public.learning_paths(id) on delete cascade,
  slug text not null unique,
  title text not null,
  description text not null default '',
  difficulty text not null default 'Pemula' check (difficulty in ('Pemula', 'Dasar', 'Menengah')),
  estimated_minutes integer not null default 20 check (estimated_minutes > 0),
  accent text not null default 'cobalt' check (accent in ('cobalt', 'tangerine', 'lime', 'lavender')),
  objectives jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  is_illustrative_placeholder boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  unlock_after_module_id uuid references public.modules(id) on delete set null,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  duration_minutes integer not null default 5 check (duration_minutes > 0),
  xp_reward integer not null default 40 check (xp_reward >= 0),
  difficulty text not null default 'Pemula' check (difficulty in ('Pemula', 'Dasar', 'Menengah')),
  pose_id text not null default 'halo',
  summary text not null default '',
  context_note text not null default '',
  cultural_tip text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  is_illustrative_placeholder boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lesson_contents (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  content_type text not null check (
    content_type in (
      'text',
      'image',
      'gesture_3d',
      'video_embed',
      'multiple_choice',
      'true_false',
      'matching',
      'practice'
    )
  ),
  title text not null default '',
  payload jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Quizzes & Attempts
-- ----------------------------------------------------------------------------
create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons(id) on delete set null,
  prompt text not null,
  context text not null default '',
  target_word text not null,
  explanation text not null default '',
  xp_reward integer not null default 25 check (xp_reward >= 0),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  label text not null,
  sublabel text not null default '',
  pose_id text not null default 'halo',
  is_correct boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  score_percent integer not null check (score_percent between 0 and 100),
  correct_count integer not null check (correct_count >= 0),
  total_questions integer not null check (total_questions > 0),
  xp_awarded integer not null default 0 check (xp_awarded >= 0),
  completed_at timestamptz not null default now()
);

create table if not exists public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  selected_option_id uuid references public.quiz_options(id) on delete set null,
  is_correct boolean not null,
  answered_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Progress Tracking, XP Ledger, Achievements & Activity
-- ----------------------------------------------------------------------------
create table if not exists public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed')),
  last_accessed_lesson_id uuid references public.lessons(id) on delete set null,
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, course_id)
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('not_started', 'in_progress', 'completed')),
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (
    source_type in ('lesson_complete', 'quiz_attempt', 'daily_challenge', 'module_complete', 'achievement')
  ),
  source_id text not null,
  amount integer not null check (amount > 0),
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text not null,
  accent text not null default 'cobalt' check (accent in ('cobalt', 'tangerine', 'lime', 'lavender')),
  xp_bonus integer not null default 20 check (xp_bonus >= 0),
  rule_type text not null check (
    rule_type in ('lessons_completed', 'streak_days', 'quizzes_completed', 'courses_completed', 'daily_challenges')
  ),
  rule_threshold integer not null check (rule_threshold > 0)
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create table if not exists public.learning_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null check (
    activity_type in ('lesson_completed', 'quiz_completed', 'course_enrolled', 'daily_challenge', 'achievement_unlocked')
  ),
  reference_id text,
  title text not null,
  xp_delta integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. Performance Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_courses_path on public.courses(learning_path_id, sort_order);
create index if not exists idx_modules_course on public.modules(course_id, sort_order);
create index if not exists idx_lessons_module on public.lessons(module_id, sort_order);
create index if not exists idx_lesson_contents_lesson on public.lesson_contents(lesson_id, sort_order);
create index if not exists idx_quiz_options_question on public.quiz_options(question_id, sort_order);
create index if not exists idx_enrollments_user on public.course_enrollments(user_id);
create index if not exists idx_lesson_progress_user on public.lesson_progress(user_id, status);
create index if not exists idx_xp_transactions_user on public.xp_transactions(user_id, created_at desc);
create index if not exists idx_quiz_attempts_user on public.quiz_attempts(user_id, completed_at desc);
create index if not exists idx_learning_activity_user on public.learning_activity(user_id, created_at desc);
