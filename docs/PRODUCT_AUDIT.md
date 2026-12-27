# Audit produk

27 Desember 2026, branch `desain-produk` pada `e7ee2c6`, sebelum milestone "platform belajar". Audit lama ada di riwayat git. Selisih terhadap proposal: [PROPOSAL_ALIGNMENT_AUDIT.md](PROPOSAL_ALIGNMENT_AUDIT.md).

Dasar: seluruh migration, data layer, komponen, dan tes dibaca; typecheck, lint, dan 100 tes unit dijalankan dan lulus. Proyek Supabase yang asli **tidak dibuka**, jadi migration mana yang sudah diterapkan di sana tidak diketahui.

## Tumpukan

Next.js 15 (App Router), React 19, TypeScript, Tailwind 3, Supabase (auth, Postgres, RLS, RPC), Three.js, MediaPipe. Tes: Vitest dengan Postgres dalam memori (PGlite), Playwright. Cocok untuk produk ini, tidak ada alasan migrasi.

## 1. Sudah berfungsi

- Daftar, masuk, magic link, lupa kata sandi, keluar, sesi, rute terlindungi, pembuatan profil otomatis.
- RLS di 17 tabel. Progres, XP, runtun, dan pencapaian hanya ditulis fungsi database.
- Kuis dinilai server, kunci baru dikirim setelah menjawab, XP tidak bisa ganda.
- Pelajaran selangkah demi selangkah, modul terkunci ditolak di database.
- Mode demo tanpa Supabase, progres di browser, tanpa XP.
- `/praktik`: MediaPipe dan layanan ML eksperimental.

## 2. Baru sebagian

| Bagian | Kekurangan |
|---|---|
| Kuis | Satu jenis soal: kata ke empat gambar |
| Dasbor | Pelajaran berikutnya saja. Tanpa XP, level, target, aktivitas |
| Katalog | Tanpa pencarian, saringan, kategori, tingkat |
| Kunci pelajaran | Antar modul saja. Dalam satu modul urutan bisa dilompati |
| Target harian | Kolom `daily_goal_minutes` ada, tidak dipakai |
| Total XP | Dijumlahkan di browser. Supabase membatasi 1000 baris, jadi totalnya salah untuk pengguna lama |

## 3. Prototipe

- Model pengenal gerakan: 8 label tak terverifikasi, 17 klip, satu orang. Bukan alat penilai.
- Semua pose 3D: satu tangan, diam, belum diverifikasi sebagai BISINDO.

## 4. Belum ada

Kartu belajar, tantangan harian (yang lama memberi XP untuk satu klik dan sudah dicabut), peta perjalanan, kuis akhir, ujian praktik, sertifikat, materi teori bersumber, video isyarat.

**Temuan terpenting:** kursus dinyatakan selesai begitu semua pelajaran dibuka dan latihannya dikerjakan, *benar atau salah*. Itu bertentangan dengan syarat kelulusan.

## 5. Dipakai ulang

Skema dan RPC (diperluas), `LearningContext`, `FocusShell`, `Stage`, `HandScene`, semua form auth, tes PGlite, tiruan Supabase untuk Playwright.

## 6. Dirapikan

Penilaian kuis (jawaban umum, bukan hanya satu pilihan), aturan kunci pelajaran, token warna, dasbor, katalog, kursus, halaman muka, profil.

## 7. Jangan disentuh dulu

`src/lib/gesture/*`, `/praktik`, `/api/gesture/recognize`, `public/models`, `public/mediapipe`, dan repo `isyaratin-ml`.
