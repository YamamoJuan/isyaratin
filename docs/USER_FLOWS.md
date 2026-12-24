# Alur pengguna

## Navigasi

Lima tujuan, sama di semua perangkat. Desktop: bilah atas. Ponsel: bilah bawah.

| Menu | Halaman | Menjawab |
|---|---|---|
| Belajar | `/dashboard` | Apa yang saya lakukan sekarang? |
| Kursus | `/kursus` | Apa saja yang bisa dipelajari? |
| Kuis | `/kuis` | Seberapa ingat saya? |
| Kamera | `/praktik` | Bagaimana kalau saya coba sendiri? |
| Profil | `/profil` | Bagaimana perkembangan dan akun saya? |

Tidak di menu: alfabet (dari Kursus), peringkat (dari Profil), admin (dari Profil, khusus admin).

## Pengguna baru

1. `/` : lihat tangan 3D, satu kalimat, satu tombol **Mulai belajar**.
2. Daftar (atau langsung masuk pada mode demo).
3. `/dashboard` : pelajaran pertama sudah dipilihkan. Tidak ada orientasi, tidak ada formulir "daftar kursus".
4. **Mulai** membuka pelajaran pertama.

## Pengguna kembali

`/dashboard` menampilkan pelajaran berikutnya di panggung. Satu ketukan untuk melanjutkan. Di bawahnya: daftar pelajaran kursus itu dan posisinya.

## Memilih kursus

`/kursus` -> `/kursus/[slug]` -> pelajaran. Membuka pelajaran sekaligus mendaftarkan pengguna ke kursusnya. Modul terkunci
menyebut modul yang harus diselesaikan dulu. Kursus tanpa pelajaran tampil sebagai "Segera hadir" dan tidak bisa ditekan.

## Pelajaran (mode fokus)

1. **Lihat**: satu gagasan per langkah. Tangan di panggung, satu judul, satu atau dua kalimat. Tangan bisa diputar.
2. **Latihan**: soal kuis dari pelajaran itu, dinilai server.
3. **Selesai**: apa yang dipelajari, XP jika ada, dan satu tombol ke pelajaran berikutnya.

Tombol tutup kembali ke kursus. Pelajaran dianggap selesai setelah latihannya dikerjakan, benar atau salah.

## Kuis (mode fokus)

1. `/kuis`: pilih "Semua bentuk" atau satu pelajaran. Skor terakhir terlihat.
2. Satu pertanyaan, empat gambar tangan.
3. Pilih -> **Periksa** -> benar atau salah, jawaban yang benar, penjelasan pendek -> **Lanjut**. Ketiganya di tempat yang sama.
4. **Hasil**: jumlah benar, XP jika ada, dan soal yang salah beserta jawaban yang benar.

Kunci jawaban baru dikirim setelah soal itu dijawab. Kuis yang ditinggalkan tidak dihitung.

## Praktik kamera

Dari menu. Tidak terhubung ke pelajaran, kuis, XP, atau runtun, karena modelnya masih eksperimental.

## Profil

Perkembangan (level, runtun, pencapaian), lalu nama dan preferensi, lalu keluar.

## Tanpa Supabase (mode demo)

Semua alur jalan. Progres disimpan di browser itu saja, tidak ada XP, dan satu baris kecil mengatakan demikian.
