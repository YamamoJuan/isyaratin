-- ============================================================================
-- Migration 004: Illustrative BISINDO LMS Seed Data
-- Purpose: Populates 5 initial learning paths, structured courses, modules,
--          lessons with multi-type content blocks, quiz questions, and
--          achievements. All gesture content is explicitly flagged as
--          is_illustrative_placeholder = true until verified materials arrive.
-- ============================================================================

-- 1. Learning Paths
insert into public.learning_paths (id, slug, title, subtitle, description, accent, sort_order, is_published)
values
  ('11111111-1111-4111-8111-000000000001', 'pengenalan-bisindo', 'Pengenalan BISINDO', 'Fondasi & Etika Komunikasi', 'Pahami akar budaya Tuli Indonesia, peran ekspresi wajah, dan isyarat sapaan pertama yang hangat.', 'cobalt', 1, true),
  ('11111111-1111-4111-8111-000000000002', 'alfabet-dan-angka', 'Alfabet dan Angka', 'Ejaan Jari & Hitungan Dasar', 'Kenali konfigurasi jari untuk alfabet dan angka sebagai fondasi mengeja nama serta informasi penting.', 'tangerine', 2, true),
  ('11111111-1111-4111-8111-000000000003', 'kosakata-sehari-hari', 'Kosakata Sehari-hari', 'Interaksi Kampus & Publik', 'Pelajari kata-kata praktis seperti terima kasih, tolong, belajar, dan teman untuk percakapan ringan.', 'lime', 3, true),
  ('11111111-1111-4111-8111-000000000004', 'ekspresi-dan-percakapan', 'Ekspresi dan Percakapan', 'Ritme & Bahasa Tubuh', 'Gabungkan gerakan tangan dengan mimik wajah agar makna tersampaikan utuh dan terasa natural.', 'lavender', 4, true),
  ('11111111-1111-4111-8111-000000000005', 'praktik-komunikasi', 'Praktik Komunikasi', 'Simulasi Skenario Nyata', 'Latih rangkaian percakapan terstruktur untuk perkenalan, meminta bantuan, dan ruang kolaborasi inklusif.', 'cobalt', 5, true)
on conflict (slug) do nothing;

-- 2. Courses
insert into public.courses (id, learning_path_id, slug, title, description, difficulty, estimated_minutes, accent, objectives, sort_order, is_published, is_illustrative_placeholder)
values
  (
    '22222222-2222-4222-8222-000000000001',
    '11111111-1111-4111-8111-000000000001',
    'dasar-dasar-bisindo',
    'Dasar-Dasar BISINDO',
    'Kursus pembuka untuk pemula tanpa pengalaman bahasa isyarat sebelumnya. Memadukan etika komunikasi Tuli, sapaan dasar, dan pengamatan 3D.',
    'Pemula',
    25,
    'cobalt',
    '["Memahami perbedaan mendasar antara BISINDO dan SIBI", "Menguasai etika kontak mata dan ruang isyarat", "Mempraktikkan sapaan dan respons dasar dengan percaya diri"]'::jsonb,
    1,
    true,
    true
  ),
  (
    '22222222-2222-4222-8222-000000000002',
    '11111111-1111-4111-8111-000000000002',
    'ejaan-jari-dan-hitungan',
    'Ejaan Jari & Hitungan 1–5',
    'Latih kejelasan posisi jari melalui visualisasi 3D interaktif agar perbedaan setiap angka dan huruf terbaca jelas.',
    'Pemula',
    30,
    'tangerine',
    '["Membedakan jari aktif dan jari tertutup dengan bersih", "Mengenal ilustrasi bentuk angka 1 hingga 5", "Memahami peran dua tangan pada alfabet BISINDO autentik"]'::jsonb,
    1,
    true,
    true
  ),
  (
    '22222222-2222-4222-8222-000000000003',
    '11111111-1111-4111-8111-000000000003',
    'kosakata-interaksi-harian',
    'Kosakata Interaksi Harian',
    'Kumpulan kosakata inti yang paling sering digunakan di lingkungan kampus, tempat kerja, dan ruang publik.',
    'Dasar',
    35,
    'lime',
    '["Mengungkapkan rasa terima kasih dan permohonan bantuan", "Memperkenalkan diri sebagai pemelajar BISINDO", "Menggabungkan gestur dengan tempo gerakan yang tenang"]'::jsonb,
    1,
    true,
    true
  ),
  (
    '22222222-2222-4222-8222-000000000004',
    '11111111-1111-4111-8111-000000000004',
    'ekspresi-dan-umpan-balik',
    'Ekspresi & Umpan Balik Visual',
    'Pelajari bagaimana mimik wajah, anggukan, dan gestur singkat membuat percakapan visual terasa hidup.',
    'Dasar',
    20,
    'lavender',
    '["Memberikan respons persetujuan secara visual", "Menyelaraskan mimik wajah dengan makna kalimat", "Meminta pengulangan dengan sopan saat belum paham"]'::jsonb,
    1,
    true,
    true
  )
