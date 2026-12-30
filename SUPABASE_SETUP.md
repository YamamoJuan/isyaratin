# Panduan Setup Supabase & LMS — IsyaratIN

## 1. Konfigurasi Variabel Lingkungan

Salin `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Isi dengan kredensial dari **Supabase Dashboard → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

`SUPABASE_SERVICE_ROLE_KEY` hanya dipakai server untuk mencatat hasil ujian praktik. Tanpa kunci ini aplikasi tetap berjalan, tetapi ujian tampil "belum tersedia". Isi juga di pengaturan server tempat aplikasi dipasang, lalu mulai ulang aplikasinya.

> **Keamanan:** Jangan pernah memasukkan `SUPABASE_SERVICE_ROLE_KEY` ke variabel `NEXT_PUBLIC_*` atau kode browser.

## 2. Jalankan Migrasi SQL Secara Berurutan

Buka **Supabase Dashboard → SQL Editor** dan jalankan semua file berikut secara berurutan:

1. `supabase/migrations/001_initial_schema.sql` — Membuat seluruh tabel LMS, profil, progres, kuis, XP ledger, streak, pencapaian, serta trigger inisialisasi profil & pencegahan eskalasi peran.
2. `supabase/migrations/002_rls_policies.sql` — Mengaktifkan Row Level Security (RLS) di seluruh 17 tabel dan fungsi `get_leaderboard` yang privasi-aman.
3. `supabase/migrations/003_gamification_rpc.sql` — Membuat fungsi transaksional `complete_lesson_secure`, `submit_quiz_attempt_secure`, dan `complete_daily_challenge_secure` (validasi XP & streak di sisi database).
4. `supabase/migrations/004_seed_illustrative_lms.sql` — Mengisi 5 jalur pembelajaran, kursus, modul, pelajaran multi-konten, kuis, dan pencapaian (seluruhnya ditandai `is_illustrative_placeholder = true`).
5. `supabase/migrations/005_close_xp_loopholes.sql` — Menutup celah XP dan eskalasi peran. Cara menguji: [docs/praktik-kamera.md](docs/praktik-kamera.md#migration-celah-xp).
6. `supabase/migrations/006_learning_integrity.sql` — Progres hanya ditulis fungsi database, kunci jawaban tidak bisa dibaca sebelum menjawab, kuis dinilai per jawaban, dan modul terkunci ditolak di server.
7. `supabase/migrations/007_lesson_steps.sql` — Langkah gerakan, judul yang lebih pendek, dan soal untuk setiap pelajaran.
8. `supabase/migrations/008_learning_platform.sql` — Kartu belajar, enam jenis soal, tantangan dan target harian, statistik, XP yang bisa diatur, serta ujian praktik sebagai satu-satunya cara menyelesaikan kursus. Kalau 005 atau 006 dijalankan ulang, jalankan 008 lagi sesudahnya.
9. `supabase/migrations/009_learning_content.sql` — Materi teori bersumber, kartu, dan soal baru. Isinya hanya diterapkan sekali.
10. `supabase/migrations/010_leaderboard_privacy.sql` — Peringkat hanya bisa dibaca setelah masuk, dan nama akun baru tidak lagi diambil dari alamat email. Aman dijalankan ulang.
11. `supabase/migrations/011_sign_videos.sql` — Video tim untuk angka 1 sampai 5 di pelajaran, kartu, dan kuis. Aman dijalankan ulang.
12. `supabase/migrations/012_numbers_exam.sql` — Membuka ujian praktik angka 1 sampai 5 lewat kamera. Ujian lain tetap menunggu. Aman dijalankan ulang.
13. `supabase/migrations/013_alphabet_packages.sql` — Kursus "Abjad A sampai Z": lima paket huruf dengan kartu video dan kuis. Hanya menambah materi, dan isinya hanya diterapkan sekali.
14. `supabase/migrations/014_daily_sentences.sql` — Enam paket kalimat sehari-hari untuk kursus kosakata dan ekspresi. Videonya diputar dari YouTube. Isinya hanya diterapkan sekali, dan teks kursus yang sudah diubah admin tidak ditimpa.
15. `supabase/migrations/015_team_vocabulary.sql` — Kursus "Kosakata dasar": empat paket berisi 17 kata dengan video tim dan kuis. Hanya menambah materi, dan isinya hanya diterapkan sekali.
16. `supabase/migrations/016_sentences_coming_soon.sql` — Kursus kosakata interaksi harian dan ekspresi kembali bertanda "Segera hadir", karena videonya masih dari YouTube. Tidak menghapus materi atau progres. Aman dijalankan ulang.

## 3. Memperbarui Database yang Sudah Dipakai

Gejalanya: aplikasi menampilkan **"Database belum diperbarui"**, dan konsol browser menyebut `practical_assessments`.

Langkah ini untuk database yang berhenti di 004. Menjalankan 005 lagi aman.

1. **Cadangkan** database: Dashboard → Database → Backups, atau `supabase db dump` untuk skema dan `supabase db dump --data-only` untuk isinya.
2. Gabungkan migration 005 sampai 009, berurutan:

   ```bash
   { echo 'begin;'; cat supabase/migrations/00[5-9]_*.sql; echo 'commit;'; } > ../isyaratin-005-009.sql
   ```

3. Tempel seluruh isi file itu ke **SQL Editor** sebagai satu query, lalu jalankan. Coba dulu di proyek percobaan kalau ada. Kalau ada satu bagian yang gagal, tidak ada yang tersimpan.
4. Periksa hasilnya. Ketiganya harus menjawab `true`:

   ```sql
   select to_regclass('public.practical_assessments') is not null as migration_008,
          exists (select 1 from public.lessons where slug = 'apa-itu-bisindo') as migration_009,
          not has_function_privilege('authenticated', 'public.award_xp_internal(uuid, text, text, integer, text)', 'execute') as migration_005;
   ```

5. Jalankan isi `010_leaderboard_privacy.sql`, `011_sign_videos.sql`, `012_numbers_exam.sql`, `013_alphabet_packages.sql`, `014_daily_sentences.sql`, `015_team_vocabulary.sql`, lalu `016_sentences_coming_soon.sql`. Database yang sudah di 009 cukup menjalankan langkah ini, dan yang sudah di 015 cukup menjalankan 016.
6. Muat ulang aplikasi. Kalau pesannya masih muncul, jalankan `notify pgrst, 'reload schema';` di SQL Editor.

Terapkan **bersamaan** dengan versi aplikasi ini: versi lama tidak bisa menyimpan progres atau kuis setelah 006, dan versi ini tidak bisa memuat pelajaran sebelum 008. Progres, XP, runtun, kuis, dan status kursus yang sudah ada tidak berubah; ini diuji di `src/lib/__tests__/database-upgrade.test.ts`.

Migration 005 dan 006 juga menutup celah keamanan, jadi jangan ditunda. Setelahnya, jalankan query pemeriksaan di [docs/praktik-kamera.md](docs/praktik-kamera.md#migration-celah-xp).

## 4. Pengaturan Autentikasi di Supabase

Di **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000`
- **Additional Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`

Di **Authentication → Providers → Email**:
- Pastikan **Email** aktif (mendukung **Email + Kata Sandi**, **Konfirmasi Email**, dan **Magic Link**).

## 5. Mempromosikan Akun Admin CMS (Aman)

Pengguna tidak dapat mengubah peran (`role`) miliknya dari aplikasi karena dilindungi trigger `prevent_role_self_escalation`. Untuk memberikan akses `/admin` ke akun tertentu, jalankan di **Supabase SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'admin@email-anda.com'
);
```

