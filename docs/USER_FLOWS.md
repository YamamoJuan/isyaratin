# Alur pengguna

## Navigasi

Lima tujuan, sama di semua perangkat. Desktop: bilah atas. Ponsel: bilah bawah.

| Menu | Halaman | Menjawab |
|---|---|---|
| Beranda | `/dashboard` | Apa yang saya lakukan sekarang? |
| Kursus | `/kursus` | Apa saja yang bisa dipelajari? |
| Latihan | `/kuis` | Seberapa ingat saya? |
| Peringkat | `/leaderboard` | Bagaimana dibanding yang lain? |
| Profil | `/profil` | Bagaimana perkembangan dan akun saya? |

Tidak di menu: alfabet (dari Kursus), kamera dan kartu (dari Latihan), admin (dari Profil, khusus admin).

## Pengguna baru

1. `/` : lihat tangan 3D, satu kalimat, satu tombol **Mulai belajar**.
2. Daftar (atau langsung masuk pada mode demo). Katalog dan peta belajar bisa dilihat dulu tanpa akun.
3. `/dashboard` : pelajaran pertama sudah dipilihkan. Tidak ada orientasi, tidak ada formulir "daftar kursus".
4. **Mulai** membuka pelajaran pertama.

## Pengguna kembali

`/dashboard` menampilkan level, runtun, dan target hari ini, lalu pelajaran berikutnya. Satu ketukan untuk melanjutkan. Di bawahnya: bab yang sedang dipelajari, tantangan harian, kartu untuk diulas, dan XP tujuh hari.

## Memilih kursus

`/kursus` -> `/kursus/[slug]` -> pelajaran. Membuka pelajaran sekaligus mendaftarkan pengguna ke kursusnya. Pelajaran terbuka berurutan;
membuka alamat yang terkunci menyebut pelajaran yang harus diselesaikan dulu. Kursus tanpa pelajaran tampil sebagai "Segera hadir" dan tidak bisa ditekan.

## Pelajaran (mode fokus)

1. **Lihat**: satu gagasan per langkah. Tangan di panggung, satu judul, satu atau dua kalimat. Tangan bisa diputar.
2. **Kartu**: ingat, balik, lalu pilih "Sudah paham" atau "Ulangi nanti". Tidak memberi XP.
3. **Latihan**: soal kuis dari pelajaran itu, dinilai server.
4. **Selesai**: hasil latihan, XP dan pencapaian jika ada, dan satu tombol ke pelajaran berikutnya.

Tombol tutup kembali ke kursus. Pelajaran dianggap selesai setelah latihannya dikerjakan, benar atau salah, tetapi ujian praktik
mensyaratkan nilai minimal 70% di setiap latihan.

## Menyelesaikan kursus

Semua pelajaran -> semua latihan lulus -> kuis akhir lulus -> **ujian praktik** (`/ujian/[slug]`). Hanya angka 1 sampai 5
yang bisa dinilai kamera. Kursus lain berhenti di status "Menunggu ujian praktik" dan tidak pernah dinyatakan selesai.

## Kuis (mode fokus)

1. `/kuis`: tantangan harian, kuis campuran, kartu, atau satu pelajaran. Skor terakhir terlihat.
2. Satu pertanyaan: pilih gambar, pilih arti, benar atau salah, isi jawaban, pasangkan, atau urutkan.
3. Pilih -> **Periksa** -> benar atau salah, jawaban yang benar, penjelasan pendek -> **Lanjut**. Ketiganya di tempat yang sama.
4. **Hasil**: jumlah benar, XP jika ada, dan soal yang salah beserta jawaban yang benar.

Kunci jawaban baru dikirim setelah soal itu dijawab. Kuis yang ditinggalkan tidak dihitung, dan menutupnya meminta konfirmasi.

## Praktik kamera

Dari Latihan. Tidak terhubung ke pelajaran, kuis, XP, atau runtun, karena modelnya masih eksperimental.

## Profil

Perkembangan (level, runtun, pencapaian), lalu nama dan preferensi, lalu keluar.

## Tanpa Supabase (mode demo)

Semua alur jalan. Progres disimpan di browser itu saja, tidak ada XP, dan satu baris kecil mengatakan demikian.
