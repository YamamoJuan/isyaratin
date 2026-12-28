-- ============================================================================
-- Migration 015: Team vocabulary
-- Purpose: The course "Kosakata dasar", before the sentences: four packages with the words the team recorded and named,
--          each with cards and a quiz. A course of its own, so nobody's open lessons or finished courses change.
--          The camera stage comes from the videos of the cards, not from the database.
-- Movements are not described, because nobody verified them. Labels stay unverified as BISINDO.
-- Runs once: when the course exists, nothing happens, so later edits and deletions stay. Touches no learner data.
-- After changing this file: npx vitest run -u
-- ============================================================================
do $migration$
declare
  v_course uuid := md5('course:kosakata-dasar')::uuid;
  v_module uuid := md5('module:kosakata-dasar')::uuid;
  v_package record;
begin
  if exists (select 1 from public.courses where id = v_course or slug = 'kosakata-dasar') then
    return;
  end if;

  insert into public.courses
    (id, learning_path_id, slug, title, description, difficulty, estimated_minutes, accent, objectives, sort_order)
  select v_course, c.learning_path_id, 'kosakata-dasar', 'Kosakata dasar', 'Kata untuk menyapa, berkenalan, dan bersikap sopan, dengan video tim.',
    'Pemula', 24, 'tangerine', '["Mengenali 17 kata di video", "Menirukan setiap kata di depan kamera"]', c.sort_order - 1
  from public.courses c where c.slug = 'kosakata-interaksi-harian';
  if not found then
    return;
  end if;
  insert into public.modules (id, course_id, title, description, sort_order)
  values (v_module, v_course, 'Paket kata', 'Lihat kartunya, tirukan gerakannya, lalu kerjakan kuisnya.', 1);

  -- "Selamat" is not in the package of "Selamat pagi": as a wrong answer there it would be half right.
  for v_package in
    select p.n, md5('lesson:' || p.slug)::uuid as id, p.slug, p.title, p.subtitle, p.words, p.meanings, cardinality(p.words) as size
    from (values
      (1, 'kata-menyapa', 'Paket 1: Menyapa', 'Hai dan salam sepanjang hari.',
        array['Hai', 'Selamat pagi', 'Selamat siang', 'Selamat sore'],
        array['Sapaan santai.', 'Salam di pagi hari.', 'Salam di siang hari.', 'Salam di sore hari.']),
      (2, 'kata-kenalan', 'Paket 2: Kenalan dan pamit', 'Memperkenalkan diri sampai pulang.',
        array['Perkenalkan', 'Nama', 'Salam kenal', 'Selamat', 'Pulang'],
        array['Membuka perkenalan.', 'Sebutan untuk seseorang.', 'Diucapkan setelah berkenalan.', 'Ucapan untuk kabar baik.', 'Kembali ke rumah.']),
      (3, 'kata-sopan-santun', 'Paket 3: Sopan santun', 'Meminta maaf, meminta tolong, dan berterima kasih.',
        array['Maaf', 'Tolong', 'Terima kasih', 'Sama-sama'],
        array['Mengakui kesalahan.', 'Meminta bantuan.', 'Menghargai kebaikan orang.', 'Membalas ucapan terima kasih.']),
      (4, 'kata-mau-dan-tidak', 'Paket 4: Mau dan tidak', 'Menerima dan menolak.',
        array['Tidak', 'Mau', 'Tidak mau', 'Tidak suka'],
        array['Menjawab bukan atau menolak.', 'Menerima atau menginginkan sesuatu.', 'Menolak ajakan atau tawaran.', 'Menyebut hal yang tidak disukai.'])
    ) p (n, slug, title, subtitle, words, meanings)
  loop
    insert into public.lessons (id, module_id, slug, title, subtitle, duration_minutes, difficulty, sort_order)
    values (v_package.id, v_module, v_package.slug, v_package.title, v_package.subtitle, 6, 'Pemula', v_package.n);

    insert into public.learning_cards (id, lesson_id, term, meaning, note, video_url, sort_order)
    select md5('kata:card:' || w.word)::uuid, v_package.id, w.word, w.meaning, 'Balik lagi untuk menonton videonya.',
      '/videos/kata_' || translate(lower(w.word), ' -', '__') || '.mp4', w.i
    from unnest(v_package.words, v_package.meanings) with ordinality w (word, meaning, i);

    -- Every word once by its video, then the second and the fourth word among four videos.
    insert into public.quiz_questions (id, lesson_id, kind, prompt, target_word, explanation, video_url, sort_order)
    select md5('kata:' || k.kind || ':' || c.term)::uuid, v_package.id, k.kind,
      case k.kind when 'meaning_choice' then 'Kata apa di video ini?' else 'Mana video “' || c.term || '”?' end,
      c.term, 'Di video tim kami, ini “' || c.term || '”.',
      case when k.kind = 'meaning_choice' then c.video_url end,
      c.sort_order + case when k.kind = 'meaning_choice' then 0 else 10 end
    from public.learning_cards c
    cross join (values ('meaning_choice'), ('sign_choice')) k (kind)
    where c.lesson_id = v_package.id and (k.kind = 'meaning_choice' or c.sort_order in (2, 4));

    -- The word itself and the three after it, going round within the package.
    insert into public.quiz_options (id, question_id, label, video_url, is_correct, sort_order)
    select md5(q.id || ':' || i)::uuid, q.id, o.term, case when q.kind = 'sign_choice' then o.video_url end, i = 0, o.sort_order
    from public.quiz_questions q
    join public.learning_cards c on c.lesson_id = q.lesson_id and c.term = q.target_word
    cross join generate_series(0, 3) i
    join public.learning_cards o on o.lesson_id = q.lesson_id and o.sort_order = (c.sort_order - 1 + i) % v_package.size + 1
    where q.lesson_id = v_package.id;
  end loop;
end
$migration$;
