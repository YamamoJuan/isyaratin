-- ============================================================================
-- Migration 011: Sign videos
-- Purpose: 1. The team's recordings of the numbers 1 to 5 in the lesson, its cards and its questions.
--          2. "Angka 3" is described as it is signed in the recording: index, middle and ring finger.
-- The files are served by the app itself, from public/videos/. Labels stay unverified as BISINDO.
-- Runs once: when its first question exists, nothing happens. Texts an admin changed stay.
-- After changing this file: npx vitest run -u
-- ============================================================================
do $migration$
begin
  if exists (select 1 from public.quiz_questions where id = md5('video5:q1')::uuid)
     or not exists (select 1 from public.lessons where id = '44444444-4444-4444-8444-000000000005') then
    return;
  end if;

  update public.lesson_contents c
  set content_type = 'video_embed', payload = c.payload || jsonb_build_object('url', v.url)
  from (values
    ('55555555-5555-4555-8555-000000000501'::uuid, 'angka_satu', '/videos/angka_1.mp4'),
    ('55555555-5555-4555-8555-000000000502'::uuid, 'angka_dua', '/videos/angka_2.mp4'),
    ('55555555-5555-4555-8555-000000000503'::uuid, 'angka_tiga', '/videos/angka_3.mp4'),
    ('55555555-5555-4555-8555-000000000504'::uuid, 'angka_empat', '/videos/angka_4.mp4'),
    ('55555555-5555-4555-8555-000000000505'::uuid, 'angka_lima', '/videos/angka_5.mp4')
  ) v (id, pose_id, url)
  where c.id = v.id and c.content_type = 'gesture_3d' and c.payload ->> 'poseId' = v.pose_id;

  update public.learning_cards c
  set video_url = '/videos/angka_' || v.n || '.mp4'
  from generate_series(1, 5) v (n)
  where c.id = md5('lama5:c' || v.n)::uuid and c.video_url is null;

  update public.quiz_questions
  set video_url = '/videos/angka_2.mp4', prompt = 'Angka berapa di video ini?'
  where id = md5('lama5:q1')::uuid and prompt = 'Angka berapa pada ilustrasi ini?';

  update public.lesson_contents
  set payload = payload || '{"body": "Telunjuk, jari tengah, dan jari manis tegak. Ibu jari dan kelingking menutup."}'
  where id = '55555555-5555-4555-8555-000000000503'
    and payload ->> 'body' = 'Ibu jari, telunjuk, dan jari tengah terbuka. Dua jari lainnya menutup.';
  update public.learning_cards
  set meaning = 'Telunjuk, jari tengah, dan jari manis tegak.'
  where id = md5('lama5:c3')::uuid and meaning = 'Ibu jari, telunjuk, dan jari tengah terbuka.';
  update public.quiz_questions
  set explanation = 'Pada ilustrasi ini, telunjuk, jari tengah, dan jari manis tegak.'
  where explanation = 'Pada ilustrasi ini, ibu jari, telunjuk, dan jari tengah terbuka.';
  update public.quiz_options
  set sublabel = replace(sublabel, 'Ibu jari, telunjuk, dan jari tengah terbuka', 'Telunjuk, jari tengah, dan jari manis tegak')
  where pose_id = 'angka_tiga';

  insert into public.quiz_questions (id, lesson_id, kind, prompt, target_word, explanation, video_url, sort_order) values
    (md5('video5:q1')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'meaning_choice', 'Angka berapa di video ini?', 'Angka 1', 'Telunjuk tegak: angka 1.', '/videos/angka_1.mp4', 111),
    (md5('video5:q3')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'meaning_choice', 'Angka berapa di video ini?', 'Angka 3', 'Telunjuk, jari tengah, dan jari manis tegak: angka 3.', '/videos/angka_3.mp4', 113),
    (md5('video5:q4')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'meaning_choice', 'Angka berapa di video ini?', 'Angka 4', 'Empat jari tegak, ibu jari melipat: angka 4.', '/videos/angka_4.mp4', 114),
    (md5('video5:q5')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'meaning_choice', 'Angka berapa di video ini?', 'Angka 5', 'Kelima jari terbuka: angka 5.', '/videos/angka_5.mp4', 115);
  insert into public.quiz_options (id, question_id, label, is_correct, sort_order) values
    (md5('video5:q1:o1')::uuid, md5('video5:q1')::uuid, 'Angka 1', true, 1),
    (md5('video5:q1:o2')::uuid, md5('video5:q1')::uuid, 'Angka 2', false, 2),
    (md5('video5:q1:o3')::uuid, md5('video5:q1')::uuid, 'Angka 3', false, 3),
    (md5('video5:q1:o4')::uuid, md5('video5:q1')::uuid, 'Angka 5', false, 4),
    (md5('video5:q3:o1')::uuid, md5('video5:q3')::uuid, 'Angka 2', false, 1),
    (md5('video5:q3:o2')::uuid, md5('video5:q3')::uuid, 'Angka 3', true, 2),
    (md5('video5:q3:o3')::uuid, md5('video5:q3')::uuid, 'Angka 4', false, 3),
    (md5('video5:q3:o4')::uuid, md5('video5:q3')::uuid, 'Angka 5', false, 4),
    (md5('video5:q4:o1')::uuid, md5('video5:q4')::uuid, 'Angka 1', false, 1),
    (md5('video5:q4:o2')::uuid, md5('video5:q4')::uuid, 'Angka 3', false, 2),
    (md5('video5:q4:o3')::uuid, md5('video5:q4')::uuid, 'Angka 4', true, 3),
    (md5('video5:q4:o4')::uuid, md5('video5:q4')::uuid, 'Angka 5', false, 4),
    (md5('video5:q5:o1')::uuid, md5('video5:q5')::uuid, 'Angka 2', false, 1),
    (md5('video5:q5:o2')::uuid, md5('video5:q5')::uuid, 'Angka 3', false, 2),
    (md5('video5:q5:o3')::uuid, md5('video5:q5')::uuid, 'Angka 4', false, 3),
    (md5('video5:q5:o4')::uuid, md5('video5:q5')::uuid, 'Angka 5', true, 4);
end
$migration$;
