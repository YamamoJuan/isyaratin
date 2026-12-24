-- ============================================================================
-- Migration 007: Lesson steps and quiz wording
-- Purpose: Gives every lesson its movement steps and at least one question, and shortens the texts.
--          Everything stays unverified illustration material (is_illustrative_placeholder).
-- Safe to run more than once. Updates only rows that still have the text of migration 004.
-- src/lib/data/curriculum.json and src/lib/server/quiz-bank.json are generated from the result:
--   npx vitest run -u
-- ============================================================================

-- 1. Movement steps, before the existing blocks of each lesson
with steps as (
  select v.id::uuid as id, l.id as lesson_id, v.title, v.pose_id, v.body, v.sort_order
  from (values
    ('55555555-5555-4555-8555-000000000101', '44444444-4444-4444-8444-000000000001', 1, 'halo', 'Telapak terbuka', 'Angkat tangan setinggi bahu. Hadapkan telapak ke lawan bicara.'),
    ('55555555-5555-4555-8555-000000000102', '44444444-4444-4444-8444-000000000001', 2, 'halo', 'Jari rileks', 'Biarkan jari merenggang alami, tidak kaku.'),
    ('55555555-5555-4555-8555-000000000103', '44444444-4444-4444-8444-000000000001', 3, 'halo', 'Ekspresi wajah', 'Tatap lawan bicara dan tersenyum ringan sebelum mulai.'),

    ('55555555-5555-4555-8555-000000000201', '44444444-4444-4444-8444-000000000002', 1, 'terima_kasih', 'Jari rapat', 'Rapatkan telunjuk sampai kelingking. Pergelangan tangan tetap rileks.'),
    ('55555555-5555-4555-8555-000000000202', '44444444-4444-4444-8444-000000000002', 2, 'terima_kasih', 'Arah gerakan', 'Mulai di dekat dagu, lalu gerakkan perlahan ke depan.'),
    ('55555555-5555-4555-8555-000000000203', '44444444-4444-4444-8444-000000000002', 3, 'terima_kasih', 'Gerak tenang', 'Jangan terburu-buru. Gerakan yang tenang lebih mudah dibaca.'),

    ('55555555-5555-4555-8555-000000000301', '44444444-4444-4444-8444-000000000003', 1, 'belajar', 'Bentuk awal', 'Pertemukan ujung jari dengan lembut, seperti mengambil sesuatu.'),
    ('55555555-5555-4555-8555-000000000302', '44444444-4444-4444-8444-000000000003', 2, 'belajar', 'Posisi tangan', 'Jaga gerakan di antara dada dan kepala.'),
    ('55555555-5555-4555-8555-000000000303', '44444444-4444-4444-8444-000000000003', 3, 'belajar', 'Ulangi perlahan', 'Latih di depan cermin. Putar tangan 3D untuk melihat lengkungan jari dari samping.'),

    ('55555555-5555-4555-8555-000000000401', '44444444-4444-4444-8444-000000000004', 1, 'baik', 'Ibu jari tegak', 'Tegakkan ibu jari. Rapatkan empat jari lainnya.'),
    ('55555555-5555-4555-8555-000000000402', '44444444-4444-4444-8444-000000000004', 2, 'baik', 'Anggukan ringan', 'Sertai dengan anggukan ringan dan tatapan antusias.'),
    ('55555555-5555-4555-8555-000000000403', '44444444-4444-4444-8444-000000000004', 3, 'baik', 'Tahan sebentar', 'Tahan sekitar satu detik agar terbaca jelas.'),

    ('55555555-5555-4555-8555-000000000501', '44444444-4444-4444-8444-000000000005', 1, 'angka_satu', 'Angka 1', 'Telunjuk tegak. Jari lainnya menutup.'),
    ('55555555-5555-4555-8555-000000000502', '44444444-4444-4444-8444-000000000005', 2, 'angka_dua', 'Angka 2', 'Telunjuk dan jari tengah tegak. Jari lainnya menutup.'),
    ('55555555-5555-4555-8555-000000000503', '44444444-4444-4444-8444-000000000005', 3, 'angka_tiga', 'Angka 3', 'Ibu jari, telunjuk, dan jari tengah terbuka. Dua jari lainnya menutup.'),
    ('55555555-5555-4555-8555-000000000504', '44444444-4444-4444-8444-000000000005', 4, 'angka_empat', 'Angka 4', 'Empat jari tegak. Ibu jari melipat ke telapak.'),
    ('55555555-5555-4555-8555-000000000505', '44444444-4444-4444-8444-000000000005', 5, 'angka_lima', 'Angka 5', 'Kelima jari terbuka dan renggang.')
  ) as v (id, lesson_id, sort_order, pose_id, title, body)
  join public.lessons l on l.id = v.lesson_id::uuid
  -- Any step still there means this ran before: steps an admin deleted stay deleted.
  where not exists (
    select 1 from public.lesson_contents
    where id between '55555555-5555-4555-8555-000000000101' and '55555555-5555-4555-8555-000000000505'
  )
), shifted as (
  update public.lesson_contents c
  set sort_order = c.sort_order + s.count
  from (select lesson_id, count(*)::integer as count from steps group by lesson_id) s
  where c.lesson_id = s.lesson_id
)
insert into public.lesson_contents (id, lesson_id, content_type, title, payload, sort_order)
select id, lesson_id, 'gesture_3d', title, jsonb_build_object('poseId', pose_id, 'body', body), sort_order
from steps;

