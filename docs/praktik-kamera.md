# Praktik kamera: menjalankan demo lokal

Halaman `/praktik` membaca bentuk jari lewat webcam dan langsung memberi koreksi. Tidak ada tombol mulai atau berhenti.

```
Webcam -> MediaPipe (handCamera.ts) -> judgeShape (handshape.ts) -> signTracker (recording.ts) -> SignCamera.tsx
```

Semuanya berjalan di browser. Video dan titik tangan tidak dikirim dan tidak disimpan. Tahap **Gerakan** di pelajaran angka dan paket
abjad (`GestureStage.tsx`) memakai alur yang sama. Empat kata di kursus Kosakata dasar diperiksa gerakannya oleh `motionTracker`.

## Menjalankan

Kebutuhan: Node.js 22. Tidak perlu layanan Python.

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

1. Pilih Angka 1 sampai 5.
2. Tekan **Nyalakan kamera** dan beri izin.
3. Angkat satu tangan dan tirukan bentuknya. Tahan satu detik saat muncul "Pas, tahan!".
4. Tekan **Lanjut ke Angka 2**, atau **Ulangi**. Kamera tetap menyala.

| Keadaan | Yang tampil |
|---|---|
| `none` | "Angkat tanganmu" |
| `unclear` | Tangan terlihat tapi belum bisa dibaca, dengan petunjuknya |
| `wrong` | Satu jari yang perlu diperbaiki, paling banyak ditambah satu lagi |
| `correct` | "Pas, tahan!", dengan garis kemajuan |
| `done` | "Berhasil!" |

`signTracker` memakai suara terbanyak dari 0,4 detik terakhir (paling sedikit tiga gambar), jadi teksnya tidak berkedip dan satu
gambar yang salah baca tidak mengulang hitungan. Lama menahan dihitung dari waktu (`HOLD_MS`), bukan jumlah gambar, jadi
perangkat lambat juga bisa berhasil.

## Environment variables

Salin `.env.example` ke `.env.local`.

| Nama | Dibaca | Isi |
|---|---|---|
| `ML_SERVICE_URL` | Server saja | Opsional. Kosong berarti aplikasi mengenali gerakan sendiri. Isi untuk memakai layanan Python dari `isyaratin-ml` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser dan server | Kosong berarti mode demo tanpa login |
| `NEXT_PUBLIC_SITE_URL` | Browser dan server | Alamat aplikasi |

## API: `POST /api/gesture/recognize`

`/praktik` tidak memakai API ini lagi. Model pengenal 8 label tetap tersedia di sini untuk dipakai nanti.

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
npm run test:e2e    # browser sungguhan dan build produksi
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

## Batasan

- Yang diperiksa hanya bentuk jari untuk Angka 1 sampai 5, bukan gerakan, arah telapak, atau ekspresi wajah.
- Bentuknya mengikuti video tim dan **belum diverifikasi** oleh guru BISINDO.
- Tes otomatis memakai rekaman dari **satu orang**, orang yang sama dengan video contoh. Belum ada ukuran akurasi untuk orang lain.
- Praktik tidak memberi XP.
- Model di `POST /api/gesture/recognize` dibuat dari 17 klip orang yang sama. Skor kemiripannya bukan probabilitas.
- Tanpa akselerasi grafis (WebGL), deteksi tangan lambat dan di bawah 640x480 bisa gagal menemukan tangan.
