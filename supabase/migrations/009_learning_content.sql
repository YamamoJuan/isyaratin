-- ============================================================================
-- Migration 009: Learning content
-- Purpose: Completes "Dasar-dasar BISINDO": theory with named sources, hand shapes, cards and mixed questions.
--          Hands stay unverified illustrations. Vocabulary without verified material is announced, not taught.
-- Runs once: when its first module exists, nothing happens, so later edits and deletions stay.
-- src/lib/data/curriculum.json and src/lib/server/quiz-bank.json are generated from the result:
--   npx vitest run -u
-- ============================================================================
do $migration$
begin
  if exists (select 1 from public.modules where id = '33333333-3333-4333-8333-000000000011')
     or not exists (select 1 from public.courses where id = '22222222-2222-4222-8222-000000000001') then
    return;
  end if;

  update public.courses
  set description = 'Kenali BISINDO dan etikanya, baca bentuk tangan, lalu pelajari kosakata pertamamu.',
      estimated_minutes = 45,
      objectives = '["Menjelaskan apa itu BISINDO dan bedanya dengan SIBI", "Berkomunikasi dengan sopan bersama teman Tuli", "Membaca bentuk tangan jari demi jari", "Mengingat empat kosakata pertama"]'
  where id = '22222222-2222-4222-8222-000000000001'
    and description = 'Bentuk tangan untuk halo, terima kasih, belajar, dan baik.';

  insert into public.modules (id, course_id, title, description, sort_order, unlock_after_module_id) values
    ('33333333-3333-4333-8333-000000000011', '22222222-2222-4222-8222-000000000001', 'Pengenalan BISINDO', 'Bahasanya, komunitasnya, dan etikanya.', 1, null),
    ('33333333-3333-4333-8333-000000000012', '22222222-2222-4222-8222-000000000001', 'Dasar-dasar isyarat', 'Bentuk tangan, arah, gerak, dan ekspresi.', 2, '33333333-3333-4333-8333-000000000011');
  update public.modules
  set sort_order = 3, unlock_after_module_id = '33333333-3333-4333-8333-000000000012',
      title = case title when 'Membuka percakapan' then 'Kosakata: salam' else title end
  where id = '33333333-3333-4333-8333-000000000001';
  update public.modules
  set sort_order = 4, title = case title when 'Respons & perkenalan' then 'Kosakata: sehari-hari' else title end
  where id = '33333333-3333-4333-8333-000000000002';

  -- Only rewards that still have their first value.
  update public.lessons l set xp_reward = 20
  from (values ('sapaan-halo', 40), ('terima-kasih', 50), ('kosakata-belajar', 55), ('ekspresi-baik', 45), ('angka-dasar', 60)) v (slug, old)
  where l.slug = v.slug and l.xp_reward = v.old;

  insert into public.lessons (id, module_id, slug, title, subtitle, duration_minutes, difficulty, pose_id, sort_order, is_coming_soon) values
    (md5('lesson:apa-itu-bisindo')::uuid, '33333333-3333-4333-8333-000000000011', 'apa-itu-bisindo', 'Apa itu BISINDO?', 'Asal-usul dan bedanya dengan SIBI.', 4, 'Pemula', 'halo', 1, false),
    (md5('lesson:komunikasi-visual')::uuid, '33333333-3333-4333-8333-000000000011', 'komunikasi-visual', 'Komunikasi visual', 'Pesan yang dibawa tangan, wajah, dan tubuh.', 4, 'Pemula', 'halo', 2, false),
    (md5('lesson:etika-teman-tuli')::uuid, '33333333-3333-4333-8333-000000000011', 'etika-teman-tuli', 'Etika dengan teman Tuli', 'Menyapa, menatap, dan mengulang dengan sopan.', 5, 'Pemula', 'halo', 3, false),
    (md5('lesson:bentuk-tangan')::uuid, '33333333-3333-4333-8333-000000000012', 'bentuk-tangan', 'Membaca bentuk tangan', 'Melihat jari mana yang tegak, terbuka, atau menutup.', 4, 'Pemula', 'angka_satu', 1, false),
    (md5('lesson:arah-gerak-ekspresi')::uuid, '33333333-3333-4333-8333-000000000012', 'arah-gerak-ekspresi', 'Arah, gerak, dan ekspresi', 'Yang tidak terlihat dari foto tangan saja.', 4, 'Pemula', 'halo', 2, false),
    (md5('lesson:latihan-membaca-bentuk')::uuid, '33333333-3333-4333-8333-000000000012', 'latihan-membaca-bentuk', 'Latihan membaca bentuk', 'Bentuk yang mirip, dibedakan jari demi jari.', 4, 'Pemula', 'oke', 3, false),
    (md5('lesson:kata-ganti-orang')::uuid, '33333333-3333-4333-8333-000000000002', 'kata-ganti-orang', 'Kata ganti orang', 'Aku, kamu, dia.', 5, 'Pemula', 'halo', 3, true),
    (md5('lesson:keluarga-dan-teman')::uuid, '33333333-3333-4333-8333-000000000002', 'keluarga-dan-teman', 'Keluarga dan teman', 'Orang-orang di sekitarmu.', 5, 'Pemula', 'halo', 4, true),
    (md5('lesson:aktivitas-sehari-hari')::uuid, '33333333-3333-4333-8333-000000000002', 'aktivitas-sehari-hari', 'Aktivitas sehari-hari', 'Kegiatan dari pagi sampai malam.', 5, 'Pemula', 'halo', 5, true);

  insert into public.lesson_contents (id, lesson_id, content_type, title, payload, sort_order) values
    (md5('apa-itu-bisindo:s1')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'text', 'Bahasa dari komunitas Tuli', '{"body": "BISINDO, Bahasa Isyarat Indonesia, tumbuh alami dari percakapan sehari-hari komunitas Tuli. Tidak ada lembaga resmi yang menetapkannya.", "source": {"label": "Open Library Telkom University", "url": "https://openlibrary.telkomuniversity.ac.id/home/information/id/477.html"}}', 1),
    (md5('apa-itu-bisindo:s2')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'text', 'Berbeda dari SIBI', '{"body": "SIBI disusun untuk pendidikan dan mengikuti susunan kata bahasa Indonesia. BISINDO punya polanya sendiri.", "source": {"label": "Open Library Telkom University", "url": "https://openlibrary.telkomuniversity.ac.id/home/information/id/582.html"}}', 2),
    (md5('apa-itu-bisindo:s3')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'text', 'Beda daerah, beda isyarat', '{"body": "Isyarat di satu komunitas belum tentu sama dengan komunitas lain, mirip dialek pada bahasa lisan.", "source": {"label": "Open Library Telkom University", "url": "https://openlibrary.telkomuniversity.ac.id/home/information/id/582.html"}}', 3),
    (md5('apa-itu-bisindo:s4')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'true_false', 'Cek pemahaman', '{"statement": "BISINDO adalah bahasa Indonesia yang dieja dengan tangan.", "correctAnswer": false, "explanation": "BISINDO punya pola sendiri dan tidak selalu mengikuti susunan bahasa Indonesia."}', 4),
    (md5('komunikasi-visual:s1')::uuid, md5('lesson:komunikasi-visual')::uuid, 'text', 'Bukan hanya tangan', '{"body": "BISINDO memakai gerakan tangan, ekspresi wajah, dan bahasa tubuh untuk menyampaikan pesan.", "source": {"label": "Open Library Telkom University", "url": "https://openlibrary.telkomuniversity.ac.id/home/information/id/582.html"}}', 1),
    (md5('komunikasi-visual:s2')::uuid, md5('lesson:komunikasi-visual')::uuid, 'text', 'Dua kelompok unsur', '{"body": "Unsur manual ada pada tangan: bentuk, arah telapak, dan gerak. Unsur nonmanual ada pada kepala, pandangan, wajah, dan mulut.", "source": {"label": "PLB Universitas Lambung Mangkurat", "url": "https://plb.ulm.ac.id/id/wp-content/uploads/2022/10/1.-EVALUASI-PELATIHAN-BISINDO-DI-PROGRAM-STUDI-PENDIDIKAN-KHUSUS.pdf"}}', 2),
    (md5('komunikasi-visual:s3')::uuid, md5('lesson:komunikasi-visual')::uuid, 'text', 'Supaya terlihat jelas', '{"body": "Pilih tempat yang terang. Jangan membelakangi jendela pada siang hari, karena kamu akan terlihat seperti siluet.", "source": {"label": "Hello Sehat", "url": "https://hellosehat.com/tht/telinga/berkomunikasi-dengan-orang-tuli/"}}', 3),
    (md5('etika-teman-tuli:s1')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'text', 'Tuli, dengan T kapital', '{"body": "Banyak orang memilih sebutan Tuli. Huruf T kapital menandai identitas, seperti pada nama.", "source": {"label": "Hello Sehat", "url": "https://hellosehat.com/tht/telinga/berkomunikasi-dengan-orang-tuli/"}}', 1),
    (md5('etika-teman-tuli:s2')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'text', 'Minta perhatian dengan sopan', '{"body": "Lambaikan tangan, atau sentuh lengan atau bahunya dengan pelan.", "source": {"label": "Hello Sehat", "url": "https://hellosehat.com/tht/telinga/berkomunikasi-dengan-orang-tuli/"}}', 2),
    (md5('etika-teman-tuli:s3')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'text', 'Tatap lawan bicaramu', '{"body": "Jaga kontak mata. Kalau ada juru bahasa isyarat, tetap pandang orang yang kamu ajak bicara.", "source": {"label": "Indonesia Baik", "url": "https://indonesiabaik.id/infografis/etika-saat-berinteraksi-dengan-kaum-tuli"}}', 3),
    (md5('etika-teman-tuli:s4')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'text', 'Kalau belum dipahami', '{"body": "Sampaikan dengan kalimat yang berbeda. Mengulang dengan cara yang sama persis bisa membingungkan.", "source": {"label": "Hello Sehat", "url": "https://hellosehat.com/tht/telinga/berkomunikasi-dengan-orang-tuli/"}}', 4),
    (md5('bentuk-tangan:s1')::uuid, md5('lesson:bentuk-tangan')::uuid, 'gesture_3d', 'Satu jari tegak', '{"poseId": "angka_satu", "body": "Mulai dari jari yang tegak. Di sini hanya telunjuk."}', 1),
    (md5('bentuk-tangan:s2')::uuid, md5('lesson:bentuk-tangan')::uuid, 'gesture_3d', 'Jari terbuka', '{"poseId": "halo", "body": "Kelima jari terbuka. Lihat jarak di antara jari."}', 2),
    (md5('bentuk-tangan:s3')::uuid, md5('lesson:bentuk-tangan')::uuid, 'gesture_3d', 'Jari rapat', '{"poseId": "terima_kasih", "body": "Empat jari lurus tanpa celah. Bandingkan dengan sebelumnya."}', 3),
    (md5('bentuk-tangan:s4')::uuid, md5('lesson:bentuk-tangan')::uuid, 'gesture_3d', 'Mengepal', '{"poseId": "baik", "body": "Empat jari menutup ke telapak. Ibu jari tetap tegak."}', 4),
    (md5('arah-gerak-ekspresi:s1')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'gesture_3d', 'Arah telapak', '{"poseId": "halo", "body": "Arah telapak adalah bagian dari isyarat. Putar tangan ini dan lihat sisi lainnya."}', 1),
    (md5('arah-gerak-ekspresi:s2')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'text', 'Gerak', '{"body": "Gerak tangan juga unsur manual. Model tangan di sini diam, jadi geraknya perlu kamu lihat dari pengguna BISINDO.", "source": {"label": "PLB Universitas Lambung Mangkurat", "url": "https://plb.ulm.ac.id/id/wp-content/uploads/2022/10/1.-EVALUASI-PELATIHAN-BISINDO-DI-PROGRAM-STUDI-PENDIDIKAN-KHUSUS.pdf"}}', 2),
    (md5('arah-gerak-ekspresi:s3')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'text', 'Wajah dan mulut', '{"body": "Gerakan mulut termasuk ekspresi nonmanual dan penting dalam struktur bahasa isyarat.", "source": {"label": "PLB Universitas Lambung Mangkurat", "url": "https://plb.ulm.ac.id/id/wp-content/uploads/2022/10/1.-EVALUASI-PELATIHAN-BISINDO-DI-PROGRAM-STUDI-PENDIDIKAN-KHUSUS.pdf"}}', 3),
    (md5('arah-gerak-ekspresi:s4')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'true_false', 'Cek pemahaman', '{"statement": "Foto tangan sudah cukup untuk mempelajari sebuah isyarat.", "correctAnswer": false, "explanation": "Foto tidak menunjukkan gerak, dan sering kali tidak menunjukkan wajah."}', 4),
    (md5('latihan-membaca-bentuk:s1')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'practice', 'Siapkan tanganmu', '{"checklist": ["Tirukan setiap tangan di depan cermin", "Bandingkan jari satu per satu, mulai dari ibu jari", "Putar tanganmu untuk melihatnya dari samping"]}', 1),
    (md5('latihan-membaca-bentuk:s2')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'gesture_3d', 'Dua ujung bertemu', '{"poseId": "oke", "body": "Ujung ibu jari menyentuh telunjuk. Tiga jari lain terbuka."}', 2),
    (md5('latihan-membaca-bentuk:s3')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'gesture_3d', 'Sudut siku-siku', '{"poseId": "alfabet_L", "body": "Ibu jari ke samping, telunjuk ke atas."}', 3),
    (md5('latihan-membaca-bentuk:s4')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'gesture_3d', 'Dua jari terluar', '{"poseId": "alfabet_Y", "body": "Ibu jari dan kelingking terbuka. Tiga jari di tengah menutup."}', 4);

  insert into public.learning_cards (id, lesson_id, term, meaning, note, pose_id, sort_order)
  select v.* from (values
    (md5('apa-itu-bisindo:c1')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'BISINDO', 'Bahasa Isyarat Indonesia', 'Tumbuh alami di komunitas Tuli.', null, 1),
    (md5('apa-itu-bisindo:c2')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'SIBI', 'Sistem Isyarat Bahasa Indonesia', 'Mengikuti struktur bahasa Indonesia. Banyak dipakai di Sekolah Luar Biasa.', null, 2),
    (md5('apa-itu-bisindo:c3')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'Variasi daerah', 'Perbedaan isyarat antar komunitas', 'Mirip dialek pada bahasa lisan.', null, 3),
    (md5('komunikasi-visual:c1')::uuid, md5('lesson:komunikasi-visual')::uuid, 'Unsur manual', 'Bentuk tangan, arah telapak, gerak', 'Semuanya ada pada tangan.', null, 1),
    (md5('komunikasi-visual:c2')::uuid, md5('lesson:komunikasi-visual')::uuid, 'Unsur nonmanual', 'Kepala, pandangan, wajah, mulut', 'Ikut menyampaikan pesan bersama tangan.', null, 2),
    (md5('komunikasi-visual:c3')::uuid, md5('lesson:komunikasi-visual')::uuid, 'Siluet', 'Wajah dan tangan yang gelap karena cahaya dari belakang', 'Hindari dengan tidak membelakangi jendela.', null, 3),
    (md5('etika-teman-tuli:c1')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'Tuli', 'Sebutan yang menandai identitas', 'Ditulis dengan T kapital, seperti nama.', null, 1),
    (md5('etika-teman-tuli:c2')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'Meminta perhatian', 'Lambaian atau sentuhan pelan di bahu', 'Jangan terlalu keras.', null, 2),
    (md5('etika-teman-tuli:c3')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'Juru bahasa isyarat', 'Penerjemah percakapan', 'Tetap pandang teman Tulimu, bukan juru bahasanya.', null, 3),
    (md5('bentuk-tangan:c1')::uuid, md5('lesson:bentuk-tangan')::uuid, 'Telunjuk tegak', 'Satu jari lurus, jari lainnya menutup', '', 'angka_satu', 1),
    (md5('bentuk-tangan:c2')::uuid, md5('lesson:bentuk-tangan')::uuid, 'Jari renggang', 'Kelima jari terbuka dengan jarak', '', 'halo', 2),
    (md5('bentuk-tangan:c3')::uuid, md5('lesson:bentuk-tangan')::uuid, 'Jari rapat', 'Empat jari lurus tanpa celah', '', 'terima_kasih', 3),
    (md5('bentuk-tangan:c4')::uuid, md5('lesson:bentuk-tangan')::uuid, 'Ibu jari tegak', 'Empat jari lainnya mengepal', '', 'baik', 4),
    (md5('arah-gerak-ekspresi:c1')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'Arah telapak', 'Ke mana telapak tangan menghadap', 'Termasuk unsur manual.', null, 1),
    (md5('arah-gerak-ekspresi:c2')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'Gerak', 'Perpindahan tangan selama isyarat', 'Tidak terlihat pada foto.', null, 2),
    (md5('arah-gerak-ekspresi:c3')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'Gerakan mulut', 'Bagian dari unsur nonmanual', '', null, 3),
    (md5('latihan-membaca-bentuk:c1')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'Ujung jari bertemu', 'Ibu jari menyentuh telunjuk', '', 'oke', 1),
    (md5('latihan-membaca-bentuk:c2')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'Sudut siku-siku', 'Ibu jari ke samping, telunjuk tegak', '', 'alfabet_L', 2),
    (md5('latihan-membaca-bentuk:c3')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'Dua jari terluar', 'Ibu jari dan kelingking terbuka', '', 'alfabet_Y', 3),
    (md5('lama1:c1')::uuid, '44444444-4444-4444-8444-000000000001'::uuid, 'Halo', 'Sapaan pembuka', 'Tatap lawan bicara dulu.', 'halo', 1),
    (md5('lama2:c1')::uuid, '44444444-4444-4444-8444-000000000002'::uuid, 'Terima kasih', 'Ungkapan menghargai bantuan', '', 'terima_kasih', 1),
    (md5('lama3:c1')::uuid, '44444444-4444-4444-8444-000000000003'::uuid, 'Belajar', 'Kegiatan mempelajari sesuatu', '', 'belajar', 1),
    (md5('lama4:c1')::uuid, '44444444-4444-4444-8444-000000000004'::uuid, 'Baik', 'Tanda setuju atau kabar baik', '', 'baik', 1),
    (md5('lama5:c1')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'Angka 1', 'Telunjuk tegak, jari lainnya menutup.', '', 'angka_satu', 1),
    (md5('lama5:c2')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'Angka 2', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.', '', 'angka_dua', 2),
    (md5('lama5:c3')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'Angka 3', 'Ibu jari, telunjuk, dan jari tengah terbuka.', '', 'angka_tiga', 3),
    (md5('lama5:c4')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'Angka 4', 'Empat jari tegak, ibu jari melipat.', '', 'angka_empat', 4),
    (md5('lama5:c5')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'Angka 5', 'Kelima jari terbuka dan renggang.', '', 'angka_lima', 5)
  ) v (id, lesson_id, term, meaning, note, pose_id, sort_order)
  join public.lessons l on l.id = v.lesson_id;

  insert into public.quiz_questions (id, lesson_id, kind, prompt, target_word, explanation, pose_id, sort_order)
  select v.* from (values
    (md5('apa-itu-bisindo:q1')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'meaning_choice', 'Dari mana BISINDO berasal?', 'Tumbuh alami di komunitas Tuli', 'BISINDO berkembang lewat percakapan sehari-hari komunitas Tuli.', null, 101),
    (md5('apa-itu-bisindo:q2')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'true_false', 'Isyarat BISINDO sama persis di seluruh Indonesia.', 'Salah', 'Isyarat bisa berbeda antar daerah, mirip dialek.', null, 102),
    (md5('apa-itu-bisindo:q3')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'fill_blank', 'Sistem isyarat yang mengikuti susunan kata bahasa Indonesia dan banyak dipakai di SLB disingkat …', 'SIBI', 'SIBI, Sistem Isyarat Bahasa Indonesia.', null, 103),
    (md5('apa-itu-bisindo:q4')::uuid, md5('lesson:apa-itu-bisindo')::uuid, 'matching', 'Pasangkan penjelasan dengan istilahnya', 'Pasangkan penjelasan dengan istilahnya', 'BISINDO tumbuh alami, SIBI mengikuti bahasa Indonesia, dan isyarat bisa berbeda antar daerah.', null, 104),
    (md5('komunikasi-visual:q1')::uuid, md5('lesson:komunikasi-visual')::uuid, 'meaning_choice', 'Mana yang termasuk unsur nonmanual?', 'Ekspresi wajah', 'Unsur nonmanual ada di luar tangan: kepala, pandangan, wajah, dan mulut.', null, 101),
    (md5('komunikasi-visual:q2')::uuid, md5('lesson:komunikasi-visual')::uuid, 'true_false', 'Berdiri membelakangi jendela yang terang membuat wajahmu lebih mudah dilihat.', 'Salah', 'Cahaya dari belakang membuatmu terlihat seperti siluet.', null, 102),
    (md5('komunikasi-visual:q3')::uuid, md5('lesson:komunikasi-visual')::uuid, 'fill_blank', 'Pandangan mata termasuk unsur manual atau nonmanual?', 'nonmanual', 'Pandangan ada di luar tangan, jadi nonmanual.', null, 103),
    (md5('etika-teman-tuli:q1')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'meaning_choice', 'Bagaimana cara sopan meminta perhatian teman Tuli?', 'Melambaikan tangan atau menyentuh bahunya pelan', 'Lambaian atau sentuhan pelan terlihat atau terasa, dan tidak mengagetkan.', null, 101),
    (md5('etika-teman-tuli:q2')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'true_false', 'Saat ada juru bahasa isyarat, pandang juru bahasanya selama kamu bicara.', 'Salah', 'Pandang orang yang kamu ajak bicara.', null, 102),
    (md5('etika-teman-tuli:q3')::uuid, md5('lesson:etika-teman-tuli')::uuid, 'ordering', 'Urutkan cara membuka percakapan', 'Urutkan cara membuka percakapan', 'Dapatkan perhatian dulu, pastikan ia melihatmu, sebut topiknya, baru bercerita.', null, 103),
    (md5('bentuk-tangan:q1')::uuid, md5('lesson:bentuk-tangan')::uuid, 'meaning_choice', 'Bagaimana posisi jari pada tangan ini?', 'Rapat dan lurus', 'Empat jari lurus tanpa celah.', 'terima_kasih', 101),
    (md5('bentuk-tangan:q2')::uuid, md5('lesson:bentuk-tangan')::uuid, 'meaning_choice', 'Jari mana yang tegak?', 'Ibu jari', 'Ibu jari tegak, jari lainnya mengepal.', 'baik', 102),
    (md5('bentuk-tangan:q3')::uuid, md5('lesson:bentuk-tangan')::uuid, 'matching', 'Pasangkan tangan dengan posisi jarinya', 'Pasangkan tangan dengan posisi jarinya', 'Hitung dulu jari yang tegak, lalu lihat jaraknya.', null, 103),
    (md5('arah-gerak-ekspresi:q1')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'meaning_choice', 'Unsur apa yang tidak terlihat pada foto tangan?', 'Gerak', 'Foto hanya menunjukkan satu saat.', null, 101),
    (md5('arah-gerak-ekspresi:q2')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'fill_blank', 'Lengkapi unsur manual: bentuk tangan, arah telapak, dan …', 'gerak', 'Unsur manual: bentuk tangan, arah telapak, dan gerak.', null, 102),
    (md5('arah-gerak-ekspresi:q3')::uuid, md5('lesson:arah-gerak-ekspresi')::uuid, 'true_false', 'Gerakan mulut tidak punya peran dalam bahasa isyarat.', 'Salah', 'Gerakan mulut termasuk ekspresi nonmanual yang penting.', null, 103),
    (md5('latihan-membaca-bentuk:q1')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'meaning_choice', 'Jari mana yang terbuka?', 'Ibu jari dan kelingking', 'Tiga jari di tengah menutup.', 'alfabet_Y', 101),
    (md5('latihan-membaca-bentuk:q2')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'meaning_choice', 'Apa yang khas dari tangan ini?', 'Ujung ibu jari dan telunjuk bertemu', 'Ibu jari dan telunjuk membentuk lingkaran.', 'oke', 102),
    (md5('latihan-membaca-bentuk:q3')::uuid, md5('lesson:latihan-membaca-bentuk')::uuid, 'matching', 'Pasangkan tangan dengan posisi jarinya', 'Pasangkan tangan dengan posisi jarinya', 'Perhatikan apakah ibu jari ikut terbuka.', null, 103),
    (md5('lama1:q1')::uuid, '44444444-4444-4444-8444-000000000001'::uuid, 'meaning_choice', 'Kata apa yang memakai ilustrasi ini?', 'Halo', 'Pada kursus ini, bentuk ini dipakai untuk “Halo”.', 'halo', 101),
    (md5('lama2:q1')::uuid, '44444444-4444-4444-8444-000000000002'::uuid, 'meaning_choice', 'Kata apa yang memakai ilustrasi ini?', 'Terima kasih', 'Pada kursus ini, bentuk ini dipakai untuk “Terima kasih”.', 'terima_kasih', 101),
    (md5('lama3:q1')::uuid, '44444444-4444-4444-8444-000000000003'::uuid, 'meaning_choice', 'Kata apa yang memakai ilustrasi ini?', 'Belajar', 'Pada kursus ini, bentuk ini dipakai untuk “Belajar”.', 'belajar', 101),
    (md5('lama4:q1')::uuid, '44444444-4444-4444-8444-000000000004'::uuid, 'meaning_choice', 'Kata apa yang memakai ilustrasi ini?', 'Baik', 'Pada kursus ini, bentuk ini dipakai untuk “Baik”.', 'baik', 101),
    (md5('lama5:q1')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'fill_blank', 'Angka berapa pada ilustrasi ini?', '2', 'Telunjuk dan jari tengah tegak: angka 2.', 'angka_dua', 101),
    (md5('lama5:q2')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'matching', 'Pasangkan tangan dengan angkanya', 'Pasangkan tangan dengan angkanya', 'Hitung jari yang terbuka.', null, 102),
    (md5('lama5:q3')::uuid, '44444444-4444-4444-8444-000000000005'::uuid, 'ordering', 'Urutkan dari angka 1 sampai angka 4', 'Urutkan dari angka 1 sampai angka 4', 'Satu, dua, tiga, empat.', null, 103)
  ) v (id, lesson_id, kind, prompt, target_word, explanation, pose_id, sort_order)
  join public.lessons l on l.id = v.lesson_id;

  insert into public.quiz_options (id, question_id, label, sublabel, pose_id, is_correct, sort_order)
  select v.* from (values
    (md5('apa-itu-bisindo:q1:o1')::uuid, md5('apa-itu-bisindo:q1')::uuid, 'Tumbuh alami di komunitas Tuli', '', null, true, 1),
    (md5('apa-itu-bisindo:q1:o2')::uuid, md5('apa-itu-bisindo:q1')::uuid, 'Disusun khusus untuk sekolah', '', null, false, 2),
    (md5('apa-itu-bisindo:q1:o3')::uuid, md5('apa-itu-bisindo:q1')::uuid, 'Diterjemahkan dari bahasa Inggris', '', null, false, 3),
    (md5('apa-itu-bisindo:q1:o4')::uuid, md5('apa-itu-bisindo:q1')::uuid, 'Dibuat oleh stasiun televisi', '', null, false, 4),
    (md5('apa-itu-bisindo:q2:o1')::uuid, md5('apa-itu-bisindo:q2')::uuid, 'Benar', '', null, false, 1),
    (md5('apa-itu-bisindo:q2:o2')::uuid, md5('apa-itu-bisindo:q2')::uuid, 'Salah', '', null, true, 2),
    (md5('apa-itu-bisindo:q3:o1')::uuid, md5('apa-itu-bisindo:q3')::uuid, 'SIBI', '', null, true, 1),
    (md5('apa-itu-bisindo:q4:o1')::uuid, md5('apa-itu-bisindo:q4')::uuid, 'BISINDO', 'Tumbuh alami di komunitas Tuli', null, false, 1),
    (md5('apa-itu-bisindo:q4:o2')::uuid, md5('apa-itu-bisindo:q4')::uuid, 'SIBI', 'Mengikuti susunan kata bahasa Indonesia', null, false, 2),
    (md5('apa-itu-bisindo:q4:o3')::uuid, md5('apa-itu-bisindo:q4')::uuid, 'Variasi daerah', 'Isyarat yang berbeda antar komunitas', null, false, 3),
    (md5('komunikasi-visual:q1:o1')::uuid, md5('komunikasi-visual:q1')::uuid, 'Ekspresi wajah', '', null, true, 1),
    (md5('komunikasi-visual:q1:o2')::uuid, md5('komunikasi-visual:q1')::uuid, 'Bentuk tangan', '', null, false, 2),
    (md5('komunikasi-visual:q1:o3')::uuid, md5('komunikasi-visual:q1')::uuid, 'Arah telapak', '', null, false, 3),
    (md5('komunikasi-visual:q1:o4')::uuid, md5('komunikasi-visual:q1')::uuid, 'Gerak tangan', '', null, false, 4),
    (md5('komunikasi-visual:q2:o1')::uuid, md5('komunikasi-visual:q2')::uuid, 'Benar', '', null, false, 1),
    (md5('komunikasi-visual:q2:o2')::uuid, md5('komunikasi-visual:q2')::uuid, 'Salah', '', null, true, 2),
    (md5('komunikasi-visual:q3:o1')::uuid, md5('komunikasi-visual:q3')::uuid, 'nonmanual', '', null, true, 1),
    (md5('komunikasi-visual:q3:o2')::uuid, md5('komunikasi-visual:q3')::uuid, 'non-manual', '', null, true, 2),
    (md5('komunikasi-visual:q3:o3')::uuid, md5('komunikasi-visual:q3')::uuid, 'non manual', '', null, true, 3),
    (md5('komunikasi-visual:q3:o4')::uuid, md5('komunikasi-visual:q3')::uuid, 'unsur nonmanual', '', null, true, 4),
    (md5('etika-teman-tuli:q1:o1')::uuid, md5('etika-teman-tuli:q1')::uuid, 'Melambaikan tangan atau menyentuh bahunya pelan', '', null, true, 1),
    (md5('etika-teman-tuli:q1:o2')::uuid, md5('etika-teman-tuli:q1')::uuid, 'Berteriak dari belakang', '', null, false, 2),
    (md5('etika-teman-tuli:q1:o3')::uuid, md5('etika-teman-tuli:q1')::uuid, 'Menarik bajunya', '', null, false, 3),
    (md5('etika-teman-tuli:q1:o4')::uuid, md5('etika-teman-tuli:q1')::uuid, 'Bertepuk tangan di dekat telinganya', '', null, false, 4),
    (md5('etika-teman-tuli:q2:o1')::uuid, md5('etika-teman-tuli:q2')::uuid, 'Benar', '', null, false, 1),
    (md5('etika-teman-tuli:q2:o2')::uuid, md5('etika-teman-tuli:q2')::uuid, 'Salah', '', null, true, 2),
    (md5('etika-teman-tuli:q3:o1')::uuid, md5('etika-teman-tuli:q3')::uuid, 'Lambaikan tangan', '', null, false, 1),
    (md5('etika-teman-tuli:q3:o2')::uuid, md5('etika-teman-tuli:q3')::uuid, 'Tunggu sampai ia melihatmu', '', null, false, 2),
    (md5('etika-teman-tuli:q3:o3')::uuid, md5('etika-teman-tuli:q3')::uuid, 'Beri tahu topiknya', '', null, false, 3),
    (md5('etika-teman-tuli:q3:o4')::uuid, md5('etika-teman-tuli:q3')::uuid, 'Mulai bercerita', '', null, false, 4),
    (md5('bentuk-tangan:q1:o1')::uuid, md5('bentuk-tangan:q1')::uuid, 'Rapat dan lurus', '', null, true, 1),
    (md5('bentuk-tangan:q1:o2')::uuid, md5('bentuk-tangan:q1')::uuid, 'Renggang', '', null, false, 2),
    (md5('bentuk-tangan:q1:o3')::uuid, md5('bentuk-tangan:q1')::uuid, 'Mengepal', '', null, false, 3),
    (md5('bentuk-tangan:q1:o4')::uuid, md5('bentuk-tangan:q1')::uuid, 'Menguncup', '', null, false, 4),
    (md5('bentuk-tangan:q2:o1')::uuid, md5('bentuk-tangan:q2')::uuid, 'Ibu jari', '', null, true, 1),
    (md5('bentuk-tangan:q2:o2')::uuid, md5('bentuk-tangan:q2')::uuid, 'Telunjuk', '', null, false, 2),
    (md5('bentuk-tangan:q2:o3')::uuid, md5('bentuk-tangan:q2')::uuid, 'Kelingking', '', null, false, 3),
    (md5('bentuk-tangan:q2:o4')::uuid, md5('bentuk-tangan:q2')::uuid, 'Jari tengah', '', null, false, 4),
    (md5('bentuk-tangan:q3:o1')::uuid, md5('bentuk-tangan:q3')::uuid, 'Satu jari tegak', 'Telunjuk tegak, jari lainnya menutup.', 'angka_satu', false, 1),
    (md5('bentuk-tangan:q3:o2')::uuid, md5('bentuk-tangan:q3')::uuid, 'Semua jari renggang', 'Kelima jari terbuka dan renggang.', 'halo', false, 2),
    (md5('bentuk-tangan:q3:o3')::uuid, md5('bentuk-tangan:q3')::uuid, 'Jari menguncup', 'Kelima jari menguncup.', 'belajar', false, 3),
    (md5('arah-gerak-ekspresi:q1:o1')::uuid, md5('arah-gerak-ekspresi:q1')::uuid, 'Gerak', '', null, true, 1),
    (md5('arah-gerak-ekspresi:q1:o2')::uuid, md5('arah-gerak-ekspresi:q1')::uuid, 'Bentuk tangan', '', null, false, 2),
    (md5('arah-gerak-ekspresi:q1:o3')::uuid, md5('arah-gerak-ekspresi:q1')::uuid, 'Jari yang tegak', '', null, false, 3),
    (md5('arah-gerak-ekspresi:q1:o4')::uuid, md5('arah-gerak-ekspresi:q1')::uuid, 'Posisi ibu jari', '', null, false, 4),
    (md5('arah-gerak-ekspresi:q2:o1')::uuid, md5('arah-gerak-ekspresi:q2')::uuid, 'gerak', '', null, true, 1),
    (md5('arah-gerak-ekspresi:q2:o2')::uuid, md5('arah-gerak-ekspresi:q2')::uuid, 'gerakan', '', null, true, 2),
    (md5('arah-gerak-ekspresi:q2:o3')::uuid, md5('arah-gerak-ekspresi:q2')::uuid, 'gerak tangan', '', null, true, 3),
    (md5('arah-gerak-ekspresi:q2:o4')::uuid, md5('arah-gerak-ekspresi:q2')::uuid, 'gerakan tangan', '', null, true, 4),
    (md5('arah-gerak-ekspresi:q3:o1')::uuid, md5('arah-gerak-ekspresi:q3')::uuid, 'Benar', '', null, false, 1),
    (md5('arah-gerak-ekspresi:q3:o2')::uuid, md5('arah-gerak-ekspresi:q3')::uuid, 'Salah', '', null, true, 2),
    (md5('latihan-membaca-bentuk:q1:o1')::uuid, md5('latihan-membaca-bentuk:q1')::uuid, 'Ibu jari dan kelingking', '', null, true, 1),
    (md5('latihan-membaca-bentuk:q1:o2')::uuid, md5('latihan-membaca-bentuk:q1')::uuid, 'Ibu jari dan telunjuk', '', null, false, 2),
    (md5('latihan-membaca-bentuk:q1:o3')::uuid, md5('latihan-membaca-bentuk:q1')::uuid, 'Telunjuk dan jari tengah', '', null, false, 3),
    (md5('latihan-membaca-bentuk:q1:o4')::uuid, md5('latihan-membaca-bentuk:q1')::uuid, 'Semua jari', '', null, false, 4),
    (md5('latihan-membaca-bentuk:q2:o1')::uuid, md5('latihan-membaca-bentuk:q2')::uuid, 'Ujung ibu jari dan telunjuk bertemu', '', null, true, 1),
    (md5('latihan-membaca-bentuk:q2:o2')::uuid, md5('latihan-membaca-bentuk:q2')::uuid, 'Semua jari mengepal', '', null, false, 2),
    (md5('latihan-membaca-bentuk:q2:o3')::uuid, md5('latihan-membaca-bentuk:q2')::uuid, 'Hanya telunjuk yang tegak', '', null, false, 3),
    (md5('latihan-membaca-bentuk:q2:o4')::uuid, md5('latihan-membaca-bentuk:q2')::uuid, 'Semua jari rapat', '', null, false, 4),
    (md5('latihan-membaca-bentuk:q3:o1')::uuid, md5('latihan-membaca-bentuk:q3')::uuid, 'Sudut siku-siku', 'Ibu jari dan telunjuk membentuk sudut siku-siku.', 'alfabet_L', false, 1),
    (md5('latihan-membaca-bentuk:q3:o2')::uuid, md5('latihan-membaca-bentuk:q3')::uuid, 'Dua jari tegak', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.', 'angka_dua', false, 2),
    (md5('latihan-membaca-bentuk:q3:o3')::uuid, md5('latihan-membaca-bentuk:q3')::uuid, 'Dua jari terluar', 'Ibu jari dan kelingking terbuka, tiga jari lainnya menutup.', 'alfabet_Y', false, 3),
    (md5('lama1:q1:o1')::uuid, md5('lama1:q1')::uuid, 'Halo', '', null, true, 1),
    (md5('lama1:q1:o2')::uuid, md5('lama1:q1')::uuid, 'Terima kasih', '', null, false, 2),
    (md5('lama1:q1:o3')::uuid, md5('lama1:q1')::uuid, 'Belajar', '', null, false, 3),
    (md5('lama1:q1:o4')::uuid, md5('lama1:q1')::uuid, 'Baik', '', null, false, 4),
    (md5('lama2:q1:o1')::uuid, md5('lama2:q1')::uuid, 'Terima kasih', '', null, true, 1),
    (md5('lama2:q1:o2')::uuid, md5('lama2:q1')::uuid, 'Halo', '', null, false, 2),
    (md5('lama2:q1:o3')::uuid, md5('lama2:q1')::uuid, 'Belajar', '', null, false, 3),
    (md5('lama2:q1:o4')::uuid, md5('lama2:q1')::uuid, 'Baik', '', null, false, 4),
    (md5('lama3:q1:o1')::uuid, md5('lama3:q1')::uuid, 'Belajar', '', null, true, 1),
    (md5('lama3:q1:o2')::uuid, md5('lama3:q1')::uuid, 'Halo', '', null, false, 2),
    (md5('lama3:q1:o3')::uuid, md5('lama3:q1')::uuid, 'Terima kasih', '', null, false, 3),
    (md5('lama3:q1:o4')::uuid, md5('lama3:q1')::uuid, 'Baik', '', null, false, 4),
    (md5('lama4:q1:o1')::uuid, md5('lama4:q1')::uuid, 'Baik', '', null, true, 1),
    (md5('lama4:q1:o2')::uuid, md5('lama4:q1')::uuid, 'Halo', '', null, false, 2),
    (md5('lama4:q1:o3')::uuid, md5('lama4:q1')::uuid, 'Terima kasih', '', null, false, 3),
    (md5('lama4:q1:o4')::uuid, md5('lama4:q1')::uuid, 'Belajar', '', null, false, 4),
    (md5('lama5:q1:o1')::uuid, md5('lama5:q1')::uuid, '2', '', null, true, 1),
    (md5('lama5:q1:o2')::uuid, md5('lama5:q1')::uuid, 'dua', '', null, true, 2),
    (md5('lama5:q1:o3')::uuid, md5('lama5:q1')::uuid, 'angka 2', '', null, true, 3),
    (md5('lama5:q1:o4')::uuid, md5('lama5:q1')::uuid, 'angka dua', '', null, true, 4),
    (md5('lama5:q2:o1')::uuid, md5('lama5:q2')::uuid, 'Angka 3', 'Ibu jari, telunjuk, dan jari tengah terbuka.', 'angka_tiga', false, 1),
    (md5('lama5:q2:o2')::uuid, md5('lama5:q2')::uuid, 'Angka 4', 'Empat jari tegak, ibu jari melipat.', 'angka_empat', false, 2),
    (md5('lama5:q2:o3')::uuid, md5('lama5:q2')::uuid, 'Angka 5', 'Kelima jari terbuka dan renggang.', 'angka_lima', false, 3),
    (md5('lama5:q3:o1')::uuid, md5('lama5:q3')::uuid, 'Angka 1', 'Telunjuk tegak, jari lainnya menutup.', 'angka_satu', false, 1),
    (md5('lama5:q3:o2')::uuid, md5('lama5:q3')::uuid, 'Angka 2', 'Telunjuk dan jari tengah tegak, jari lainnya menutup.', 'angka_dua', false, 2),
    (md5('lama5:q3:o3')::uuid, md5('lama5:q3')::uuid, 'Angka 3', 'Ibu jari, telunjuk, dan jari tengah terbuka.', 'angka_tiga', false, 3),
    (md5('lama5:q3:o4')::uuid, md5('lama5:q3')::uuid, 'Angka 4', 'Empat jari tegak, ibu jari melipat.', 'angka_empat', false, 4)
  ) v (id, question_id, label, sublabel, pose_id, is_correct, sort_order)
  join public.quiz_questions q on q.id = v.question_id;

  update public.achievements set description = 'Lulus ujian praktik sebuah kursus.' where code = 'course-finisher';
  insert into public.achievements (code, title, description, accent, xp_bonus, rule_type, rule_threshold) values
    ('perfect-quiz', 'Nilai Sempurna', 'Menjawab semua soal sebuah kuis dengan benar.', 'lime', 20, 'perfect_quizzes', 1),
    ('lessons-10', 'Pencari Ilmu', 'Menyelesaikan 10 pelajaran.', 'lavender', 50, 'lessons_completed', 10),
    ('first-challenge', 'Penantang', 'Lulus tantangan harian pertamamu.', 'tangerine', 20, 'daily_challenges', 1)
  on conflict (code) do nothing;

  -- The camera is not connected, so integration_status keeps its default, 'pending'.
  insert into public.practical_assessments (course_id, title, instructions, tasks)
  select c.id, 'Ujian praktik: ' || c.title,
    '["Duduk di tempat terang dengan latar polos.", "Pastikan wajah dan kedua tangan terlihat.", "Peragakan setiap isyarat yang diminta, satu per satu."]',
    v.tasks::jsonb
  from (values
    ('22222222-2222-4222-8222-000000000001'::uuid, '[{"label": "HALO", "title": "Halo"}, {"label": "TERIMA_KASIH", "title": "Terima kasih"}, {"label": "BELAJAR", "title": "Belajar"}, {"label": "BAIK", "title": "Baik"}]'),
    ('22222222-2222-4222-8222-000000000002'::uuid, '[{"label": "ANGKA_1", "title": "Angka 1"}, {"label": "ANGKA_2", "title": "Angka 2"}, {"label": "ANGKA_3", "title": "Angka 3"}, {"label": "ANGKA_4", "title": "Angka 4"}, {"label": "ANGKA_5", "title": "Angka 5"}]')
  ) v (course_id, tasks)
  join public.courses c on c.id = v.course_id
  on conflict (course_id) do nothing;
end
$migration$;