update public.lesson_contents
set payload = jsonb_set(payload, '{checklist,2}', '"Tunjukkan bentuk Halo sambil tersenyum ringan"')
where id = '55555555-5555-4555-8555-000000000003'
  and payload #>> '{checklist,2}' = 'Ucapkan sapaan disertai senyum ringan';

-- 2. Titles that fit in a list
update public.lessons l
set title = v.new
from (values
  ('sapaan-halo', 'Sapaan Pertama: Halo', 'Halo'),
  ('terima-kasih', 'Mengungkapkan Terima Kasih', 'Terima kasih'),
  ('kosakata-belajar', 'Kosakata Inti: Belajar', 'Belajar'),
  ('ekspresi-baik', 'Ekspresi Persetujuan: Baik & Paham', 'Baik'),
  ('angka-dasar', 'Mengenal Angka 1 sampai 5', 'Angka 1 sampai 5')
) as v (slug, old, new)
where l.slug = v.slug and l.title = v.old;

update public.modules m
set title = v.new
from (values
  ('33333333-3333-4333-8333-000000000001', 'Modul 1: Membuka Percakapan', 'Membuka percakapan'),
  ('33333333-3333-4333-8333-000000000002', 'Modul 2: Respons & Perkenalan', 'Respons & perkenalan'),
  ('33333333-3333-4333-8333-000000000003', 'Modul 1: Angka Dasar 1–5', 'Angka dasar 1–5'),
  ('33333333-3333-4333-8333-000000000004', 'Modul 1: Kata Sapaan & Bantuan', 'Kata sapaan & bantuan'),
  ('33333333-3333-4333-8333-000000000005', 'Modul 1: Bahasa Tubuh & Persetujuan', 'Bahasa tubuh & persetujuan')
) as v (id, old, new)
where m.id = v.id::uuid and m.title = v.old;

update public.courses c
set title = v.new
from (values
  ('dasar-dasar-bisindo', 'Dasar-Dasar BISINDO', 'Dasar-dasar BISINDO'),
  ('ejaan-jari-dan-hitungan', 'Ejaan Jari & Hitungan 1–5', 'Angka 1 sampai 5'),
  ('kosakata-interaksi-harian', 'Kosakata Interaksi Harian', 'Kosakata interaksi harian'),
  ('ekspresi-dan-umpan-balik', 'Ekspresi & Umpan Balik Visual', 'Ekspresi & umpan balik visual')
) as v (slug, old, new)
where c.slug = v.slug and c.title = v.old;

update public.courses c
set description = v.new
from (values
  (
    'dasar-dasar-bisindo',
    'Kursus pembuka untuk pemula tanpa pengalaman bahasa isyarat sebelumnya. Memadukan etika komunikasi Tuli, sapaan dasar, dan pengamatan 3D.',
    'Bentuk tangan untuk halo, terima kasih, belajar, dan baik.'
  ),
  (
    'ejaan-jari-dan-hitungan',
    'Latih kejelasan posisi jari melalui visualisasi 3D interaktif agar perbedaan setiap angka dan huruf terbaca jelas.',
    'Bentuk tangan untuk angka 1 sampai 5.'
  ),
  (
    'kosakata-interaksi-harian',
    'Kumpulan kosakata inti yang paling sering digunakan di lingkungan kampus, tempat kerja, dan ruang publik.',
    'Kosakata untuk kampus, tempat kerja, dan ruang publik.'
  ),
  (
    'ekspresi-dan-umpan-balik',
    'Pelajari bagaimana mimik wajah, anggukan, dan gestur singkat membuat percakapan visual terasa hidup.',
    'Mimik wajah, anggukan, dan gestur singkat dalam percakapan.'
  )
) as v (slug, old, new)
where c.slug = v.slug and c.description = v.old;