on conflict (slug) do nothing;

-- 3. Modules
insert into public.modules (id, course_id, title, description, sort_order, unlock_after_module_id, is_published)
values
  ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', 'Modul 1: Membuka Percakapan', 'Etika komunikasi inklusif, sapaan pertama, dan apresiasi dasar.', 1, null, true),
  ('33333333-3333-4333-8333-000000000002', '22222222-2222-4222-8222-000000000001', 'Modul 2: Respons & Perkenalan', 'Menunjukkan persetujuan, kata belajar, dan membangun percakapan dua arah.', 2, '33333333-3333-4333-8333-000000000001', true),
  ('33333333-3333-4333-8333-000000000003', '22222222-2222-4222-8222-000000000002', 'Modul 1: Angka Dasar 1–5', 'Fokus pemisahan jari aktif untuk angka dasar.', 1, null, true),
  ('33333333-3333-4333-8333-000000000004', '22222222-2222-4222-8222-000000000003', 'Modul 1: Kata Sapaan & Bantuan', 'Kosakata penting untuk interaksi ramah di ruang publik.', 1, null, true),
  ('33333333-3333-4333-8333-000000000005', '22222222-2222-4222-8222-000000000004', 'Modul 1: Bahasa Tubuh & Persetujuan', 'Memadukan gestur positif dengan ekspresi wajah.', 1, null, true)
on conflict (id) do nothing;

