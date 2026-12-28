-- ============================================================================
-- Migration 010: Leaderboard privacy
-- Purpose: 1. Only signed-in learners can read the leaderboard, as in the app.
--          2. A name is never taken from the email address, because others can see it.
--          3. Names have the length limit of the profile form.
-- Safe to run more than once. Changes no existing names.
-- ============================================================================

revoke execute on function public.get_leaderboard(text, integer) from public, anon;
grant execute on function public.get_leaderboard(text, integer) to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'full_name'), 80), ''), 'Pemelajar IsyaratIN'))
  on conflict (id) do nothing;

  insert into public.user_streaks (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- "not valid" skips existing rows, so one long name cannot stop this migration.
alter table public.profiles drop constraint if exists profiles_full_name_length;
alter table public.profiles add constraint profiles_full_name_length check (char_length(full_name) <= 80) not valid;
