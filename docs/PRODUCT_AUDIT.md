# Audit produk

Kondisi pada commit `deee0a1`, sebelum desain ulang.

## Yang sudah ada

- Skema Supabase lengkap: jalur, kursus, modul, pelajaran, blok isi, kuis, progres, XP, runtun, pencapaian, RLS.
- Login email, magic link, reset kata sandi. Panel admin untuk membuat dan menerbitkan kursus.
- Model tangan 3D dengan 24 pose, dan `/praktik` dengan model eksperimental.

## Yang palsu atau putus

| Temuan | Tingkat |
|---|---|
| Kuis: jawaban dinilai di browser, kunci ikut terkirim, hasil tidak pernah disimpan | Tinggi |
| Mode pratinjau menampilkan orang rekaan: "Nadia", 640 XP, 7 hari beruntun, satu pelajaran sudah selesai | Tinggi |
| Pelajaran "Halo" selalu tampil selesai, juga untuk pengguna yang login | Tinggi |
| Jika database gagal, aplikasi diam-diam menampilkan data bawaan | Tinggi |
| "Tantangan harian" memberi 35 XP untuk satu klik, tanpa tantangan | Tinggi |
| Bagian kamera di halaman muka adalah gambar dengan skor karangan 94% dan 91% | Sedang |
| Daftar pelajaran di layar belajar tidak mengikuti kursus. Alamat pelajaran yang salah membuka pelajaran pertama | Sedang |
| Langkah gerakan ada di kode, tidak di database, jadi admin tidak bisa mengubahnya | Sedang |
| Target menit harian dan bio disimpan tetapi tidak dipakai di mana pun | Rendah |

## Keamanan data

Selain yang ditutup migration 005:

- Pengguna bisa menulis `lesson_progress` dan `course_enrollments` sendiri, lalu mendapat XP pencapaian dari progres palsu.
- `quiz_options.is_correct` bisa dibaca semua pengguna.
- `complete_daily_challenge_secure` memberi XP tanpa syarat.
- Modul terkunci hanya dikunci di tampilan.

## Masalah pengalaman

- Enam menu, dan "Kuis" tidak terhubung ke pelajaran.
- Dasbor setinggi 2.490 px dan 432 kata. Tindakan utama ada di bawah empat statistik.
- Pelajaran setinggi 2.583 px dengan 398 kata, semuanya tampil sekaligus.
- Pilihan jawaban kuis berupa teks yang menjelaskan bentuk tangan. Gambarnya hanya satu dan ada di samping.
- Hampir semua halaman memakai resep yang sama: kartu di dalam kartu, label kapital kecil, judul besar, subjudul.

## Kendala

- **Tidak ada satu pun materi yang terverifikasi sebagai BISINDO.** Kursus, pose, dan soal ditandai `is_illustrative_placeholder`.
- Model 3D hanya satu tangan dan diam. Alfabet BISINDO memakai dua tangan.
- Isi baru sedikit: 5 pelajaran di 2 kursus. Dua kursus dan satu jalur masih kosong.
- Pose "Angka 3" di aplikasi berbeda dari rekaman di dataset ML. Mana yang benar belum diketahui.

## Urutan kerja

1. Token warna, huruf, dan komponen dasar.
2. Migration: tutup penulisan progres, sembunyikan kunci, kuis bertahap yang dinilai server.
3. Satu sumber data belajar untuk semua halaman.
4. Navigasi, dasbor, kursus.
5. Pelajaran dan kuis dalam mode fokus.
6. Profil, halaman muka, masuk, admin, alfabet, praktik.
7. Uji alur penuh, aksesibilitas, dan ponsel.