-- 4. Lessons (matching existing slugs for seamless continuity)
insert into public.lessons (id, module_id, slug, title, subtitle, duration_minutes, xp_reward, difficulty, pose_id, summary, context_note, cultural_tip, sort_order, is_published, is_illustrative_placeholder)
values
  (
    '44444444-4444-4444-8444-000000000001',
    '33333333-3333-4333-8333-000000000001',
    'sapaan-halo',
    'Sapaan Pertama: Halo',
    'Membuka percakapan dengan kontak mata dan gestur ramah.',
    4, 40, 'Pemula', 'halo',
    'Dalam BISINDO, sapaan tidak hanya bertumpu pada posisi tangan. Kontak mata yang hangat dan ekspresi wajah yang terbuka adalah bagian utama dari tata bahasa isyarat.',
    'Gunakan saat menyapa teman Tuli atau membuka percakapan baru di ruang kelas maupun pertemuan santai.',
    'BISINDO berkembang secara alami di komunitas Tuli Indonesia dan memiliki variasi daerah. Berbeda dengan SIBI yang bersifat baku formal, BISINDO lebih ekspresif dan banyak menggunakan dua tangan.',
    1, true, true
  ),
  (
    '44444444-4444-4444-8444-000000000002',
    '33333333-3333-4333-8333-000000000001',
    'terima-kasih',
    'Mengungkapkan Terima Kasih',
    'Gestur apresiasi yang sederhana namun bermakna dalam.',
    5, 50, 'Pemula', 'terima_kasih',
    'Isyarat apresiasi membantu membangun keakraban sejak pertemuan pertama. Perhatikan kelurusan jari serta arah gerakan yang tenang.',
    'Cocok digunakan setelah menerima bantuan, menyelesaikan percakapan, atau merespons kebaikan orang lain.',
    'Intensitas ekspresi wajah dapat memperkuat makna — anggukan halus menambah nuansa rasa terima kasih yang mendalam.',
    2, true, true
  ),
  (
    '44444444-4444-4444-8444-000000000003',
    '33333333-3333-4333-8333-000000000002',
    'kosakata-belajar',
    'Kosakata Inti: Belajar',
    'Memahami dinamika perubahan bentuk tangan dari menguncup ke terbuka.',
    5, 55, 'Dasar', 'belajar',
    'Banyak kosakata isyarat memadukan bentuk awal dan arah gerak. Latihan ini memperkenalkan kesadaran transisi jari di ruang isyarat.',
    'Berguna saat memperkenalkan diri sebagai pemelajar BISINDO: "Saya sedang belajar BISINDO."',
    'Mengatakan "Saya masih belajar BISINDO" biasanya disambut hangat oleh komunitas Tuli dan membantu lawan bicara menyesuaikan tempo isyaratnya.',
    1, true, true
  ),
  (
    '44444444-4444-4444-8444-000000000004',
    '33333333-3333-4333-8333-000000000002',
    'ekspresi-baik',
    'Ekspresi Persetujuan: Baik & Paham',
    'Merespons percakapan secara aktif agar interaksi terasa hidup.',
    4, 45, 'Pemula', 'baik',
    'Dalam percakapan visual, umpan balik singkat sangat penting agar pembicara tahu bahwa pesannya tersampaikan dengan jelas.',
    'Digunakan saat menanggapi pertanyaan "Apa kabar?" atau mengonfirmasi pemahaman instruksi.',
    'Jika kamu belum memahami isyarat seseorang, tunjukkan ekspresi bingung secara jujur — mimik wajah adalah sinyal alami untuk meminta pengulangan.',
    2, true, true
  ),
  (
    '44444444-4444-4444-8444-000000000005',
    '33333333-3333-4333-8333-000000000003',
    'angka-dasar',
    'Mengenal Angka 1 sampai 5',
    'Membedakan konfigurasi jari yang jelas dan mudah dibaca.',
    6, 60, 'Pemula', 'angka_tiga',
    'Angka dasar melatih kelenturan jari secara individual. Fokus pada pemisahan jari yang aktif dan jari yang menutup ke telapak.',
    'Sering dipakai saat menyebutkan jumlah, jadwal pertemuan, atau memperkenalkan usia.',
    'Di beberapa daerah Indonesia, cara menunjukkan angka tertentu memiliki variasi lokal. Selalu terbuka untuk bertanya dan menyesuaikan dengan lawan bicara.',
    1, true, true
  )
on conflict (slug) do nothing;

-- 5. Multi-Type Lesson Content Blocks (demonstrating extensible LMS renderer)
insert into public.lesson_contents (id, lesson_id, content_type, title, payload, sort_order)
values
  (
    '55555555-5555-4555-8555-000000000001',
    '44444444-4444-4444-8444-000000000001',
    'text',
    'Mengapa Kontak Mata Penting?',
    '{"body": "Sebelum menggerakkan tangan, pastikan lawan bicara melihat ke arahmu. Dalam komunikasi Tuli, memutus kontak mata secara tiba-tiba terasa seperti memutus kalimat di tengah jalan."}'::jsonb,
    1
  ),
  (
    '55555555-5555-4555-8555-000000000002',
    '44444444-4444-4444-8444-000000000001',
    'true_false',
    'Cek Pemahaman Cepat',
    '{"statement": "Dalam BISINDO, ekspresi wajah hanyalah hiasan tambahan dan tidak memengaruhi makna kalimat.", "correctAnswer": false, "explanation": "Tidak tepat. Ekspresi wajah adalah bagian penting dari tata bahasa BISINDO untuk membedakan kalimat tanya, pernyataan, dan nuansa emosi."}'::jsonb,
    2
  ),
  (
    '55555555-5555-4555-8555-000000000003',
    '44444444-4444-4444-8444-000000000001',
    'practice',
    'Latihan Mandiri 30 Detik',
    '{"checklist": ["Angkat tangan setinggi bahu dengan telapak rileks", "Pertahankan kontak mata dengan cermin atau rekan belajar", "Ucapkan sapaan disertai senyum ringan"]}'::jsonb,
    3
  ),
  (
    '55555555-5555-4555-8555-000000000004',
    '44444444-4444-4444-8444-000000000002',
    'matching',
    'Cocokkan Konteks & Gestur',
    '{"pairs": [{"left": "Menyapa teman baru", "right": "Telapak terbuka rileks (Halo)"}, {"left": "Mengapresiasi bantuan", "right": "Empat jari rapat mengarah depan (Terima Kasih)"}, {"left": "Merespons kabar baik", "right": "Ibu jari tegak + anggukan (Baik)"}]}'::jsonb,
    1
  )
