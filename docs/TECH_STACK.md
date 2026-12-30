# Tech stack

Semua teknologi yang dipakai IsyaratIN, di mana letaknya, dan untuk apa. Dibaca dari kode di commit `d8e954f` (29 Desember 2026) dan disesuaikan dengan `8290218` (30 Desember 2026), bukan dari dokumen lain. Kalau isinya berbeda dengan kode, kode yang benar. Alasan di balik pilihannya ada di [Keputusan teknis](TECHNICAL_DECISIONS.md).

## Ringkasan

| Lapisan | Teknologi | Peran |
|---|---|---|
| Bahasa | TypeScript 5.9 (`strict`), SQL, PL/pgSQL | Aplikasi, aturan nilai dan XP |
| Framework | Next.js 15.5 (App Router), React 19 | Halaman, middleware, API |
| Tampilan | Tailwind CSS 3.4, lucide-react, Plus Jakarta Sans | Gaya, ikon, huruf |
| 3D | three.js, React Three Fiber, drei | Model tangan |
| Kamera | MediaPipe Tasks Vision (WASM) | Menemukan 21 titik per tangan, di browser |
| Pengenalan isyarat | TypeScript buatan sendiri | Aturan jari, pencocokan bentuk, DTW |
| Database | Supabase Postgres | Materi, progres, kuis, XP, ujian |
| Akun | Supabase Auth lewat `@supabase/ssr` | Email dan kata sandi, tautan email |
| Validasi | zod 3 | Formulir dan isi permintaan API |
| Tes | Vitest, PGlite, Playwright | Unit, SQL sungguhan di memori, browser |
| Paket | npm (`package-lock.json` v3) | |
| Repo pendamping | `isyaratin-ml` (Python 3.12) | Mengolah rekaman menjadi video dan contoh acuan |

Tidak ada model AI yang dilatih sendiri. Jaringan saraf satu-satunya adalah pendeteksi tangan bawaan MediaPipe dari Google. Benar atau tidaknya isyarat ditentukan dengan membandingkan titik tangan terhadap aturan dan contoh rekaman tim.

## Arsitektur

```
BROWSER
  Halaman React ── AuthContext, LearningContext
  Kamera ── MediaPipe (WASM) ── handshape.ts / motion.ts ── koreksi langsung
  Model tangan 3D (three.js), video /videos, YouTube nocookie
      |                                   |
      | supabase-js: RPC dan baca tabel   | fetch: titik tangan (ujian), jawaban (demo)
      v                                   v
SUPABASE                              SERVER NEXT.JS (Node.js)
  Auth (sesi di cookie)                 middleware: segarkan sesi, jaga halaman
  Postgres                              /auth/callback
    RLS di 24 tabel                     /api/assessment ── nilai ulang ujian
    fungsi *_secure: nilai, XP    <──     (service role: record_assessment_result)
                                        /api/quiz/demo ── kuis tanpa akun
                                        /api/gesture/recognize ── belum dipakai halaman
                                             └─ opsional: ML_SERVICE_URL (Python)
```

Tiga hal yang menentukan bentuknya:

1. **Browser berbicara langsung dengan Supabase.** API utama aplikasi ini adalah fungsi Postgres, bukan route Next.js. Tidak ada server action.
2. **XP hanya dihitung di Postgres.** Browser tidak pernah mengirim XP atau skor.
3. **Video kamera tidak keluar dari browser.** Hanya ujian praktik yang mengirim data, dan isinya titik tangan.

### Dua mode

`isSupabaseConfigured()` (`src/lib/supabase/config.ts`) memilih mode dari ada atau tidaknya alamat dan kunci Supabase.

| | Demo | Dengan akun |
|---|---|---|
| Materi | `src/lib/data/curriculum.json` | Tabel Supabase |
| Progres | `localStorage`, kunci `isyaratin-demo-progress` | Tabel Supabase |
| Penilaian kuis | `/api/quiz/demo` | RPC `answer_quiz_secure` |
| XP, runtun, pencapaian, papan peringkat, ujian, admin | Tidak ada | Ada |
| Halaman yang butuh login | Terbuka semua | Dijaga middleware |

