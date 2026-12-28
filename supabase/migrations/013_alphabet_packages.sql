-- ============================================================================
-- Migration 013: Alphabet packages
-- Purpose: The course "Abjad A sampai Z", next to the numbers: five packages with the team's video of every letter,
--          each with cards and a quiz. The camera stage comes from the videos of the cards, not from the database.
-- Finger positions are not described, because nobody verified them. Labels stay unverified as BISINDO.
-- Runs once: when the course exists, nothing happens, so later edits and deletions stay. Touches no learner data.
-- After changing this file: npx vitest run -u
-- ============================================================================
do $migration$
declare
  v_course uuid := md5('course:abjad')::uuid;
  v_module uuid := md5('module:abjad')::uuid;
  v_package record;
begin
  if exists (select 1 from public.courses where id = v_course or slug = 'abjad') then
    return;
  end if;

  insert into public.courses
    (id, learning_path_id, slug, title, description, difficulty, estimated_minutes, accent, objectives, sort_order)
  select v_course, c.learning_path_id, 'abjad', 'Abjad A sampai Z', 'Semua huruf dalam lima paket kecil, dengan video tim.',
    'Pemula', 30, 'lavender', '["Mengenali huruf A sampai Z di video", "Menirukan setiap huruf di depan kamera"]', c.sort_order + 1
  from public.courses c where c.slug = 'ejaan-jari-dan-hitungan';
  if not found then
    return;
  end if;
  insert into public.modules (id, course_id, title, description, sort_order)
  values (v_module, v_course, 'Paket huruf', 'Lihat kartunya, tirukan gerakannya, lalu kerjakan kuisnya.', 1);

  for v_package in
    select p.n, md5('lesson:abjad-' || p.n)::uuid as id, p.first, p.last, ascii(p.first) as start, ascii(p.last) - ascii(p.first) + 1 as size
    from (values (1, 'A', 'E'), (2, 'F', 'J'), (3, 'K', 'O'), (4, 'P', 'T'), (5, 'U', 'Z')) p (n, first, last)
  loop
    insert into public.lessons (id, module_id, slug, title, subtitle, duration_minutes, difficulty, sort_order)
    values (
      v_package.id, v_module, lower('abjad-' || v_package.first || '-' || v_package.last),
      'Paket ' || v_package.n || ': ' || v_package.first || '–' || v_package.last,
      'Huruf ' || v_package.first || ' sampai ' || v_package.last || '.', 6, 'Pemula', v_package.n
    );

    insert into public.learning_cards (id, lesson_id, term, meaning, note, video_url, sort_order)
    select md5('abjad:card:' || chr(l))::uuid, v_package.id, 'Huruf ' || chr(l), 'Huruf ke-' || l - 64 || ' dalam abjad.',
      'Balik lagi untuk menonton videonya.', '/videos/huruf_' || lower(chr(l)) || '.mp4', l - v_package.start + 1
    from generate_series(v_package.start, v_package.start + v_package.size - 1) l;

    -- Every letter once by its video, then the second letter among four videos and the fourth one typed.
    insert into public.quiz_questions (id, lesson_id, kind, prompt, target_word, explanation, video_url, sort_order)
    select md5('abjad:' || kind || ':' || letter)::uuid, v_package.id, kind,
      case kind
        when 'meaning_choice' then 'Huruf apa di video ini?'
        when 'sign_choice' then 'Mana video huruf ' || letter || '?'
        else 'Ketik huruf yang ada di video ini.'
      end,
      'Huruf ' || letter, 'Di video tim kami, ini huruf ' || letter || '.',
      case when kind <> 'sign_choice' then '/videos/huruf_' || lower(letter) || '.mp4' end, position
    from (
      select 'meaning_choice' as kind, chr(v_package.start + i) as letter, i + 1 as position
      from generate_series(0, v_package.size - 1) i
      union all values ('sign_choice', chr(v_package.start + 1), 11), ('fill_blank', chr(v_package.start + 3), 12)
    ) q;

    -- The letter itself and the three after it, going round within the package.
    insert into public.quiz_options (id, question_id, label, video_url, is_correct, sort_order)
    select md5(q.id || ':' || i)::uuid, q.id, 'Huruf ' || o.letter,
      case when q.kind = 'sign_choice' then '/videos/huruf_' || lower(o.letter) || '.mp4' end,
      i = 0, ascii(o.letter) - v_package.start + 1
    from public.quiz_questions q
    cross join generate_series(0, 3) i
    cross join lateral (select chr(v_package.start + (ascii(right(q.target_word, 1)) - v_package.start + i) % v_package.size) as letter) o
    where q.lesson_id = v_package.id and q.kind <> 'fill_blank';

    insert into public.quiz_options (id, question_id, label, is_correct, sort_order)
    select md5(q.id || ':' || o.i)::uuid, q.id, o.label, true, o.i
    from public.quiz_questions q
    cross join lateral (values (1, right(q.target_word, 1)), (2, q.target_word)) o (i, label)
    where q.lesson_id = v_package.id and q.kind = 'fill_blank';
  end loop;
end
$migration$;