-- 3. Quiz: one form of prompt, and descriptions that name only finger positions
update public.quiz_questions q
set prompt = 'Mana bentuk tangan untuk “' || v.word || '”?',
    target_word = v.word,
    explanation = v.explanation
from (values
  (
    '66666666-6666-4666-8666-000000000001', 'Gerakan mana yang sesuai dengan kosakata berikut?', 'Halo / Sapa',
    'Sapaan "Halo" menggunakan telapak terbuka yang rileks disertai kontak mata langsung dan ekspresi wajah yang ramah.',
    'Halo', 'Pada ilustrasi ini, kelima jari terbuka dan renggang.'
  ),
  (
    '66666666-6666-4666-8666-000000000002', 'Konfigurasi jari manakah yang menggambarkan angka 3?', 'Angka 3',
    'Pada pose ilustratif Angka 3, ibu jari, telunjuk, dan jari tengah terbuka seimbang sementara jari manis dan kelingking menutup rapi.',
    'Angka 3', 'Pada ilustrasi ini, ibu jari, telunjuk, dan jari tengah terbuka.'
  ),
  (
    '66666666-6666-4666-8666-000000000003', 'Gerakan mana yang menunjukkan respons persetujuan singkat?', 'Baik / Setuju',
    'Ibu jari tegak disertai anggukan ringan menyampaikan respons positif "Baik" atau "Setuju" secara jelas dalam komunikasi visual.',
    'Baik', 'Pada ilustrasi ini, ibu jari tegak dan empat jari lainnya mengepal.'
  ),
  (
    '66666666-6666-4666-8666-000000000004', 'Huruf manakah yang dibentuk oleh sudut siku-siku ibu jari dan telunjuk?', 'Huruf L',
    'Sudut 90° antara ibu jari dan telunjuk membentuk siluet huruf L yang sangat mudah dikenali dari depan.',
    'Huruf L', 'Pada ilustrasi ini, ibu jari dan telunjuk membentuk sudut siku-siku.'
  )
) as v (id, old_prompt, old_word, old_explanation, word, explanation)
where q.id = v.id::uuid
  and (q.prompt, q.target_word, q.explanation) = (v.old_prompt, v.old_word, v.old_explanation);

