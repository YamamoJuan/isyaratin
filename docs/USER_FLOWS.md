# Alur pengguna

## Navigasi

Empat menu dan profil, sama di semua perangkat. Desktop: bilah atas. Ponsel: bilah bawah. Profil selalu berupa avatar di kanan atas, juga di halaman muka. Tombol **Masuk** hanya tampil kalau belum masuk.

| Menu | Halaman | Menjawab |
|---|---|---|
| Beranda | `/dashboard` | Apa yang saya lakukan sekarang? |
| Kursus | `/kursus` | Apa saja yang bisa dipelajari? |
| Latihan | `/kuis` | Seberapa ingat saya? |
| Peringkat | `/leaderboard` | Bagaimana dibanding yang lain? |
| Avatar | `/profil` | Bagaimana perkembangan dan akun saya? |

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
membuka alamat yang terkunci menyebut pelajaran yang harus diselesaikan dulu. Kursus tanpa pelajaran yang terbuka tampil sebagai "Segera hadir" dan tidak bisa ditekan.

## Pelajaran (mode fokus)

Hanya tahap yang ada isinya yang muncul.

1. **Materi**: satu gagasan per langkah. Tangan di panggung, satu judul, satu atau dua kalimat. Tangan bisa diputar. Langkah
   yang hanya mengulang video dari kartu dilewati kalau setiap kartunya punya video.
2. **Kartu**: ingat, balik, lalu pilih "Sudah paham" atau "Ulangi nanti". Kartu kalimat tidak dibalik: videonya diputar YouTube, dan "Lihat artinya" membuka arti serta urutan katanya. Tidak memberi XP.
3. **Gerakan**: tirukan isyarat dari setiap kartu di depan kamera, dengan pemeriksaan yang sama seperti `/praktik`. Contoh videonya
   tetap terlihat. Isyarat yang dilewati muncul sekali lagi di akhir. "Lewati semua" langsung ke latihan, jadi pelajaran bisa
   selesai tanpa kamera. Tidak memberi XP dan tidak disimpan. Angka 1 sampai 5 dan sebagian besar huruf
   diperiksa otomatis. Huruf lain dan kalimat dibandingkan sendiri: "Sudah mirip" atau "Ulangi nanti".
4. **Latihan**: soal kuis dari pelajaran itu, dinilai server.
5. **Selesai**: hasil latihan, XP dan pencapaian jika ada, dan satu tombol ke pelajaran berikutnya.

Tombol tutup kembali ke kursus. Pelajaran dianggap selesai setelah latihannya dikerjakan, benar atau salah, tetapi kursus
baru selesai kalau nilai setiap latihannya minimal 70%.

## Paket abjad

Kursus `/kursus/abjad` berisi lima pelajaran: A–E, F–J, K–O, P–T, U–Z. Setiap paket: Kartu -> Gerakan -> Latihan. Paket berikutnya
terbuka setelah yang sebelumnya selesai. `/alfabet` tetap ada untuk mencari satu huruf, dan menautkan ke paketnya.

## Paket kata

Kursus `/kursus/kosakata-dasar` berisi empat paket, 17 kata dari video tim. Alurnya sama: Kartu -> Gerakan -> Latihan. Kamera memeriksa
gerakan Tolong, Terima kasih, Tidak, dan Mau. Kata lain dibandingkan sendiri.

## Paket kalimat

Belum dibuka: kedua kursusnya bertanda "Segera hadir" sampai ada rekaman tim (migration 016). Yang sudah disiapkan: empat paket
kalimat di kursus kosakata interaksi harian dan dua di kursus ekspresi. Alurnya sama: Kartu -> Gerakan -> Latihan. Kuisnya mengurutkan kata
seperti di video, memilih kalimat yang cocok, dan memasangkan kegunaan. Tanpa YouTube teksnya tetap tampil.

## Menyelesaikan kursus

Semua pelajaran -> semua latihan lulus -> kuis akhir lulus -> **ujian praktik** (`/ujian/[slug]`). Hanya angka 1 sampai 5
yang bisa dinilai kamera. Kursus lain yang punya ujian berhenti di status "Menunggu ujian praktik".

Kursus tanpa ujian praktik, seperti abjad, selesai setelah kuis akhirnya lulus. Kursus itu tidak memberi sertifikat.

## Kuis (mode fokus)

1. `/kuis`: tantangan harian, kuis campuran, kartu, atau paket kuis. Paket dikelompokkan per kursus: satu kuis per pelajaran, lalu
   kuis akhir. Setiap paket menunjukkan skor terakhir, sudah lulus atau belum, dan apa yang membukanya kalau terkunci.
2. Satu pertanyaan: pilih gambar, pilih arti, benar atau salah, isi jawaban, pasangkan, atau urutkan.
3. Pilih -> **Periksa** -> benar atau salah, jawaban yang benar, penjelasan pendek -> **Lanjut**. Ketiganya di tempat yang sama.
4. **Hasil**: jumlah benar, XP jika ada, dan soal yang salah beserta jawaban yang benar.

Kunci jawaban baru dikirim setelah soal itu dijawab. Kuis yang ditinggalkan tidak dihitung, dan menutupnya meminta konfirmasi.

## Praktik kamera

Dari Latihan, untuk angka 1 sampai 5. Tidak terhubung ke pelajaran, kuis, XP, atau runtun. Pemeriksaan yang sama dipakai di tahap Gerakan.

## Profil

Perkembangan (level, runtun, pencapaian), lalu nama dan preferensi, lalu keluar.

## Tanpa Supabase (mode demo)

Semua alur jalan. Progres disimpan di browser itu saja, tidak ada XP, dan satu baris kecil mengatakan demikian.
