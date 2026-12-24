-- ============================================================================
-- Migration 005: Close XP loopholes
-- Purpose: 1. Learners can no longer call the internal XP functions directly.
--          2. A quiz question earns XP once per day, however often it is sent.
--          3. Learners can no longer make themselves admin (and set XP rewards).
-- Safe to run more than once. Changes no existing rows.
-- ============================================================================

-- 1. PostgreSQL lets everyone execute new functions, and Supabase exposes them as RPC.
--    The public *_secure functions still reach these, because they run as their owner.
revoke execute on function public.award_xp_internal(uuid, text, text, integer, text) from public, anon, authenticated;
revoke execute on function public.update_user_streak_internal(uuid) from public, anon, authenticated;
revoke execute on function public.evaluate_achievements_internal(uuid) from public, anon, authenticated;

-- 2. The reward key used to be per lesson id, which the client chooses, and repeated answers were all counted.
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
  v_total integer;
  v_score integer;
  v_xp_awarded integer := 0;
  v_attempt_id uuid;
  v_streak integer;
  v_unlocked jsonb;
  v_today text := to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM-DD');
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  if jsonb_typeof(p_answers) is distinct from 'array' or jsonb_array_length(p_answers) = 0 then
    raise exception 'Jawaban kuis tidak boleh kosong.';
  end if;
  v_total := jsonb_array_length(p_answers);

  if (select count(distinct (a ->> 'question_id')::uuid) from jsonb_array_elements(p_answers) a) <> v_total then
    raise exception 'Setiap soal hanya boleh dijawab satu kali.';
  end if;

  if (
    select count(*) from public.quiz_questions q
    where q.is_published = true
      and (p_lesson_id is null or q.lesson_id = p_lesson_id)
      and q.id in (select (a ->> 'question_id')::uuid from jsonb_array_elements(p_answers) a)
  ) <> v_total then
    raise exception 'Soal kuis tidak ditemukan.';
  end if;

  insert into public.quiz_attempts (user_id, lesson_id, score_percent, correct_count, total_questions, xp_awarded)
  values (v_user_id, p_lesson_id, 0, 0, v_total, 0)
  returning id into v_attempt_id;

  for v_item in select * from jsonb_array_elements(p_answers) loop
    v_question_id := (v_item ->> 'question_id')::uuid;
    v_option_id := (v_item ->> 'option_id')::uuid;

    v_is_correct := exists (
      select 1 from public.quiz_options o
      where o.id = v_option_id and o.question_id = v_question_id and o.is_correct
    );

    insert into public.quiz_answers (attempt_id, question_id, selected_option_id, is_correct)
    values (v_attempt_id, v_question_id, v_option_id, v_is_correct);

    if v_is_correct then
      v_correct_count := v_correct_count + 1;
      v_xp_awarded := v_xp_awarded + public.award_xp_internal(
        v_user_id,
        'quiz_attempt',
        v_question_id::text,
        25,
        'quiz:' || v_user_id::text || ':question:' || v_question_id::text || ':' || v_today
      );
    end if;
  end loop;

  v_score := round((v_correct_count::numeric / v_total::numeric) * 100)::integer;

  update public.quiz_attempts
  set score_percent = v_score, correct_count = v_correct_count, xp_awarded = v_xp_awarded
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

-- 3. The guard read request.jwt.claim.role, which current Supabase versions no longer set. auth.role() reads both forms.
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and auth.role() in ('authenticated', 'anon') then
    raise exception 'Perubahan peran akun tidak diizinkan melalui klien.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
