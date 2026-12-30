# IsyaratIN

Belajar BISINDO, satu isyarat setiap hari: pelajaran singkat, kartu, kuis, dan progres.

Model 3D-nya satu tangan, sedangkan banyak isyarat BISINDO memakai dua tangan dan ekspresi wajah.

## Halaman

| Alamat | Isi |
|---|---|
| `/` | Halaman depan |
| `/dashboard` | Pelajaran berikutnya, level, runtun, target dan tantangan harian |
| `/kursus`, `/kursus/[slug]` | Katalog dan peta belajar, bisa dilihat tanpa akun |
| `/belajar/[lessonId]` | Pelajaran: materi, kartu, tirukan gerakannya di depan kamera (bisa dilewati), lalu latihan |
| `/kartu` | Ulas kartu dari pelajaran yang selesai |
| `/kuis`, `/kuis/[pelajaran]`, `/kuis/semua`, `/kuis/harian`, `/kuis/akhir-[kursus]` | Paket kuis per kursus, campuran, tantangan harian, kuis akhir |
| `/ujian/[slug]` | Syarat dan status ujian praktik. Kursus angka dinilai lewat kamera setelah migrasi 012 dan `SUPABASE_SERVICE_ROLE_KEY` terpasang; kursus lain belum bisa diambil |
| `/praktik` | Kamera, **eksperimental**, tidak memengaruhi nilai atau XP: [docs/praktik-kamera.md](docs/praktik-kamera.md) |
| `/alfabet` | Video huruf A sampai Z |
| `/profil`, `/leaderboard` | Akun, pencapaian, papan peringkat |
| `/admin` | Kelola kursus, khusus admin |

## Menjalankan

```bash
npm install
npm run demo
```

Buka <http://localhost:3000>. Itu mode demo: tanpa akun, tanpa XP, progres tersimpan di browser, dan `.env.local` diabaikan. Port lain: `npm run demo -- -p 3005`.

`npm run dev` memakai proyek Supabase di `.env.local`. Kalau muncul **"Database belum diperbarui"**, migration di proyek itu belum lengkap: ikuti [bagian 3 di SUPABASE_SETUP.md](SUPABASE_SETUP.md#3-memperbarui-database-yang-sudah-dipakai).

## Pengujian

```bash
npm run typecheck
npm run lint
npm test            # aturan XP, kuis, dan materi di Postgres dalam memori
npm run test:e2e    # browser sungguhan; kebutuhannya ada di docs/praktik-kamera.md
```

## Mengubah materi

Materi berasal dari migration SQL. `src/lib/data/curriculum.json` dan `src/lib/server/quiz-bank.json` (mode demo) dibuat dari SQL itu. Setelah mengubah SQL, jalankan `npx vitest run -u`. Foto di `public/poses/` dibuat dari model 3D dengan `scripts/render-poses.mjs`.

## Video isyarat

Ada di `public/videos/`, dua file per isyarat: `angka_1.av1.mp4` (AV1, kecil) dan `angka_1.mp4` (H.264, cadangan untuk browser lama). Dibuat di repo `isyaratin-ml` dengan `scripts/export_app_videos.py`, yang juga memburamkan latar. Kalau filenya tidak ada, aplikasi menampilkan ilustrasi.

Dua kursus kalimat bertanda "Segera hadir" sampai ada rekaman tim (migration 016). Materinya masih memakai YouTube: [part 1](https://www.youtube.com/watch?v=NaafQwd0XEY) dan [part 2](https://www.youtube.com/watch?v=pgyXPdeucQc) dari "Kalimat Sehari-hari dalam BISINDO" oleh Dan Hyuk. Jangan salin videonya ke repo ini.

## Dokumen

- [Arah desain](docs/DESIGN_DIRECTION.md)
- [Alur pengguna](docs/USER_FLOWS.md)
- [Audit produk](docs/PRODUCT_AUDIT.md)
- [Rencana implementasi](docs/IMPLEMENTATION_ROADMAP.md)
- [Keputusan teknis](docs/TECHNICAL_DECISIONS.md)
- [Tech stack](docs/TECH_STACK.md)

## Lisensi

Kode dan dokumentasi: [MIT](LICENSE). Pengecualiannya:

- **Video di `public/videos/`** menampilkan penanda isyarat sungguhan dan tidak termasuk lisensi MIT. Semua hak dilindungi: minta izin tim dulu sebelum memakai ulang, mengubah, atau menjadikannya data latih.
- **`public/models/hand_landmarker.task`** adalah model MediaPipe dari Google, berlisensi [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).
- **Video YouTube** yang diputar di aplikasi tetap milik pembuatnya.