Halaman depan dan halaman akun dibuat saat build, jadi mengganti mode di produksi butuh build ulang.

## Dependensi

"Terpasang" adalah versi di `package-lock.json`.

### Dipakai aplikasi

| Paket | Rentang | Terpasang | Lisensi | Dipakai untuk |
|---|---|---|---|---|
| `next` | ^15.2.0 | 15.5.29 | MIT | Framework |
| `react`, `react-dom` | ^19.0.0 | 19.3.1 | MIT | UI |
| `@supabase/supabase-js` | ^2.49.1 | 2.120.0 | MIT | Klien database dan akun |
| `@supabase/ssr` | ^0.5.2 | 0.5.2 | MIT | Sesi lewat cookie di browser, server, middleware |
| `@mediapipe/tasks-vision` | 0.10.17 (dikunci) | 0.10.17 | Apache-2.0 | Pendeteksi tangan |
| `three` | ^0.173.0 | 0.173.0 | MIT | Mesin 3D |
| `@react-three/fiber` | ^9.0.0 | 9.8.2 | MIT | three.js sebagai komponen React |
| `@react-three/drei` | ^10.0.0 | 10.7.9 | MIT | Bayangan, cahaya, kontrol putar |
| `zod` | ^3.24.2 | 3.25.76 | MIT | Validasi |
| `lucide-react` | ^0.475.0 | 0.475.0 | ISC | Ikon, di 32 file |
| `clsx`, `tailwind-merge` | ^2.1.1, ^3.0.1 | 2.1.1, 3.7.3 | MIT | Fungsi `cn` di `src/lib/utils.ts` |

### Dipakai saat pengembangan

| Paket | Rentang | Terpasang | Dipakai untuk |
|---|---|---|---|
| `typescript` | ^5.7.3 | 5.9.3 | Pemeriksaan tipe |
| `tailwindcss` | ^3.4.17 | 3.4.19 | Gaya |
| `postcss`, `autoprefixer` | ^8.5.1, ^10.4.20 | 8.5.34, 10.7.1 | Pengolahan CSS |
| `eslint`, `eslint-config-next` | ^9.20.0, ^15.2.0 | 9.39.5, 15.5.29 | Lint |
| `vitest` | ^3.0.8 | 3.2.7 | Tes unit dan SQL |
| `@electric-sql/pglite` | ^0.6.4 | 0.6.4 | Postgres dalam memori untuk tes |
| `@playwright/test` | ^1.66.1 | 1.66.1 | Tes browser dan foto pose |
| `@types/node`, `@types/react`, `@types/react-dom`, `@types/three` | ^22, ^19, ^19, ^0.173 | 22.20.7, 19.3.3, 19.3.0, 0.173.0 | Tipe |

Semua paket terpakai. **Kebutuhan Node.js: 22 ke atas**, ditentukan oleh `@supabase/*` 2.120.0 dan `camera-controls` (lewat drei). Vite meminta minimal 22.12.

## Frontend

### Halaman

Semua `page.tsx` dan `layout.tsx` adalah server component yang tipis. Isinya komponen klien (45 file `"use client"`), dan data diambil di browser lewat `LearningContext`.

| Alamat | Komponen utama | Login |
|---|---|---|
| `/` | `HeroHand`, `TryQuiz` | Tidak |
| `/masuk`, `/daftar`, `/lupa-password`, `/reset-password` | `AuthPage` | Tidak |
| `/kursus`, `/kursus/[slug]` | `CourseList`, `CourseDetail` | Tidak |
| `/alfabet` | `AlphabetClient` | Tidak |
| `/dashboard` | `DashboardClient` | Ya |
| `/belajar/[lessonId]` (isinya slug) | `LessonPage` | Ya |
| `/kartu` | `ReviewPage` | Ya |
| `/kuis`, `/kuis/[scope]` | `QuizList`, `QuizPage` | Ya |
| `/praktik` | `PracticeClient` | Ya |
| `/ujian/[slug]` | `AssessmentPage` | Ya |
| `/profil`, `/leaderboard` | `ProfileClient`, `LeaderboardClient` | Ya |
| `/admin` | `AdminCmsClient` | Ya, peran `admin` |
| `/dev/pose/[id]` | `HandScene` | Hanya saat pengembangan, 404 di produksi |

