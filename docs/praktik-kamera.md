# Praktik kamera: menjalankan demo lokal

Halaman `/praktik` merekam gerakan tangan lewat webcam dan mengirim titik koordinatnya ke model di repo `isyaratin-ml`.

```
Browser (webcam + MediaPipe)  ->  Next.js: POST /api/gesture/recognize  ->  src/lib/server/recognizer.ts
```

Video tidak pernah keluar dari browser. Hanya titik koordinat tangan yang dikirim, dan tidak ada yang disimpan.

## Menjalankan

Kebutuhan: Node.js 22. Pengenalan gerakan berjalan di dalam aplikasi, jadi tidak perlu layanan Python.

```bash
npm install
npm run dev
```

Buka <http://localhost:3000/praktik>. Pakai `localhost`, bukan alamat IP: browser hanya membuka kamera di `localhost` atau HTTPS.

Jika Supabase diatur di `.env.local`, halaman ini meminta login. Untuk mencoba tanpa akun, jalankan mode demo:

```bash
npm run demo
```

## Mencoba

1. Pilih target Angka 1 atau Angka 2.
2. Tekan **Nyalakan kamera** dan beri izin.
3. Tekan **Mulai**, lalu angkat satu tangan selama hitungan mundur.
4. Tahan bentuknya satu sampai dua detik, lalu tekan **Berhenti**. Rekaman berhenti sendiri setelah 10 detik.

| Hasil | Arti |
|---|---|
| `recognized` | Cukup mirip dengan salah satu contoh. Labelnya bisa berbeda dari target |
| `unknown` | Tidak cukup mirip dengan contoh mana pun |
| `insufficient_data` | Rekaman terlalu pendek, kamera terlalu lambat, atau tangan kurang terlihat |

## Environment variables

Salin `.env.example` ke `.env.local`.

| Nama | Dibaca | Isi |
|---|---|---|
| `ML_SERVICE_URL` | Server saja | Opsional. Kosong berarti aplikasi mengenali gerakan sendiri. Isi untuk memakai layanan Python dari `isyaratin-ml` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser dan server | Kosong berarti mode demo tanpa login |
| `NEXT_PUBLIC_SITE_URL` | Browser dan server | Alamat aplikasi |

## API: `POST /api/gesture/recognize`

Format input ada di `src/lib/gesture/contract.ts`, sama dengan kontrak `isyaratin-ml`. Batas: 600 frame, 10 detik, 4 MB, dua tangan.

| Status | `error` | Penyebab |
|---|---|---|
| 401 | `unauthorized` | Supabase aktif dan pengguna belum login |
| 413 | `too_large` | Body lebih dari 4 MB |
| 422 | `invalid_request` | Format salah |
| 502 | `ml_error` | Layanan ML gagal atau jawabannya tidak dikenal |
| 503 | `ml_unavailable` | Layanan ML tidak berjalan |
| 504 | `ml_timeout` | Tidak ada jawaban dalam 5 detik |

`GET` di alamat yang sama menjawab `{ "online": true }` jika pengenalan gerakan bisa dipakai.

Route ini tidak menulis XP, progres, atau nilai kuis.

## Memperbarui model

Setelah melatih model baru di `isyaratin-ml`, jalankan di folder itu:

```bash
.venv/bin/python scripts/export_app_model.py /path/ke/isyaratin/src/lib/server/gesture-model.json
```

`recognizer.ts` menghitung persis seperti `src/inference` di sana. Kalau cara menghitungnya berubah, ubah keduanya.

## Pengujian

```bash
npm run typecheck
npm run lint
npm test            # termasuk aturan XP di Postgres dalam memori
npm run test:e2e    # browser sungguhan, build produksi, dan model sungguhan
```

`test:e2e` membutuhkan ffmpeg, kartu grafis, dan browser (`npx playwright install chromium`, atau isi `CHROMIUM_PATH` dengan
Chromium yang sudah terpasang). Jika repo ML tidak berada di `../isyaratin-ml`, isi `ML_REPO`:

```bash
ML_REPO=/path/ke/isyaratin-ml CHROMIUM_PATH=/usr/bin/chromium-browser npm run test:e2e
```

Tes ini membuat klip webcam palsu dari rekaman di repo ML ke `e2e/.fixtures/`. Folder itu berisi gambar orang, jadi tidak
masuk Git. Build tes ada di `.next-e2e/`, terpisah dari `npm run dev`. Tes dengan akun memakai pengganti Supabase di
`e2e/supabase.ts`, dengan migration yang sebenarnya, dan tidak menyentuh proyek Supabase mana pun.

## Migration celah XP

`supabase/migrations/005_close_xp_loopholes.sql` harus diterapkan sebelum aplikasi dipakai umum. Isinya:

1. Pengguna tidak bisa lagi memanggil fungsi pemberi XP secara langsung.
2. Satu soal kuis memberi XP sekali per hari. Migration 006 mengubahnya menjadi sekali selamanya.
3. Pengguna tidak bisa lagi mengubah perannya sendiri menjadi admin.

Cara menguji dan menerapkan:

1. `npm test` menjalankan semua migration di Postgres dalam memori, lalu mencoba setiap celah.
2. Terapkan ke proyek Supabase **percobaan** lewat SQL Editor. Login sebagai pengguna biasa, lalu jalankan di konsol browser
   atau klien Supabase: `rpc('award_xp_internal', ...)` harus menjawab `permission denied`.
3. Terapkan juga 006 dan 007 (lihat [SUPABASE_SETUP.md](../SUPABASE_SETUP.md)), lalu selesaikan satu pelajaran. XP harus bertambah.
4. Buat cadangan database produksi, lalu terapkan file yang sama bersamaan dengan versi aplikasi ini. Data yang ada tidak diubah.

Periksa juga apakah celahnya pernah dipakai:

```sql
select id, full_name from public.profiles where role = 'admin';
select user_id, source_type, sum(amount) from public.xp_transactions group by 1, 2 order by 3 desc limit 20;
```

## Batasan model eksperimental

- Contohnya 17 klip dari **satu orang**, dan labelnya **belum diverifikasi** sebagai BISINDO.
- Model mengenal 8 label. Halaman ini hanya menawarkan Angka 1 dan Angka 2.
- Belum ada ukuran akurasi untuk orang lain. Tes otomatis memakai klip dari orang yang sama dengan contoh model, jadi tes itu
  membuktikan sambungannya bekerja, bukan akurasinya.
- Skor kemiripan bukan probabilitas. 0,5 adalah batas "tidak dikenali".
- Jangan dipakai untuk nilai kuis, XP, atau menyatakan gerakan benar atau salah.
- Tanpa akselerasi grafis (WebGL), deteksi tangan lambat dan di bawah 640x480 bisa gagal menemukan tangan.
