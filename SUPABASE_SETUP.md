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
```

> **Keamanan:** Jangan pernah memasukkan `SUPABASE_SERVICE_ROLE_KEY` ke variabel `NEXT_PUBLIC_*` atau kode browser.

## 2. Jalankan Migrasi SQL Secara Berurutan

Buka **Supabase Dashboard → SQL Editor** dan jalankan keempat file berikut secara berurutan:

1. `supabase/migrations/001_initial_schema.sql` — Membuat seluruh tabel LMS, profil, progres, kuis, XP ledger, streak, pencapaian, serta trigger inisialisasi profil & pencegahan eskalasi peran.
2. `supabase/migrations/002_rls_policies.sql` — Mengaktifkan Row Level Security (RLS) di seluruh 17 tabel dan fungsi `get_leaderboard` yang privasi-aman.
3. `supabase/migrations/003_gamification_rpc.sql` — Membuat fungsi transaksional `complete_lesson_secure`, `submit_quiz_attempt_secure`, dan `complete_daily_challenge_secure` (validasi XP & streak di sisi database).
4. `supabase/migrations/004_seed_illustrative_lms.sql` — Mengisi 5 jalur pembelajaran, kursus, modul, pelajaran multi-konten, kuis, dan pencapaian (seluruhnya ditandai `is_illustrative_placeholder = true`).
5. `supabase/migrations/005_close_xp_loopholes.sql` — Menutup celah XP dan eskalasi peran. Cara menguji: [docs/praktik-kamera.md](docs/praktik-kamera.md#migration-celah-xp).

## 3. Pengaturan Autentikasi di Supabase

Di **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000`
- **Additional Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`

Di **Authentication → Providers → Email**:
- Pastikan **Email** aktif (mendukung **Email + Kata Sandi**, **Konfirmasi Email**, dan **Magic Link**).

## 4. Mempromosikan Akun Admin CMS (Aman)

Pengguna tidak dapat mengubah peran (`role`) miliknya dari aplikasi karena dilindungi trigger `prevent_role_self_escalation`. Untuk memberikan akses `/admin` ke akun tertentu, jalankan di **Supabase SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'admin@email-anda.com'
);
```

## 5. Aturan XP & Gamifikasi Terpusat

| Aktivitas | Reward XP | Aturan Anti-Duplikasi |
| --- | --- | --- |
| Menyelesaikan Pelajaran | Sesuai `lessons.xp_reward` (default 40–60 XP) | 1x per pelajaran (`lesson:<user>:<lesson>`) |
| Menyelesaikan Modul Penuh | +50 XP bonus | 1x per modul (`module:<user>:<module>`) |
| Kuis Visual | +25 XP per jawaban benar | Maks. 1x per hari per kuis |
| Tantangan Harian | +35 XP | Maks. 1x per hari lokal (`profiles.timezone`) |
| Pembukaan Pencapaian | +20 s.d. +100 XP | 1x per kode pencapaian |

**Tingkat Level:**
- Level 1: **Pemula** (`0–149 XP`)
- Level 2: **Penjelajah** (`150–399 XP`)
- Level 3: **Komunikator** (`400–799 XP`)
- Level 4: **Mahir** (`800+ XP`)