on conflict (id) do nothing;

-- 6. Quiz Questions & Options
insert into public.quiz_questions (id, lesson_id, prompt, context, target_word, explanation, xp_reward, sort_order, is_published)
values
  ('66666666-6666-4666-8666-000000000001', '44444444-4444-4444-8444-000000000001', 'Gerakan mana yang sesuai dengan kosakata berikut?', 'Sapaan pembuka saat bertemu teman baru', 'Halo / Sapa', 'Sapaan "Halo" menggunakan telapak terbuka yang rileks disertai kontak mata langsung dan ekspresi wajah yang ramah.', 25, 1, true),
  ('66666666-6666-4666-8666-000000000002', '44444444-4444-4444-8444-000000000005', 'Konfigurasi jari manakah yang menggambarkan angka 3?', 'Latihan membedakan jari aktif pada hitungan dasar', 'Angka 3', 'Pada pose ilustratif Angka 3, ibu jari, telunjuk, dan jari tengah terbuka seimbang sementara jari manis dan kelingking menutup rapi.', 25, 2, true),
  ('66666666-6666-4666-8666-000000000003', '44444444-4444-4444-8444-000000000004', 'Gerakan mana yang menunjukkan respons persetujuan singkat?', 'Digunakan saat menanggapi "Apa kabar?" atau mengonfirmasi pesan', 'Baik / Setuju', 'Ibu jari tegak disertai anggukan ringan menyampaikan respons positif "Baik" atau "Setuju" secara jelas dalam komunikasi visual.', 25, 3, true),
  ('66666666-6666-4666-8666-000000000004', null, 'Huruf manakah yang dibentuk oleh sudut siku-siku ibu jari dan telunjuk?', 'Pengenalan bentuk geometris pada ejaan jari ilustratif', 'Huruf L', 'Sudut 90° antara ibu jari dan telunjuk membentuk siluet huruf L yang sangat mudah dikenali dari depan.', 25, 4, true)
on conflict (id) do nothing;