## 6. Aturan XP & Gamifikasi Terpusat

| Aktivitas | Reward XP | Aturan Anti-Duplikasi |
| --- | --- | --- |
| Menyelesaikan Pelajaran | Sesuai `lessons.xp_reward` (20 XP pada materi bawaan) | 1x per pelajaran (`lesson:<user>:<lesson>`) |
| Menyelesaikan Modul Penuh | +50 XP bonus | 1x per modul (`module:<user>:<module>`) |
| Lulus kuis, minimal 70% | +10 XP | 1x per kuis |
| Kuis tanpa salah | +10 XP | 1x per kuis |
| Lulus tantangan harian | +30 XP | 1x per hari (WIB) |
| Lulus ujian praktik | +100 XP | 1x per kursus |
| Pembukaan Pencapaian | +20 s.d. +100 XP | 1x per kode pencapaian |

**Tingkat Level:**
- Level 1: **Pemula** (`0–99 XP`)
- Level 2: **Penjelajah** (`100–299 XP`)
- Level 3: **Pembelajar** (`300–599 XP`)
- Level 4: **Mahir** (`600–999 XP`)
- Level 5: **Penguasa Isyarat** (`1000+ XP`)

Nilai XP diatur di tabel `xp_rules` dan kolom `lessons.xp_reward`, bukan di kode.