update public.quiz_options o
set sublabel = v.new
from (values
  ('77777777-7777-4777-8777-000000000001', 'Kelima jari terbuka rileks menghadap depan', 'Kelima jari terbuka dan renggang.'),
  ('77777777-7777-4777-8777-000000000002', 'Empat jari mengepal, ibu jari ke atas', 'Ibu jari tegak, empat jari lainnya mengepal.'),
  ('77777777-7777-4777-8777-000000000003', 'Hanya telunjuk yang terangkat lurus', 'Telunjuk tegak, jari lainnya menutup.'),
  ('77777777-7777-4777-8777-000000000004', 'Ibu jari dan telunjuk bertemu melingkar', 'Ujung ibu jari dan telunjuk bertemu, tiga jari lainnya terbuka.'),
  ('77777777-7777-4777-8777-000000000005', 'Telunjuk dan jari tengah membuka', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.'),
  ('77777777-7777-4777-8777-000000000006', 'Ibu jari, telunjuk, dan jari tengah terbuka', 'Ibu jari, telunjuk, dan jari tengah terbuka, dua jari lainnya menutup.'),
  ('77777777-7777-4777-8777-000000000007', 'Empat jari berdiri, ibu jari melipat', 'Empat jari tegak, ibu jari melipat ke telapak.'),
  ('77777777-7777-4777-8777-000000000008', 'Seluruh jari merenggang seimbang', 'Kelima jari terbuka dan renggang.'),
  ('77777777-7777-4777-8777-000000000009', 'Keempat jari sejajar mengarah ke depan', 'Empat jari lurus dan rapat.'),
  ('77777777-7777-4777-8777-000000000010', 'Telunjuk membentuk kait lembut', 'Telunjuk melengkung, jari lainnya menutup.'),
  ('77777777-7777-4777-8777-000000000011', 'Ibu jari lurus ke atas dengan kepalan rileks', 'Ibu jari tegak, empat jari lainnya mengepal.'),
  ('77777777-7777-4777-8777-000000000012', 'Hanya jari kelingking yang berdiri lurus', 'Kelingking tegak, jari lainnya menutup.'),
  ('77777777-7777-4777-8777-000000000013', 'Semua jari membentuk kurva melingkar', 'Kelima jari melengkung.'),
  ('77777777-7777-4777-8777-000000000014', 'Ibu jari horizontal dan telunjuk vertikal', 'Ibu jari ke samping, telunjuk tegak, jari lainnya menutup.'),
  ('77777777-7777-4777-8777-000000000015', 'Telunjuk, tengah, dan manis terbuka', 'Telunjuk, jari tengah, dan jari manis terbuka.'),
  ('77777777-7777-4777-8777-000000000016', 'Dua ujung tangan membuka berlawanan', 'Ibu jari dan kelingking terbuka, tiga jari lainnya menutup.')
) as v (id, old, new)
where o.id = v.id::uuid and o.sublabel = v.old;

-- Options are added only together with their question, so an edited question stays as it is.
with added as (
  insert into public.quiz_questions (id, lesson_id, prompt, target_word, explanation, xp_reward, sort_order, is_published)
  select v.id::uuid, l.id, 'Mana bentuk tangan untuk “' || v.word || '”?', v.word, v.explanation, 25, v.sort_order, true
  from (values
    ('66666666-6666-4666-8666-000000000005', '44444444-4444-4444-8444-000000000002', 'Terima kasih', 'Pada ilustrasi ini, empat jari lurus dan rapat.', 5),
    ('66666666-6666-4666-8666-000000000006', '44444444-4444-4444-8444-000000000003', 'Belajar', 'Pada ilustrasi ini, kelima jari menguncup.', 6),
    ('66666666-6666-4666-8666-000000000007', '44444444-4444-4444-8444-000000000005', 'Angka 1', 'Pada ilustrasi ini, telunjuk tegak dan jari lainnya menutup.', 7),
    ('66666666-6666-4666-8666-000000000008', '44444444-4444-4444-8444-000000000005', 'Angka 2', 'Pada ilustrasi ini, telunjuk dan jari tengah tegak.', 8),
    ('66666666-6666-4666-8666-000000000009', '44444444-4444-4444-8444-000000000005', 'Angka 4', 'Pada ilustrasi ini, empat jari tegak dan ibu jari melipat.', 9),
    ('66666666-6666-4666-8666-000000000010', '44444444-4444-4444-8444-000000000005', 'Angka 5', 'Pada ilustrasi ini, kelima jari terbuka dan renggang.', 10)
  ) as v (id, lesson_id, word, explanation, sort_order)
  join public.lessons l on l.id = v.lesson_id::uuid
  on conflict (id) do nothing
  returning id
)
insert into public.quiz_options (id, question_id, label, sublabel, pose_id, is_correct, sort_order)
select v.id::uuid, added.id, v.label, v.sublabel, v.pose_id, v.is_correct, v.sort_order
from (values
  ('77777777-7777-4777-8777-000000000017', '66666666-6666-4666-8666-000000000005', 'Telunjuk Tegak', 'Telunjuk tegak, jari lainnya menutup.', 'angka_satu', false, 1),
  ('77777777-7777-4777-8777-000000000018', '66666666-6666-4666-8666-000000000005', 'Jari Rapat', 'Empat jari lurus dan rapat.', 'terima_kasih', true, 2),
  ('77777777-7777-4777-8777-000000000019', '66666666-6666-4666-8666-000000000005', 'Ibu Jari & Kelingking', 'Ibu jari dan kelingking terbuka, tiga jari lainnya menutup.', 'alfabet_Y', false, 3),
  ('77777777-7777-4777-8777-000000000020', '66666666-6666-4666-8666-000000000005', 'Lingkaran Jari', 'Ujung ibu jari dan telunjuk bertemu, tiga jari lainnya terbuka.', 'oke', false, 4),

  ('77777777-7777-4777-8777-000000000021', '66666666-6666-4666-8666-000000000006', 'Telapak Terbuka', 'Kelima jari terbuka dan renggang.', 'halo', false, 1),
  ('77777777-7777-4777-8777-000000000022', '66666666-6666-4666-8666-000000000006', 'Ibu Jari Tegak', 'Ibu jari tegak, empat jari lainnya mengepal.', 'baik', false, 2),
  ('77777777-7777-4777-8777-000000000023', '66666666-6666-4666-8666-000000000006', 'Jari Menguncup', 'Kelima jari menguncup.', 'belajar', true, 3),
  ('77777777-7777-4777-8777-000000000024', '66666666-6666-4666-8666-000000000006', 'Dua Jari (V)', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.', 'angka_dua', false, 4),

  ('77777777-7777-4777-8777-000000000025', '66666666-6666-4666-8666-000000000007', 'Telunjuk Tegak', 'Telunjuk tegak, jari lainnya menutup.', 'angka_satu', true, 1),
  ('77777777-7777-4777-8777-000000000026', '66666666-6666-4666-8666-000000000007', 'Dua Jari (V)', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.', 'angka_dua', false, 2),
  ('77777777-7777-4777-8777-000000000027', '66666666-6666-4666-8666-000000000007', 'Tiga Jari Aktif', 'Ibu jari, telunjuk, dan jari tengah terbuka, dua jari lainnya menutup.', 'angka_tiga', false, 3),
  ('77777777-7777-4777-8777-000000000028', '66666666-6666-4666-8666-000000000007', 'Empat Jari Lurus', 'Empat jari tegak, ibu jari melipat ke telapak.', 'angka_empat', false, 4),

  ('77777777-7777-4777-8777-000000000029', '66666666-6666-4666-8666-000000000008', 'Telunjuk Tegak', 'Telunjuk tegak, jari lainnya menutup.', 'angka_satu', false, 1),
  ('77777777-7777-4777-8777-000000000030', '66666666-6666-4666-8666-000000000008', 'Dua Jari (V)', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.', 'angka_dua', true, 2),
  ('77777777-7777-4777-8777-000000000031', '66666666-6666-4666-8666-000000000008', 'Empat Jari Lurus', 'Empat jari tegak, ibu jari melipat ke telapak.', 'angka_empat', false, 3),
  ('77777777-7777-4777-8777-000000000032', '66666666-6666-4666-8666-000000000008', 'Lima Jari Terbuka', 'Kelima jari terbuka dan renggang.', 'angka_lima', false, 4),

  ('77777777-7777-4777-8777-000000000033', '66666666-6666-4666-8666-000000000009', 'Dua Jari (V)', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.', 'angka_dua', false, 1),
  ('77777777-7777-4777-8777-000000000034', '66666666-6666-4666-8666-000000000009', 'Tiga Jari Aktif', 'Ibu jari, telunjuk, dan jari tengah terbuka, dua jari lainnya menutup.', 'angka_tiga', false, 2),
  ('77777777-7777-4777-8777-000000000035', '66666666-6666-4666-8666-000000000009', 'Empat Jari Lurus', 'Empat jari tegak, ibu jari melipat ke telapak.', 'angka_empat', true, 3),
  ('77777777-7777-4777-8777-000000000036', '66666666-6666-4666-8666-000000000009', 'Lima Jari Terbuka', 'Kelima jari terbuka dan renggang.', 'angka_lima', false, 4),

  ('77777777-7777-4777-8777-000000000037', '66666666-6666-4666-8666-000000000010', 'Telunjuk Tegak', 'Telunjuk tegak, jari lainnya menutup.', 'angka_satu', false, 1),
  ('77777777-7777-4777-8777-000000000038', '66666666-6666-4666-8666-000000000010', 'Tiga Jari Aktif', 'Ibu jari, telunjuk, dan jari tengah terbuka, dua jari lainnya menutup.', 'angka_tiga', false, 2),
  ('77777777-7777-4777-8777-000000000039', '66666666-6666-4666-8666-000000000010', 'Empat Jari Lurus', 'Empat jari tegak, ibu jari melipat ke telapak.', 'angka_empat', false, 3),
  ('77777777-7777-4777-8777-000000000040', '66666666-6666-4666-8666-000000000010', 'Lima Jari Terbuka', 'Kelima jari terbuka dan renggang.', 'angka_lima', true, 4)
) as v (id, question_id, label, sublabel, pose_id, is_correct, sort_order)
join added on added.id = v.question_id::uuid;

-- 4. Plainer wording for the blocks of migration 004
update public.lesson_contents c
set title = v.title,
    payload = c.payload || v.payload::jsonb
from (values
  ('55555555-5555-4555-8555-000000000001', 'Mengapa Kontak Mata Penting?', 'Kontak mata dulu',
   '{"body": "Mulai setelah lawan bicara melihatmu. Dalam komunikasi Tuli, memutus kontak mata terasa seperti memutus kalimat di tengah jalan."}'),
  ('55555555-5555-4555-8555-000000000002', 'Cek Pemahaman Cepat', 'Ekspresi wajah',
   '{"statement": "Dalam BISINDO, ekspresi wajah hanya hiasan dan tidak mengubah makna.", "explanation": "Ekspresi wajah ikut membentuk makna, misalnya membedakan pertanyaan dan pernyataan."}'),
  ('55555555-5555-4555-8555-000000000003', 'Latihan Mandiri 30 Detik', 'Coba sendiri', '{}'),
  ('55555555-5555-4555-8555-000000000004', 'Cocokkan Konteks & Gestur', 'Mana yang cocok?', '{}')
) as v (id, old_title, title, payload)
where c.id = v.id::uuid and c.title = v.old_title;