`/belajar` mengalihkan ke `/dashboard`. Kelompok route: `(site)` untuk halaman depan dan akun, `(learn)/(shell)` untuk halaman bermenu, `(learn)/(focus)` untuk layar belajar tanpa menu.

### State dan data

- React Context saja: `AuthContext` (pengguna, profil, status daring, pesan singkat) dan `LearningContext` (materi, progres, aksi belajar). Tidak ada Redux, Zustand, React Query, atau SWR.
- Formulir memakai `FormData` bawaan dan zod lewat `src/components/auth/useAuthForm.ts`.
- `src/lib/lms/repository.ts` mengumpulkan pembacaan materi dan progres. `src/lib/quiz/client.ts` memilih kuis demo atau kuis tersimpan.

### Gaya

- Token warna, bayangan, animasi, dan ukuran huruf ada di `tailwind.config.ts`. Peran dan aturannya ada di [Arah desain](DESIGN_DIRECTION.md).
- Satu huruf, Plus Jakarta Sans (400 sampai 800), lewat `next/font/google`. Build membutuhkan internet untuk mengambilnya.
- Animasi memakai CSS dan mati saat `prefers-reduced-motion`. Tidak ada mode gelap, pustaka animasi, atau UI kit.

### Tangan 3D

- Dibuat sepenuhnya dari kode di `src/components/3d/StylizedHand.tsx`: telapak, ruas jari, dan sendi. Tidak ada file GLB, GLTF, atau tekstur.
- `src/lib/data/handPoses.ts` berisi 24 pose sebagai sudut sendi dalam radian. Perpindahan pose dihaluskan setiap frame.
- `HandCanvas` dimuat lewat `React.lazy`. Tanpa WebGL, atau kalau adegannya gagal, tampil foto dari `public/poses/`.
- Dipakai di halaman depan dan langkah `gesture_3d` di pelajaran.

### Media

| Sumber | Isi | Cara main |
|---|---|---|
| `public/videos/` | 48 isyarat, 96 file, sekitar 27 MB: 26 huruf, 5 angka, 17 kata | AV1 dulu, H.264 sebagai cadangan. 1280x720, 30 fps, tanpa suara |
| YouTube | 23 potongan dari 2 video Dan Hyuk. Tidak tampil sejak migration 016 | `youtube-nocookie.com`, hanya alamat yang terdaftar di `src/lib/signVideo.ts` |
| `public/poses/` | 24 foto WebP 480x480 | Kartu dan cadangan model 3D |
| `public/models/` | `hand_landmarker.task`, 7,8 MB | Model MediaPipe |
| `public/mediapipe/` | WASM, 19 MB | Disalin dari `node_modules`, tidak masuk Git |

Pengoptimal gambar Next.js dimatikan (`images.unoptimized`).

## Pengenalan isyarat

```
Webcam 1280x720, tanpa suara
  -> MediaPipe HandLandmarker (WASM, GPU lalu CPU, paling banyak 2 tangan)
  -> 21 titik x,y per tangan
       |- angka 1 sampai 5, huruf V -> aturan jari        (handshape.ts)
       |- 19 huruf lain             -> pencocokan bentuk  (handshape.ts)
       |- 4 kata                    -> gerakan, DTW       (motion.ts)
  -> signTracker / motionTracker (recording.ts): tahan 1 detik, atau cari di 8 detik terakhir
  -> koreksi di layar
       |- /praktik dan tahap Gerakan: selesai di sini, tidak ada yang dikirim
       |- ujian: titik tangan ke POST /api/assessment, dinilai ulang
```

