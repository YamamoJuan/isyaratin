-- ============================================================================
-- Migration 014: Daily sentences
-- Purpose: Lessons for the two empty courses, "Kosakata interaksi harian" and "Ekspresi & umpan balik visual".
--          Every card is one sentence from "Kalimat Sehari-hari dalam BISINDO", parts 1 and 2, by Dan Hyuk on YouTube.
--          The video is never copied: the app plays that piece in YouTube's own player, with credit and a link.
-- Words and their order are those written in the video. Nothing here was verified by a BISINDO teacher.
-- Runs once: when one of its lessons exists, nothing happens, so later edits and deletions stay. Texts of the courses
-- change only where they are still the seeded ones. Touches no learner data.
-- After changing this file: npx vitest run -u
-- ============================================================================
do $migration$
declare
  v_choice record;
begin
  if exists (select 1 from public.lessons where slug like 'kalimat-%') then
    return;
  end if;

  -- The old texts promised words for campus and work, facial expressions and nodding.
  update public.courses c set description = v.new
  from (values
    ('kosakata-interaksi-harian', 'Kosakata untuk kampus, tempat kerja, dan ruang publik.', 'Kalimat untuk berkenalan, mengobrol, pamit, dan saling membantu.'),
    ('ekspresi-dan-umpan-balik', 'Mimik wajah, anggukan, dan gestur singkat dalam percakapan.', 'Kalimat untuk menanyakan kabar dan memberi tahu kalau belum paham.')
  ) v (slug, old, new)
  where c.slug = v.slug and c.description = v.old;
  update public.courses c set objectives = v.new::jsonb
  from (values
    ('kosakata-interaksi-harian',
     '["Mengungkapkan rasa terima kasih dan permohonan bantuan", "Memperkenalkan diri sebagai pemelajar BISINDO", "Menggabungkan gestur dengan tempo gerakan yang tenang"]',
     '["Memperkenalkan diri dan menanyakan nama", "Menanyakan asal dan kegiatan", "Meminta dan menawarkan bantuan"]'),
    ('ekspresi-dan-umpan-balik',
     '["Memberikan respons persetujuan secara visual", "Menyelaraskan mimik wajah dengan makna kalimat", "Meminta pengulangan dengan sopan saat belum paham"]',
     '["Menanyakan dan menjawab kabar", "Memberi tahu kalau belum paham", "Meminta kalimat diulang"]')
  ) v (slug, old, new)
  where c.slug = v.slug and c.objectives = v.old::jsonb;
  update public.modules m set title = v.new_title, description = v.new_description
  from (values
    ('33333333-3333-4333-8333-000000000004'::uuid, 'Kata sapaan & bantuan', 'Kosakata penting untuk interaksi ramah di ruang publik.', 'Kalimat sehari-hari', 'Tonton kalimatnya, tirukan, lalu kerjakan kuisnya.'),
    ('33333333-3333-4333-8333-000000000005'::uuid, 'Bahasa tubuh & persetujuan', 'Memadukan gestur positif dengan ekspresi wajah.', 'Kabar dan umpan balik', 'Tonton kalimatnya, tirukan, lalu kerjakan kuisnya.')
  ) v (id, old_title, old_description, new_title, new_description)
  where m.id = v.id and m.title = v.old_title and m.description = v.old_description;

  insert into public.lessons (id, module_id, slug, title, subtitle, duration_minutes, difficulty, sort_order)
  select md5('lesson:' || v.slug)::uuid, m.id, v.slug, v.title, v.subtitle, v.minutes, 'Dasar', v.n
  from (values
    ('33333333-3333-4333-8333-000000000004'::uuid, 1, 'kalimat-kenalan', 'Paket 1: Kenalan', 'Menyapa, menyebut nama, dan menanyakan nama.', 8),
    ('33333333-3333-4333-8333-000000000004'::uuid, 2, 'kalimat-asal-dan-berteman', 'Paket 2: Asal dan berteman', 'Menanyakan asal dan mengajak berteman.', 9),
    ('33333333-3333-4333-8333-000000000004'::uuid, 3, 'kalimat-aktivitas-dan-pamit', 'Paket 3: Aktivitas dan pamit', 'Membicarakan kegiatan, lalu berpamitan.', 10),
    ('33333333-3333-4333-8333-000000000004'::uuid, 4, 'kalimat-saling-membantu', 'Paket 4: Saling membantu', 'Menawarkan dan meminta bantuan.', 10),
    ('33333333-3333-4333-8333-000000000005'::uuid, 1, 'kalimat-kabar-dan-perasaan', 'Paket 1: Kabar dan perasaan', 'Menanyakan kabar dan siap mendengarkan.', 8),
    ('33333333-3333-4333-8333-000000000005'::uuid, 2, 'kalimat-umpan-balik', 'Paket 2: Umpan balik', 'Memberi tahu kalau belum paham.', 5)
  ) v (module_id, n, slug, title, subtitle, minutes)
  join public.modules m on m.id = v.module_id;

  -- The piece of the video in which the sentence is shown whole, word by word, and whole again, in seconds.
  insert into public.learning_cards (id, lesson_id, term, meaning, note, video_url, sort_order)
  select md5(v.slug || ':card:' || v.n)::uuid, l.id, v.term, v.meaning, v.note,
    'https://www.youtube-nocookie.com/embed/' || v.video || '?start=' || v.first || '&end=' || v.last || '&rel=0', v.n
  from (values
    ('kalimat-kenalan', 1, 'Halo, apa kabar?', 'Menyapa dan menanyakan kabar.', 'Urutan di video: halo, apa, kabar.', 'NaafQwd0XEY', 12, 45),
    ('kalimat-kenalan', 2, 'Perkenalkan, nama aku …', 'Memperkenalkan diri.', 'Urutan di video: perkenalkan, nama, aku, lalu namamu dieja.', 'NaafQwd0XEY', 45, 90),
    ('kalimat-kenalan', 3, 'Nama kamu siapa?', 'Menanyakan nama.', 'Urutan di video: nama, kamu, siapa.', 'NaafQwd0XEY', 90, 125),
    ('kalimat-kenalan', 4, 'Salam kenal', 'Diucapkan setelah berkenalan.', 'Di video, “salam kenal” ditunjukkan sebagai satu gerakan.', 'NaafQwd0XEY', 191, 208),
    ('kalimat-asal-dan-berteman', 1, 'Saya berasal dari Jakarta', 'Menyebut kota asal.', 'Urutan di video: saya, berasal, dari, Jakarta.', 'NaafQwd0XEY', 125, 165),
    ('kalimat-asal-dan-berteman', 2, 'Kamu dari mana?', 'Menanyakan asal.', 'Urutan di video: kamu, dari, mana.', 'NaafQwd0XEY', 166, 191),
    ('kalimat-asal-dan-berteman', 3, 'Senang bertemu dengan kamu', 'Menunjukkan bahwa kamu senang bertemu.', 'Urutan di video: senang, bertemu, dengan kamu.', 'NaafQwd0XEY', 208, 248),
    ('kalimat-asal-dan-berteman', 4, 'Apakah boleh kita berteman?', 'Mengajak berteman.', 'Urutan di video: apakah, boleh, kita, berteman.', 'NaafQwd0XEY', 325, 374),
    ('kalimat-aktivitas-dan-pamit', 1, 'Kamu lagi apa?', 'Menanyakan kegiatan saat ini.', 'Urutan di video: kamu, lagi, apa.', 'pgyXPdeucQc', 10, 41),
    ('kalimat-aktivitas-dan-pamit', 2, 'Aku lagi makan', 'Memberi tahu bahwa kamu sedang makan.', 'Urutan di video: aku, lagi, makan.', 'pgyXPdeucQc', 42, 68),
    ('kalimat-aktivitas-dan-pamit', 3, 'Mari kita belajar bersama', 'Mengajak belajar bersama.', 'Urutan di video: mari, kita, belajar, bersama.', 'pgyXPdeucQc', 68, 125),
    ('kalimat-aktivitas-dan-pamit', 4, 'Sampai jumpa lagi', 'Berpamitan.', 'Urutan di video: sampai, jumpa, lagi.', 'NaafQwd0XEY', 248, 290),
    ('kalimat-aktivitas-dan-pamit', 5, 'Dah, hati-hati di jalan', 'Melepas seseorang yang akan pergi.', 'Urutan di video: dah, hati-hati, di jalan.', 'NaafQwd0XEY', 291, 324),
    ('kalimat-saling-membantu', 1, 'Ada yang bisa saya bantu?', 'Menawarkan bantuan.', 'Urutan di video: ada, yang bisa, saya, bantu.', 'pgyXPdeucQc', 207, 253),
    ('kalimat-saling-membantu', 2, 'Kamu butuh bantuan?', 'Menanyakan apakah seseorang perlu dibantu.', 'Urutan di video: kamu, butuh, bantuan.', 'pgyXPdeucQc', 254, 286),
    ('kalimat-saling-membantu', 3, 'Tolong bantu saya', 'Meminta bantuan.', 'Urutan di video: tolong, bantu, saya.', 'pgyXPdeucQc', 416, 457),
    ('kalimat-saling-membantu', 4, 'Boleh saya pinjam sebentar?', 'Meminta izin meminjam.', 'Urutan di video: boleh, saya, pinjam, sebentar.', 'pgyXPdeucQc', 358, 416),
    ('kalimat-saling-membantu', 5, 'Kita kerjakan bersama-sama', 'Mengajak mengerjakan sesuatu bersama.', 'Urutan di video: kita, kerjakan, bersama-sama.', 'pgyXPdeucQc', 457, 493),
    ('kalimat-kabar-dan-perasaan', 1, 'Bagaimana hari kamu?', 'Menanyakan hari seseorang.', 'Urutan di video: bagaimana, hari, kamu.', 'NaafQwd0XEY', 375, 410),
    ('kalimat-kabar-dan-perasaan', 2, 'Alhamdulillah, aku sehat', 'Menjawab bahwa kabarmu baik.', 'Urutan di video: alhamdulillah, saya, sehat.', 'NaafQwd0XEY', 410, 459),
    ('kalimat-kabar-dan-perasaan', 3, 'Kalau ada masalah, cerita aja', 'Memberi tahu bahwa kamu siap mendengarkan.', 'Urutan di video: kalau, ada, masalah, cerita, saja.', 'pgyXPdeucQc', 287, 358),
    ('kalimat-umpan-balik', 1, 'Aku tidak mengerti', 'Memberi tahu bahwa kamu belum paham.', 'Urutan di video: aku, tidak mengerti.', 'pgyXPdeucQc', 125, 156),
    ('kalimat-umpan-balik', 2, 'Tolong ulangi', 'Meminta seseorang mengulang.', 'Urutan di video: tolong, ulangi.', 'pgyXPdeucQc', 157, 206)
  ) v (slug, n, term, meaning, note, video, first, last)
  join public.lessons l on l.slug = v.slug;

  -- Sentences of three words or more, put in the order of the video. The words come from the note on the card.
  insert into public.quiz_questions (id, lesson_id, kind, prompt, target_word, explanation, sort_order)
  select md5('kalimat:urut:' || c.id)::uuid, c.lesson_id, 'ordering',
    'Urutkan seperti di video: ' || lower(left(c.meaning, 1)) || substr(rtrim(c.meaning, '.'), 2), c.term, c.term, 10 + c.sort_order
  from public.learning_cards c join public.lessons l on l.id = c.lesson_id
  where l.slug like 'kalimat-%' and c.note ~ '^Urutan di video: [^,]+,[^,]+,';
  insert into public.quiz_options (id, question_id, label, sort_order)
  select md5('kalimat:urut:' || c.id || ':' || w.n)::uuid, q.id, upper(left(w.word, 1)) || substr(w.word, 2), w.n
  from public.learning_cards c
  join public.quiz_questions q on q.id = md5('kalimat:urut:' || c.id)::uuid
  cross join lateral string_to_table(rtrim(replace(c.note, 'Urutan di video: ', ''), '.'), ', ') with ordinality w (word, n)
  where w.word not like 'lalu %';

  -- What each sentence is for.
  insert into public.quiz_questions (id, lesson_id, kind, prompt, target_word, explanation, sort_order)
  select md5('kalimat:pasang:' || l.slug)::uuid, l.id, 'matching', 'Pasangkan kegunaan dengan kalimatnya', l.title,
    'Lihat lagi kartunya kalau ada yang tertukar.', 20
  from public.lessons l where l.slug like 'kalimat-%';
  insert into public.quiz_options (id, question_id, label, sublabel, sort_order)
  select md5('kalimat:pasang:' || c.id)::uuid, md5('kalimat:pasang:' || l.slug)::uuid, c.term, rtrim(c.meaning, '.'), c.sort_order
  from public.learning_cards c join public.lessons l on l.id = c.lesson_id
  where l.slug like 'kalimat-%' and c.sort_order <= 5
    -- "Kamu butuh bantuan?" would fit "Menawarkan bantuan" as well, and four rows are enough.
    and c.term not in ('Kamu butuh bantuan?', 'Dah, hati-hati di jalan');
  -- That package has two sentences, and a match needs three.
  insert into public.quiz_options (id, question_id, label, sublabel, sort_order)
  select md5('kalimat:pasang:umpan-balik:3')::uuid, q.id, 'Ada yang bisa saya bantu?', 'Menawarkan bantuan', 3
  from public.quiz_questions q where q.id = md5('kalimat:pasang:kalimat-umpan-balik')::uuid;

  -- Which sentence fits. The first answer is the right one.
  for v_choice in
    select l.id as lesson_id, md5('kalimat:pilih:' || v.slug || ':' || v.n)::uuid as id, v.*
    from (values
      ('kalimat-kenalan', 1, 'Temanmu bertanya, “Nama kamu siapa?” Mana balasan yang cocok?', 'Kamu menyebut namamu.',
        array['Perkenalkan, nama aku …', 'Kamu dari mana?', 'Sampai jumpa lagi', 'Tolong ulangi']),
      ('kalimat-asal-dan-berteman', 1, 'Temanmu bertanya, “Kamu dari mana?” Mana balasan yang cocok?', 'Kamu menyebut kota asalmu.',
        array['Saya berasal dari Jakarta', 'Nama kamu siapa?', 'Apakah boleh kita berteman?', 'Aku lagi makan']),
      ('kalimat-aktivitas-dan-pamit', 1, 'Temanmu bertanya, “Kamu lagi apa?” Mana balasan yang cocok?', 'Kamu menyebut kegiatanmu.',
        array['Aku lagi makan', 'Dah, hati-hati di jalan', 'Salam kenal', 'Saya berasal dari Jakarta']),
      ('kalimat-saling-membantu', 1, 'Kamu ingin memakai pulpen temanmu sebentar. Mana kalimat yang cocok?', 'Kamu meminta izin meminjam.',
        array['Boleh saya pinjam sebentar?', 'Kamu butuh bantuan?', 'Kita kerjakan bersama-sama', 'Ada yang bisa saya bantu?']),
      ('kalimat-saling-membantu', 2, 'Temanmu kesulitan mengangkat meja. Kamu ingin menolong. Mana kalimat yang cocok?', 'Kamu menawarkan bantuan.',
        array['Ada yang bisa saya bantu?', 'Tolong bantu saya', 'Boleh saya pinjam sebentar?', 'Aku lagi makan']),
      ('kalimat-kabar-dan-perasaan', 1, 'Temanmu bertanya, “Halo, apa kabar?” Mana balasan yang cocok?', 'Kamu menjawab kabarmu.',
        array['Alhamdulillah, aku sehat', 'Nama kamu siapa?', 'Tolong ulangi', 'Sampai jumpa lagi']),
      ('kalimat-kabar-dan-perasaan', 2, 'Temanmu terlihat sedih dan kamu siap mendengarkan. Mana kalimat yang cocok?', 'Kamu mengajaknya bercerita.',
        array['Kalau ada masalah, cerita aja', 'Alhamdulillah, aku sehat', 'Boleh saya pinjam sebentar?', 'Aku lagi makan']),
      ('kalimat-umpan-balik', 1, 'Kamu ingin memberi tahu bahwa kamu belum paham. Mana kalimat yang cocok?', 'Kamu bilang bahwa kamu tidak mengerti.',
        array['Aku tidak mengerti', 'Aku lagi makan', 'Salam kenal', 'Sampai jumpa lagi']),
      ('kalimat-umpan-balik', 2, 'Kamu ingin temanmu mengulang kalimatnya. Mana kalimat yang cocok?', 'Kamu memintanya mengulang.',
        array['Tolong ulangi', 'Tolong bantu saya', 'Kamu lagi apa?', 'Kamu dari mana?'])
    ) v (slug, n, prompt, explanation, answers)
    join public.lessons l on l.slug = v.slug
  loop
    insert into public.quiz_questions (id, lesson_id, kind, prompt, target_word, explanation, sort_order)
    values (v_choice.id, v_choice.lesson_id, 'meaning_choice', v_choice.prompt, v_choice.answers[1], v_choice.explanation, v_choice.n);
    insert into public.quiz_options (id, question_id, label, is_correct, sort_order)
    select md5(v_choice.id || ':' || a.n)::uuid, v_choice.id, a.label, a.n = 1, a.n
    from unnest(v_choice.answers) with ordinality a (label, n);
  end loop;
end
$migration$;
