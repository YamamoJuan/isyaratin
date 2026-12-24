# IsyaratIN

Platform pembelajaran Bahasa Isyarat Indonesia (**BISINDO**) berbasis visual 3D interaktif yang dirancang dengan pendekatan editorial modern, aksesibel, dan inklusif.

## Pengalaman yang Tersedia

- **Beranda (`/`)** — Hero editorial dengan model tangan 3D interaktif, narasi pentingnya BISINDO, alur belajar 3 langkah, pratinjau materi 3D langsung, prototipe antarmuka latihan kamera, dan ajakan memulai.
- **Dasbor Belajar (`/dashboard`)** — Ruang belajar pribadi dengan progres, level, XP, runtun belajar harian, jalur pembelajaran terstruktur, tantangan hari ini dengan 3D interaktif, dan pencapaian.
- **Sesi Pelajaran (`/belajar/[lessonId]`)** — Antarmuka belajar fokus dengan visualisasi tangan 3D sebagai pusat perhatian, kontrol sudut kamera (3/4, Depan, Samping, Atas), toggle anotasi & titik sendi, langkah gerakan, dan catatan budaya BISINDO.
- **Kuis Interaktif (`/kuis`)** — Latihan pilihan ganda visual dengan pratinjau 3D real-time, umpan balik langsung, penjelasan, dan perolehan XP.
- **Praktik Kamera (`/praktik`)** — Pengenalan Angka 1 dan Angka 2 lewat webcam dengan model **eksperimental**, tanpa XP atau nilai. Cara menjalankan: [docs/praktik-kamera.md](docs/praktik-kamera.md).
- **Alfabet A–Z (`/alfabet`)** — Eksplorasi alfabet A–Z dengan grid interaktif, navigasi papan ketik (`←` / `→`), dan transisi pose tangan 3D secara langsung.

## Menjalankan Proyek Secara Lokal

```bash
npm install
npm run dev
```

Lalu buka `http://localhost:3000`.

## Catatan Kurasi & Transparansi

- Prototipe ini berfokus penuh pada pengalaman frontend (UI/UX, interaksi, dan 3D) menggunakan data tiruan di sisi klien.
- Pose tangan tunggal 3D pada rilis ini bersifat **placeholder ilustratif** dan tidak diklaim sebagai referensi BISINDO terverifikasi. Dalam BISINDO autentik, banyak huruf dan kosakata melibatkan dua tangan serta ekspresi wajah.
- Tampilan latihan kamera di halaman beranda adalah gambar simulasi. Pengenalan yang sungguhan ada di `/praktik`.
