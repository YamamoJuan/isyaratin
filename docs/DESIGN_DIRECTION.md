# Arah desain IsyaratIN

## Gagasan utama: latar polos, tangan jelas

Juru isyarat berdiri di depan latar polos yang kontras supaya tangannya mudah dibaca. IsyaratIN memakai aturan yang sama:

- **Kuning berarti tangan.** Semua gambar tangan berdiri di atas *panggung* kuning. Di luar itu kuning hanya dipakai pada satu tombol di atas bidang hijau dan pada langkah "Kuasai" di halaman muka.
- **Hijau tua berarti tindakan.** Tombol utama, tautan, dan progres.
- **Biru berarti pilihan aktif** pada soal, supaya tidak tertukar dengan hijau untuk jawaban benar. Jari aktif pada model juga biru.
- **Oranye, limau, dan lavender memberi semangat**: runtun, XP, pencapaian, dan pembeda bab. Selalu sebagai bidang datar dengan teks gelap.

Tidak ada gambar tangan di luar panggung, dan tidak ada panggung tanpa tangan.

Kalimat utama situs: **satu isyarat setiap hari**.

## Prinsip

1. **Satu layar, satu tindakan utama.** Hanya satu tombol hijau per layar.
2. **Tunjukkan, jangan jelaskan.** Kalau gambar sudah menjawab, teksnya dihapus.
3. **Angka hanya kalau membantu memutuskan.** XP, level, runtun, dan target ada di beranda dan layar selesai, tidak di tengah pelajaran.
4. **Jujur.** Materi yang belum diverifikasi ditandai di tempatnya. Tidak ada angka contoh yang tampak seperti data asli.
5. **Tidak ada layar buntu.** Setiap keadaan (kosong, gagal, selesai) punya satu langkah berikutnya.

## Warna

Didefinisikan di `tailwind.config.ts`. Pakai nama peran, jangan kode hex.

| Token | Nilai | Peran |
|---|---|---|
| `paper` | `#FBF8F2` | Latar halaman |
| `card` | `#FFFFFF` | Kartu, input, dan bilah menu |
| `mist` | `#F2EEE4` | Bidang sekunder: jalur progres, tombol pasif, keadaan kosong |
| `line` | `#E3DDCF` | Garis pemisah dan tepi input |
| `ink` | `#17211D` | Teks utama |
| `ink-soft` | `#56605A` | Teks pendukung |
| `stage` | `#FFC83D` | Latar tangan |
| `primary` / `primary-dark` / `primary-soft` | `#0B6B4F` / `#07493A` / `#DFF1E8` | Tindakan dan progres |
| `accent` / `accent-soft` | `#2B4BE0` / `#E6EBFF` | Pilihan aktif, fokus papan ketik |
| `tangerine`, `lime`, `lavender` (dan `-soft`) | `#FF8A3D`, `#C6E94F`, `#B7A4F5` | Runtun, XP, pencapaian, bab |
| `good` / `good-soft` | `#17764A` / `#E3F5EB` | Jawaban benar, selesai |
| `bad` / `bad-soft` | `#B9301A` / `#FDEBE7` | Jawaban salah, galat |

Benar dan salah selalu disertai ikon dan kata, tidak hanya warna.

## Huruf

Satu keluarga: **Plus Jakarta Sans** (dibuat untuk identitas kota Jakarta). Hierarki dari ukuran dan ketebalan, bukan jenis huruf.

| Kelas | Ukuran / tinggi baris | Pakai |
|---|---|---|
| `text-display` | 40/44, 800 | Halaman muka, pelajaran berikutnya, layar selesai |
| `text-title` | 28/34, 800 | Judul halaman, satu per layar |
| `text-heading` | 20/28, 700 | Judul bagian |
| `text-base` | 16/24 | Isi |
| `text-sm` | 14/20 | Pendukung. Ini ukuran terkecil |

Tidak ada huruf kapital semua, huruf mono, atau label kecil di atas judul.

## Ruang dan tata letak

- Kelipatan 4. Antar bagian `48`, antar blok `24`, dalam blok `12`-`16`.
- Lebar isi: `max-w-5xl` untuk halaman, `max-w-xl` untuk formulir.
- `Card` mengelompokkan satu topik di atas latar hangat. Tidak ada kartu di dalam kartu, kecuali peta belajar di beranda.
- Sudut: `rounded-xl` (12) untuk tombol, input, dan pilihan; `rounded-3xl` (24) untuk panggung dan kartu. Satu bayangan halus: `shadow-card`.
- Dirancang mulai dari lebar 360.

## Komponen (`src/components/ui/`)

| Komponen | Perilaku |
|---|---|
| `Button` / `ButtonLink` | `primary`, `secondary`, `quiet`. Tinggi 48. `busy` menonaktifkan dan menampilkan pemutar |
| `Stage` | Panggung kuning. Isinya `HandImage`, `HandScene`, atau video isyarat |
| `HandImage` | Foto pose dari model 3D (`public/poses/`). `alt` menjelaskan bentuk jari, bukan artinya |
| `ProgressBar` | Garis 12 px dengan label untuk pembaca layar |
| `Notice` | Satu kalimat: `info`, `bad`, `good` |
| `Message` | Pengganti isi halaman: kosong, gagal, tidak ditemukan. Selalu ada tindakan |
| `Card`, `Skeleton` | Kartu putih; bentuk halaman selama data dimuat |
| `SignMedia` | Video isyarat dengan ulang dan gerak lambat kalau ada, selain itu `HandImage` |
| `Celebration` | Konfeti, XP yang berhitung naik, dan pencapaian baru di layar selesai |
| `Unverified` | Penanda "Ilustrasi, belum diverifikasi" |

## Interaksi

- Halaman belajar dan kuis adalah **mode fokus**: tanpa menu, hanya tombol tutup, progres, dan satu tombol lanjut di posisi yang sama.
- Di ponsel, tombol utama menempel di bawah layar, dalam jangkauan jempol.
- Umpan balik muncul di tempat tindakan terjadi. Toast hanya untuk hal yang terjadi di luar layar.
- Gerak menandai perubahan keadaan (progres, kartu berbalik, soal berganti) atau pencapaian. Semuanya CSS dan mati saat `prefers-reduced-motion`.
- Model 3D dimuat hanya saat pengguna perlu memutar tangan. Selain itu dipakai foto pose.

## Aksesibilitas

Banyak pengguna adalah orang Tuli atau orang yang belajar bersama mereka.

- **Tidak ada informasi yang hanya lewat suara.** Aplikasi ini tidak memakai suara.
- Kalimat pendek dan kata umum. Bahasa Indonesia tertulis bisa menjadi bahasa kedua bagi pengguna Tuli.
- Kontras teks minimal 4,5:1, target sentuh minimal 44 px, fokus terlihat jelas.
- Semua alur selesai hanya dengan papan ketik. Fokus pindah ke judul saat langkah berganti.
- Perubahan hasil dibacakan lewat `role="status"`.

## Jangan

- Kartu di dalam kartu, gradien, kaca buram, bentuk hias.
- Ikon tanpa arti, lencana, label kecil huruf kapital, subjudul yang mengulang judul.
- Angka, nama, atau keadaan "selesai" palsu.
- Menyebut bentuk dari model 3D sebagai isyarat BISINDO yang benar.