| Pemeriksa | Cara kerja | Batas utama |
|---|---|---|
| Aturan jari | Jarak ujung jari ke pergelangan dibagi ukuran telapak | Jari lurus di atas 0,5 telapak |
| Bentuk huruf | Contoh digeser, diputar, dan diskalakan ke tangan pengguna, lalu selisih per jari dihitung | Selisih jari 0,55, letak 0,7, putaran 0,7 rad |
| Gerakan kata | Dynamic time warping, diambil tiap 100 ms, 42 angka per tangan | Jarak paling besar 0,45 |
| Penahan | Suara terbanyak dari 0,4 detik terakhir, minimal 3 gambar | Tahan 1 detik |

Yang diperiksa kamera: 29 dari 48 isyarat bervideo tim.

| Diperiksa | Isyarat |
|---|---|
| Bentuk | Angka 1 sampai 5, dan 20 huruf |
| Gerakan | Tolong, Terima kasih, Tidak, Mau |
| Tidak, kamera hanya cermin | J, M, N, U, Y, Z, 13 kata lain, semua kalimat YouTube |

Contoh acuannya ada di `letterPoses.json` (143 pose) dan `wordMotions.json` (11 contoh) di `src/lib/gesture/`.

**Pengenal di server.** `src/lib/server/recognizer.ts` mencari contoh terdekat dengan DTW dari 17 contoh di `gesture-model.json`, untuk 8 label angka (1, 2, 3, 6, 7, 11, 12, 20). Tidak ada halaman yang memakainya sekarang. Kalau `ML_SERVICE_URL` diisi, permintaannya diteruskan ke layanan Python.

Semua contoh berasal dari satu penanda isyarat. Belum ada angka akurasi untuk orang lain. Cara menjalankan dan mengujinya ada di [Praktik kamera](praktik-kamera.md).

## Backend

### HTTP API

Semua berjalan di runtime Node.js bawaan Next.js.

| Alamat | Isi | Batas dan status |
|---|---|---|
| `GET /api/assessment` | Apakah ujian bisa dinilai | |
| `POST /api/assessment` | Menilai ulang ujian praktik dan mencatat hasil | 4 MB. 401, 404, 409, 413, 422, 502, 503 |
| `GET`, `POST /api/quiz/demo` | Soal dan penilaian mode demo | 404 kalau Supabase aktif, 422 |
| `GET`, `POST /api/gesture/recognize` | Pengenal 8 angka | 600 frame, 10 detik, 4 MB. 401, 413, 422, 502, 503, 504 |
| `GET /auth/callback` | Menukar kode dari email menjadi sesi | Gagal: `/masuk?error=link` |

### Database

Postgres di Supabase, dibentuk oleh 16 migration di `supabase/migrations/`: 24 tabel, semuanya dengan RLS.

| Kelompok | Tabel |
|---|---|
| Akun | `profiles`, `user_streaks` |
| Materi | `learning_paths`, `courses`, `modules`, `lessons`, `lesson_contents`, `learning_cards` |
| Kuis | `quiz_questions`, `quiz_options`, `quiz_attempts`, `quiz_answers` |
| Progres | `course_enrollments`, `lesson_progress`, `card_reviews`, `learning_activity` |
| Hadiah | `xp_rules`, `xp_transactions`, `achievements`, `user_achievements` |
| Ujian | `practical_assessments`, `assessment_attempts`, `assessment_results`, `course_certificates` |

```
learning_paths > courses > modules > lessons > lesson_contents, learning_cards, quiz_questions > quiz_options
courses > practical_assessments > assessment_attempts > assessment_results
profiles > semua tabel progres, hadiah, dan percobaan
```

Fungsi yang dipanggil aplikasi:

| Fungsi | Dipanggil dari |
|---|---|
| `start_lesson_secure`, `complete_lesson_secure`, `review_card_secure` | `src/lib/lms/repository.ts` |
| `get_learning_stats_secure`, `get_leaderboard` | `src/lib/lms/repository.ts` |
| `start_quiz_secure`, `answer_quiz_secure`, `finish_quiz_secure` | `src/lib/quiz/client.ts` |
| `start_assessment_secure` | `src/components/course/PracticalExam.tsx` |
| `record_assessment_result`, hanya `service_role` | `src/app/api/assessment/route.ts` |

