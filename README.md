# IsyaratIN

Tempat belajar bentuk tangan bahasa isyarat lewat tangan 3D, langkah singkat, dan latihan.

**Materi belum diverifikasi sebagai BISINDO.** Semua pose, langkah, dan soal adalah ilustrasi dan ditandai begitu di aplikasi. Modelnya satu tangan, sedangkan banyak isyarat BISINDO memakai dua tangan dan ekspresi wajah.

## Halaman

| Alamat | Isi |
|---|---|
| `/` | Halaman depan |
| `/dashboard` | Pelajaran berikutnya dan progres kursus |
| `/kursus`, `/kursus/[slug]` | Daftar kursus dan pelajarannya |
| `/belajar/[lessonId]` | Pelajaran, selangkah demi selangkah, ditutup latihan |
| `/kuis`, `/kuis/[pelajaran]`, `/kuis/semua` | Kuis per pelajaran atau campuran |
| `/praktik` | Kamera, **eksperimental**, tidak memengaruhi nilai atau XP: [docs/praktik-kamera.md](docs/praktik-kamera.md) |
| `/alfabet` | Bentuk huruf yang punya pose sendiri |
| `/profil`, `/leaderboard` | Akun, pencapaian, papan peringkat |
| `/admin` | Kelola kursus, khusus admin |

## Menjalankan

```bash
npm install
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npm run dev
```

Itu mode demo: tanpa akun, tanpa XP, progres tersimpan di browser. Untuk akun sungguhan, ikuti [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Pengujian

```bash
npm run typecheck
npm run lint
npm test            # aturan XP, kuis, dan materi di Postgres dalam memori
npm run test:e2e    # browser sungguhan; kebutuhannya ada di docs/praktik-kamera.md
```

## Mengubah materi

Materi berasal dari migration SQL. `src/lib/data/curriculum.json` dan `src/lib/server/quiz-bank.json` (mode demo) dibuat dari SQL itu. Setelah mengubah SQL, jalankan `npx vitest run -u`. Foto di `public/poses/` dibuat dari model 3D dengan `scripts/render-poses.mjs`.

## Dokumen

- [Arah desain](docs/DESIGN_DIRECTION.md)
- [Alur pengguna](docs/USER_FLOWS.md)
- [Audit produk](docs/PRODUCT_AUDIT.md), keadaan sebelum desain ulang
