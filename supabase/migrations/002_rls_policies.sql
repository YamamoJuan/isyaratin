-- ============================================================================
-- Migration 002: Row Level Security (RLS) Policies & Privacy-Safe Leaderboard
-- Purpose: Enforces strict data isolation per user, prevents unauthorized
--          XP/achievement tampering, protects admin CMS mutations, and exposes
--          only opt-in non-sensitive fields for the leaderboard.
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.user_streaks enable row level security;
alter table public.learning_paths enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_contents enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_options enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.learning_activity enable row level security;

-- ----------------------------------------------------------------------------
-- Profiles
-- ----------------------------------------------------------------------------
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- Public Curriculum Content (read published; admins manage all)
-- ----------------------------------------------------------------------------
create policy "Published learning paths readable"
  on public.learning_paths for select
  using (is_published = true or public.is_admin());

create policy "Admins manage learning paths"
  on public.learning_paths for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Published courses readable"
  on public.courses for select
  using (is_published = true or public.is_admin());

create policy "Admins manage courses"
  on public.courses for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Published modules readable"
  on public.modules for select
  using (is_published = true or public.is_admin());

create policy "Admins manage modules"
  on public.modules for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Published lessons readable"
  on public.lessons for select
  using (is_published = true or public.is_admin());

create policy "Admins manage lessons"
  on public.lessons for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Lesson contents readable for published lessons"
  on public.lesson_contents for select
  using (
    public.is_admin() or exists (
      select 1 from public.lessons l
      where l.id = lesson_contents.lesson_id and l.is_published = true
    )
  );

create policy "Admins manage lesson contents"
  on public.lesson_contents for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Published quiz questions readable"
  on public.quiz_questions for select
  using (is_published = true or public.is_admin());

create policy "Admins manage quiz questions"
  on public.quiz_questions for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Quiz options readable for published questions"
  on public.quiz_options for select
  using (
    public.is_admin() or exists (
      select 1 from public.quiz_questions q
      where q.id = quiz_options.question_id and q.is_published = true
    )
  );

create policy "Admins manage quiz options"
  on public.quiz_options for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Achievements catalog readable"
  on public.achievements for select
  using (true);

create policy "Admins manage achievements catalog"
  on public.achievements for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- User-Owned Progress & Activity
-- ----------------------------------------------------------------------------
create policy "Users read own enrollments"
  on public.course_enrollments for select
  using (auth.uid() = user_id);

create policy "Users create own enrollments"
  on public.course_enrollments for insert
  with check (auth.uid() = user_id);

create policy "Users update own enrollments"
  on public.course_enrollments for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users read own lesson progress"
  on public.lesson_progress for select
  using (auth.uid() = user_id);

create policy "Users upsert own lesson progress"
  on public.lesson_progress for insert
  with check (auth.uid() = user_id);

create policy "Users update own lesson progress"
  on public.lesson_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users read own quiz attempts"
  on public.quiz_attempts for select
  using (auth.uid() = user_id);

create policy "Users read own quiz answers"
  on public.quiz_answers for select
  using (
    exists (
      select 1 from public.quiz_attempts a
      where a.id = quiz_answers.attempt_id and a.user_id = auth.uid()
    )
  );

-- XP transactions, achievements, streaks & activity are READ-ONLY for learners.
-- Mutations happen exclusively via validated SECURITY DEFINER RPC functions.
create policy "Users read own xp transactions"
  on public.xp_transactions for select
  using (auth.uid() = user_id);

create policy "Users read own achievements"
  on public.user_achievements for select
  using (auth.uid() = user_id);

create policy "Users read own streak"
  on public.user_streaks for select
  using (auth.uid() = user_id);

create policy "Users read own learning activity"
  on public.learning_activity for select
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Privacy-Safe Public Leaderboard RPC (exposes no email or private metadata)
-- ----------------------------------------------------------------------------
create or replace function public.get_leaderboard(p_period text default 'all_time', p_limit integer default 20)
returns table (
  user_id uuid,
  full_name text,
  avatar_seed text,
  total_xp bigint,
  current_streak integer,
  rank_position bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with xp_totals as (
    select
      p.id as user_id,
      p.full_name,
      p.avatar_seed,
      coalesce(sum(x.amount), 0)::bigint as total_xp,
      coalesce(s.current_streak, 0) as current_streak
    from public.profiles p
    left join public.user_streaks s on s.user_id = p.id
    left join public.xp_transactions x
      on x.user_id = p.id
      and (
        p_period <> 'weekly'
        or x.created_at >= (now() - interval '7 days')
      )
    where p.show_on_leaderboard = true
    group by p.id, p.full_name, p.avatar_seed, s.current_streak
  )
  select
    user_id,
    full_name,
    avatar_seed,
    total_xp,
    current_streak,
    dense_rank() over (order by total_xp desc, current_streak desc, full_name asc) as rank_position
  from xp_totals
  order by rank_position asc
  limit greatest(1, least(p_limit, 50));
$$;
