# Rencana implementasi

| Tahap | Isi | Status |
|---|---|---|
| 1. Fondasi | Token desain, halaman muka, dasbor, katalog, kursus, navigasi | Selesai |
| 2. Belajar | Kartu belajar, enam jenis soal, materi teori bersumber, ulasan kartu | Selesai |
| 3. Gamifikasi | XP terkonfigurasi, 5 level, runtun, target harian, tantangan harian, pencapaian, peringkat | Selesai |
| 4. Data | Migration 008 dan 009, syarat kelulusan di database, tes aturan | Selesai dan diuji di Postgres dalam memori |
| 5. Ujian kamera | Verifikasi gerakan di ujian praktik | Selesai untuk angka 1 sampai 5. Kursus sapaan menunggu contoh isyaratnya |

## Berikutnya, berurutan

1. Terapkan setiap migration baru sesuai [SUPABASE_SETUP.md](../SUPABASE_SETUP.md), lalu uji pendaftaran dan masuk dengan akun sungguhan.
2. Putuskan materi rilis pertama, dan catat izin tampil penanda isyarat.
3. Rekam sendiri kalimat untuk kursus kosakata interaksi harian dan ekspresi. Keduanya bertanda "Segera hadir" (migration 016) karena videonya milik Dan Hyuk di YouTube. Setelah alamat video di kartunya diganti, buka pelajarannya dengan `is_coming_soon = false`. Angka, huruf, dan 17 kata sudah memakai rekaman tim (migration 011, 013, dan 015).
4. Isi pelajaran yang bertanda "segera hadir" setelah materinya siap.
5. Uji dengan 3 sampai 5 calon pengguna, termasuk teman Tuli.
6. Tahap 5. Syarat mulai: ada pengenal gerakan yang diuji dengan orang di luar data latih.