insert into public.quiz_options (id, question_id, label, sublabel, pose_id, is_correct, sort_order)
values
  ('77777777-7777-4777-8777-000000000001', '66666666-6666-4666-8666-000000000001', 'Telapak Terbuka', 'Kelima jari terbuka rileks menghadap depan', 'halo', true, 1),
  ('77777777-7777-4777-8777-000000000002', '66666666-6666-4666-8666-000000000001', 'Ibu Jari Tegak', 'Empat jari mengepal, ibu jari ke atas', 'baik', false, 2),
  ('77777777-7777-4777-8777-000000000003', '66666666-6666-4666-8666-000000000001', 'Telunjuk Tegak', 'Hanya telunjuk yang terangkat lurus', 'angka_satu', false, 3),
  ('77777777-7777-4777-8777-000000000004', '66666666-6666-4666-8666-000000000001', 'Lingkaran Jari', 'Ibu jari dan telunjuk bertemu melingkar', 'oke', false, 4),

  ('77777777-7777-4777-8777-000000000005', '66666666-6666-4666-8666-000000000002', 'Dua Jari (V)', 'Telunjuk dan jari tengah membuka', 'angka_dua', false, 1),
  ('77777777-7777-4777-8777-000000000006', '66666666-6666-4666-8666-000000000002', 'Tiga Jari Aktif', 'Ibu jari, telunjuk, dan jari tengah terbuka', 'angka_tiga', true, 2),
  ('77777777-7777-4777-8777-000000000007', '66666666-6666-4666-8666-000000000002', 'Empat Jari Lurus', 'Empat jari berdiri, ibu jari melipat', 'angka_empat', false, 3),
  ('77777777-7777-4777-8777-000000000008', '66666666-6666-4666-8666-000000000002', 'Lima Jari Terbuka', 'Seluruh jari merenggang seimbang', 'angka_lima', false, 4),

  ('77777777-7777-4777-8777-000000000009', '66666666-6666-4666-8666-000000000003', 'Jari Rapat Miring', 'Keempat jari sejajar mengarah ke depan', 'terima_kasih', false, 1),
  ('77777777-7777-4777-8777-000000000010', '66666666-6666-4666-8666-000000000003', 'Telunjuk Melengkung', 'Telunjuk membentuk kait lembut', 'teman', false, 2),
  ('77777777-7777-4777-8777-000000000011', '66666666-6666-4666-8666-000000000003', 'Ibu Jari Tegak', 'Ibu jari lurus ke atas dengan kepalan rileks', 'baik', true, 3),
  ('77777777-7777-4777-8777-000000000012', '66666666-6666-4666-8666-000000000003', 'Kelingking Tegak', 'Hanya jari kelingking yang berdiri lurus', 'alfabet_I', false, 4),

  ('77777777-7777-4777-8777-000000000013', '66666666-6666-4666-8666-000000000004', 'Lengkungan Terbuka', 'Semua jari membentuk kurva melingkar', 'alfabet_C', false, 1),
  ('77777777-7777-4777-8777-000000000014', '66666666-6666-4666-8666-000000000004', 'Sudut Siku-Siku', 'Ibu jari horizontal dan telunjuk vertikal', 'alfabet_L', true, 2),
  ('77777777-7777-4777-8777-000000000015', '66666666-6666-4666-8666-000000000004', 'Tiga Cabang Jari', 'Telunjuk, tengah, dan manis terbuka', 'alfabet_W', false, 3),
  ('77777777-7777-4777-8777-000000000016', '66666666-6666-4666-8666-000000000004', 'Ibu Jari & Kelingking', 'Dua ujung tangan membuka berlawanan', 'alfabet_Y', false, 4)
on conflict (id) do nothing;

-- 7. Achievements Catalog
insert into public.achievements (code, title, description, accent, xp_bonus, rule_type, rule_threshold)
values
  ('first-lesson', 'Langkah Pertama', 'Menyelesaikan pelajaran BISINDO pertamamu.', 'cobalt', 20, 'lessons_completed', 1),
  ('vocab-explorer', 'Penjelajah Kosakata', 'Menyelesaikan minimal 5 pelajaran terstruktur.', 'lime', 40, 'lessons_completed', 5),
  ('streak-3', 'Ritme 3 Hari', 'Konsisten berlatih selama 3 hari berturut-turut.', 'tangerine', 30, 'streak_days', 3),
  ('streak-7', 'Runtun 7 Hari', 'Menjaga kebiasaan belajar selama 7 hari penuh.', 'tangerine', 60, 'streak_days', 7),
  ('quiz-master', 'Penguji Tangkas', 'Lulus kuis visual dengan skor minimal 70%.', 'lavender', 35, 'quizzes_completed', 1),
  ('course-finisher', 'Penuntas Kursus', 'Menyelesaikan seluruh modul dalam satu kursus penuh.', 'cobalt', 100, 'courses_completed', 1)
on conflict (code) do nothing;