- Fungsi berakhiran `_internal` tidak bisa dipanggil dari browser.
- Pengguna hanya membaca progresnya sendiri dan tidak bisa menulisnya langsung.
- Kunci jawaban tidak bisa dibaca lewat API, termasuk oleh admin.
- `xp_transactions.idempotency_key` unik, jadi hadiah yang sama tidak dibayar dua kali.
- Trigger menolak kursus berstatus `completed` tanpa ujian yang lulus.

Yang dipakai dari Supabase hanya Postgres dan Auth. Storage, Realtime, Edge Functions, dan Cron tidak dipakai.

### Akun

- Daftar dengan email dan kata sandi, masuk dengan kata sandi atau tautan email, konfirmasi email, dan atur ulang kata sandi. Tidak ada login Google atau penyedia lain.
- Sesi disimpan di cookie dan disegarkan oleh `src/middleware.ts`, yang juga menjaga halaman yang butuh login.
- Alamat tujuan setelah login disaring `getSafeRedirectPath` (`src/lib/validation/auth.ts`).
- Peran `admin` hanya bisa diberikan lewat SQL Editor. Halaman `/admin` baru bisa membuat draf kursus dan menerbitkan atau menyembunyikannya. Materi lain diubah lewat SQL.

## Aturan belajar

Tahap pelajaran: Materi, Kartu, Gerakan, Latihan. Tahap tanpa isi dilewati (`src/lib/lessonFlow.ts`).

| Hal | Aturan | Dihitung di |
|---|---|---|
| Lulus kuis | 70 | Postgres, disalin di `src/lib/learning.ts` untuk tampilan |
| Lulus ujian praktik | 80, jadi 4 dari 5 angka | Postgres |
| Isyarat ujian diterima | Ditahan 0,9 detik, minimal 3 gambar, dua pertiga benar | Server Next.js |
| Jumlah soal | Harian 5, campuran 10, kuis akhir paling banyak 12, pelajaran semuanya | Postgres |
| Hari untuk runtun dan target | Asia/Jakarta | Postgres |
| Level | 0, 100, 300, 600, 1000 XP | `src/lib/gamification.ts` |

| Sumber XP | Jumlah |
|---|---|
| Pelajaran | 20 |
| Kuis lulus pertama kali, nilai sempurna pertama kali | 10, tambah 10 |
| Tantangan harian lulus | 30 |
| Modul selesai | 50 |
| Ujian praktik lulus | 100 |
| Pencapaian (9 macam) | 20 sampai 100 |

Tidak ada spaced repetition. Kartu hanya menyimpan sudah paham atau belum.

## Materi

| Isi | Jumlah |
|---|---|
| Kursus, modul | 6, 9 |
| Pelajaran | 29, 9 di antaranya "segera hadir": 3 belum ada isinya, 6 paket kalimat menunggu video tim |
| Kartu | 94: 48 video tim, 23 YouTube, 23 tanpa video |
| Soal | 136, 35 di antaranya di paket kalimat yang ditutup |
| Ujian praktik | 2, baru ujian angka yang terbuka |

Jenis soal: arti 68, pilih isyarat 23, urutkan 22, pasangkan 10, isian 9, benar atau salah 4.

SQL adalah sumbernya. `curriculum.json` dan `quiz-bank.json` dibuat ulang dari migration dengan `npx vitest run -u`. `quiz-bank.json` hanya berisi 101 soal, tanpa soal dari paket yang ditutup.

## Alur utama

**Menyelesaikan pelajaran.** `LessonPage` memanggil `start_lesson_secure`, `CardDeck` memanggil `review_card_secure`, `QuizRunner` menjalankan kuis, lalu `complete_lesson_secure` memberi XP, memperbarui runtun, dan membuka pencapaian. `LearningContext.reload()` mengambil progres baru.

