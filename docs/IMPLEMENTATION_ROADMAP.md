# Rencana implementasi

| Tahap | Isi | Status |
|---|---|---|
| 1. Fondasi | Token desain, halaman muka, dasbor, katalog, kursus, navigasi | Selesai |
| 2. Belajar | Kartu belajar, enam jenis soal, materi teori bersumber, ulasan kartu | Selesai |
| 3. Gamifikasi | XP terkonfigurasi, 5 level, runtun, target harian, tantangan harian, pencapaian, peringkat | Selesai |
| 4. Data | Migration 008 dan 009, syarat kelulusan di database, tes aturan | Selesai dan diuji di Postgres dalam memori. **Belum diterapkan ke proyek Supabase asli** |
| 5. Ujian kamera | Verifikasi gerakan di ujian praktik | Terakhir. Hanya kontrak, tabel, dan halamannya yang disiapkan |

## Berikutnya, berurutan

1. Cadangkan database, terapkan migration sampai 009 di proyek percobaan, lalu di proyek asli.
2. Putuskan materi rilis pertama dan cara memvalidasi label BISINDO, dan catat izin tampil penanda isyarat.
3. Ekspor klip per isyarat, unggah ke Supabase Storage, isi `video_url` pada kartu dan soal. Tampilan sudah memutarnya, dengan ulang dan gerak lambat.
4. Isi pelajaran yang bertanda "segera hadir" setelah materinya terverifikasi.
5. Uji dengan 3 sampai 5 calon pengguna, termasuk teman Tuli.
6. Tahap 5. Syarat mulai: ada pengenal gerakan yang diuji dengan orang di luar data latih.