**Menjawab kuis.** `start_quiz_secure` mengirim soal tanpa kunci. Setiap "Periksa" memanggil `answer_quiz_secure`, dan jawaban pertama yang dihitung. `finish_quiz_secure` menghitung skor dan hadiah.

**Ujian praktik.** `start_assessment_secure` memeriksa syarat dan membuat percobaan. `SignCamera` mengumpulkan titik tangan, `POST /api/assessment` menilai ulang dengan `judgeHold`, lalu `record_assessment_result` mencatat hasil, sertifikat, dan XP.

## Environment variables

| Nama | Dibaca | Wajib | Isi |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser dan server | Tidak, kosong berarti demo | Alamat proyek |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser dan server | Tidak, kosong berarti demo | Kunci publik |
| `NEXT_PUBLIC_SITE_URL` | Browser dan server | Tidak | Alamat aplikasi. Di browser, alamat yang sedang dibuka yang dipakai |
| `SUPABASE_SERVICE_ROLE_KEY` | Server saja | Untuk ujian praktik | Kunci yang melewati RLS |
| `ML_SERVICE_URL` | Server saja | Tidak | Layanan Python |
| `NEXT_DIST_DIR` | Build | Tidak | Folder hasil build |
| `ML_REPO`, `CHROMIUM_PATH`, `SCREENSHOTS` | Tes dan skrip | Tidak | Lokasi repo ML, Chromium, folder tangkapan layar |

`NEXT_PUBLIC_*` ditanam saat build. Mengubahnya butuh build ulang.

## Perintah dan konfigurasi

| Perintah | Yang dijalankan |
|---|---|
| `npm run dev` | Next.js dengan `.env.local` |
| `npm run demo` | Next.js tanpa Supabase, folder build sendiri |
| `npm run build`, `npm start` | Build dan server produksi |
| `npm run typecheck`, `npm run lint` | `tsc --noEmit`, `next lint` |
| `npm test`, `npm run test:e2e` | Vitest, Playwright |

`dev`, `demo`, dan `build` lebih dulu menjalankan `scripts/copy-mediapipe.mjs`, supaya WASM di `public/mediapipe/` sama dengan versi paketnya. `scripts/render-poses.mjs` memotret model 3D menjadi `public/poses/` dan membutuhkan ffmpeg.

| File | Isi penting |
|---|---|
| `next.config.ts` | `distDir` dari environment, `transpilePackages: ["three"]`, gambar tanpa pengoptimal |
| `tsconfig.json` | `strict`, target ES2017, `moduleResolution: bundler`, alias `@/*` ke `src/*` |
| `.eslintrc.json` | `next/core-web-vitals`, format lama ESLint |
| `postcss.config.mjs` | Tailwind dan autoprefixer |

## Pengujian

| Jenis | Alat | Jumlah | Yang dibuktikan |
|---|---|---|---|
| Unit dan SQL | Vitest, PGlite | 241 kasus di 16 file | Aturan XP, RLS, kuis, migration, pengenalan isyarat, API |
| Browser | Playwright | 47 tes di 4 file | Alur belajar, paket kartu, kamera, ujian |

- PGlite menjalankan semua file migration yang asli di memori, lengkap dengan peran dan RLS.
- Playwright membuat dua build produksi: mode demo di port 3110 dan mode akun di port 3112. Mode akun memakai pengganti Supabase di `e2e/supabase.ts`, dengan migration yang sama.
- Tes kamera membutuhkan kartu grafis dan rekaman dari `isyaratin-ml`. Tanpa rekaman itu 11 tes dilewati.
- Tidak ada tes komponen React terpisah. Tampilan hanya diuji lewat Playwright.

Pada 30 Desember 2026: 241 dari 241 kasus Vitest dan 47 dari 47 tes Playwright lulus, `typecheck` dan `lint` bersih. Playwright dijalankan dengan `CHROMIUM_PATH=/usr/bin/chromium-browser`.

## Repo pendamping: `isyaratin-ml`

Repo terpisah. Aplikasi tetap berjalan tanpanya.

| Alat | Peran |
|---|---|
| Python 3.12, numpy, pandas, pydantic 2, PyYAML | Dasar |
| mediapipe 1.5.0, OpenCV | Titik tangan dari rekaman, dengan model `.task` yang sama |
| imageio-ffmpeg 0.8.2 | Memotong dan mengodekan video (SVT-AV1 dan x264) |
| streamlit 1.69.0 | Alat anotasi |
| pytest | Tes |

| Hasil | Dibuat oleh |
|---|---|
| Video angka dan huruf | `scripts/export_app_videos.py`, latar diburamkan |
| Video kata | `scripts/export_app_words.py` |
| `gesture-model.json` | `scripts/export_app_model.py` |

Layanan pengenalnya memakai `http.server` bawaan Python di port 8765. `src/lib/server/recognizer.ts` meniru perhitungannya, jadi keduanya harus diubah bersama.

## Yang tidak ada

| Hal | Keadaan |
|---|---|
| CI | Tidak ada. Tes hanya berjalan kalau dijalankan sendiri |
| Konfigurasi hosting | Tidak ada Dockerfile atau `vercel.json`, dan tujuannya belum ditulis |
| Pemantauan | Tidak ada analitik atau pelacak error, hanya `console.error` |
| Supabase CLI | Tidak ada `config.toml`. Migration ditempel di SQL Editor, lihat [SUPABASE_SETUP.md](../SUPABASE_SETUP.md) |
| Lisensi | Tidak ada file LICENSE |

Hosting harus bisa menjalankan server Node.js 22 (ada middleware dan API, jadi tidak bisa ekspor statis) dan memakai HTTPS, karena browser hanya membuka kamera di HTTPS atau `localhost`.

## Utang teknis dan jebakan upgrade

1. **Next.js 16** menghapus `next lint`. Pindahkan dulu ke ESLint CLI dengan konfigurasi format baru.
2. **React 19.4** di luar rentang `@react-three/fiber` 9.8.2 (`<19.4`), padahal `package.json` mengizinkannya.
3. **MediaPipe** dikunci di 0.10.17. Di CPU, versi ini tidak menemukan tangan pada 640x480 ke bawah.
4. **`three-stdlib`** dipakai tipenya di `HandCanvas.tsx` tetapi tidak ditulis di `package.json`. Sekarang terpasang karena drei membutuhkannya.
5. **Node.js 22** belum dipaksakan: tidak ada `engines` atau `.nvmrc`.
6. **Tidak ada `error.tsx`.** Hanya adegan 3D yang punya penangkap error, jadi error render lain berakhir di layar error bawaan Next.js.
7. **`letterPoses.json` dan `wordMotions.json`** tidak punya skrip pembuat di kedua repo, jadi contoh barunya belum bisa dibuat ulang dengan satu perintah.
8. **Pesan "Database belum diperbarui"** di `WhenReady.tsx` dan `AdminCmsClient.tsx` masih menyebut migration 009, padahal yang terakhir 016.

## Peta folder

| Folder | Isi |
|---|---|
| `src/app/` | Halaman, API, gaya global |
| `src/components/` | 13 folder menurut fitur: `3d`, `admin`, `alphabet`, `auth`, `course`, `dashboard`, `landing`, `layout`, `learning`, `practice`, `profile`, `quiz`, `ui` |
| `src/lib/gesture/` | Kamera dan pemeriksa isyarat |
| `src/lib/assessment/` | Kontrak dan penilaian ujian |
| `src/lib/server/` | Pengenal dan kunci jawaban demo, hanya untuk server |
| `src/lib/supabase/`, `src/lib/lms/` | Klien Supabase dan akses data |
| `src/lib/context/` | State bersama |
| `src/lib/data/` | Materi demo, huruf, pose |
| `src/lib/__tests__/` | Tes unit dan SQL |
| `supabase/migrations/` | Skema, aturan, dan materi |
| `e2e/` | Tes browser |
| `scripts/` | Salin MediaPipe, mode demo, foto pose |
| `public/` | Video, pose, model |
