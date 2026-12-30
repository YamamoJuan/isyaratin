# Keputusan teknis

**T-01 Tetap di arsitektur yang ada.** Next.js dan Supabase dengan fungsi `security definer`. Aturan nilai dan hadiah hanya di Postgres, browser tidak pernah mengirim XP atau skor.

**T-02 Satu fungsi jawab untuk semua jenis soal.** `answer_quiz_secure(attempt, question, answer jsonb)`:

| Jenis | Bentuk `answer` |
|---|---|
| `sign_choice`, `meaning_choice`, `true_false` | id pilihan |
| `fill_blank` | teks |
| `matching` | `{ id pilihan: label }` |
| `ordering` | daftar id berurutan |

Soal gambar dan soal video adalah jenis yang sama: jika `video_url` terisi, video diputar, jika tidak, gambar tampil. `quiz_options` tidak bisa dibaca langsung sama sekali, karena urutan dan labelnya sudah merupakan kunci.

**T-03 Kursus selesai hanya lewat ujian praktik.** `course_completed = semua pelajaran && semua latihan dan kuis akhir lulus (70) && ujian praktik lulus`. Ditegakkan tiga kali di database: `start_assessment_secure` memeriksa syarat, `record_assessment_result` hanya untuk `service_role`, dan trigger pada `course_enrollments` menolak status `completed` tanpa hasil ujian yang lulus. Baris lama yang sudah `completed` tidak diubah.

Kursus tanpa baris di `practical_assessments` (abjad) tampil selesai kalau semua pelajaran, latihan, dan kuis akhirnya lulus. Itu dihitung di `courseStatus`. Di database pendaftarannya tetap `active`: tidak ada sertifikat, XP ujian, atau pencapaian kursus.

**T-04 Deteksi tangan bukan bukti isyarat benar.** `record_assessment_result` menghitung skor dari `verified` per isyarat dan menolak hasil tanpa isyarat yang diwajibkan. Selama `integration_status = 'pending'`, percobaan ujian tidak bisa dibuat. Migration 012 membuka hanya ujian yang isinya tepat angka 1 sampai 5. Ujian kursus pertama (Halo, Terima kasih, Belajar, Baik) tetap `pending`, karena belum ada pemeriksa dan contoh acuannya.

**T-05 Ujian praktik lewat kamera.** Alurnya:

1. `start_assessment_secure` membuat percobaan dengan sesi pengguna.
2. `SignCamera` mendeteksi tangan, mengoreksi jari, dan memberi gambar-gambar saat isyarat ditahan. Yang dikirim hanya titik tangan, bukan video.
3. `POST /api/assessment` memeriksa bahwa percobaan itu milik pengguna dan masih berjalan, mengambil daftar isyarat dari database, lalu menilai ulang setiap gambar dengan `judgeShape` (`src/lib/assessment/judge.ts`). Isyarat diterima kalau ditahan minimal 0,9 detik, ada minimal 3 gambar, dan dua pertiga gambarnya benar.
4. Server mencatat hasil dengan `record_assessment_result` memakai `SUPABASE_SERVICE_ROLE_KEY`. Tanpa kunci itu ujian tampil "belum tersedia".

Kalau jaringan putus, gambarnya tetap ada di halaman dan bisa dikirim lagi. Permintaan yang sama untuk percobaan yang sudah dinilai hanya mengembalikan hasil yang tersimpan.

**Batasnya:** titik tangan berasal dari browser pengguna. Penilaian ulang menolak halaman yang diubah atau data yang salah, tetapi orang yang berniat curang masih bisa menulis titik tangan palsu yang benar bentuknya. Ini bukan pengawasan ujian. Yang diperiksa hanya bentuk jari, bukan keabsahannya sebagai BISINDO.

**T-05a Tahap Gerakan berasal dari kartu.** `cameraSign` (`src/lib/lessonFlow.ts`) membaca isyarat dari nama file video kartu: `/videos/huruf_a.mp4` menjadi `HURUF_A`. Kalau `isShapeLabel` menerimanya, kamera memeriksa jarinya. Kalau tidak, seperti beberapa huruf dan semua kalimat, kamera hanya menjadi cermin: pengguna membandingkan sendiri, dan layarnya mengatakan itu. Tidak ada kolom baru di database.

Empat kata diperiksa lewat gerakannya: `motionTracker` (`recording.ts`) mencari isyarat itu di 8 detik terakhir dengan `judgeMotion` (`motion.ts`), dibandingkan dengan contoh di `wordMotions.json`. Contohnya dari satu penanda isyarat. Tiga belas kata lain hanya cermin, karena di rekaman tim sendiri isyaratnya sering terlewat atau tertukar. Titik wajah dan badan tidak dibaca, jadi gerakan yang sama di dagu dan di dada tampak sama.

**T-05b Video YouTube hanya diputar, tidak disalin.** Sejak migration 016 pelajarannya ditutup sampai ada rekaman tim. Kalimat sehari-hari memakai dua video Dan Hyuk berlisensi standar YouTube. Video, gambar, suara, dan titik tangannya tidak boleh masuk repo. `youTubeClip` (`src/lib/signVideo.ts`) hanya menerima alamat `https://www.youtube-nocookie.com/embed/ID?start=N&end=N&rel=0` dari video yang terdaftar di sana, dan pemutarnya selalu menampilkan nama pembuat serta tautan ke video aslinya. Alamat lain selain `/videos/nama.mp4` dianggap tidak ada. Kalau YouTube tidak bisa dibuka, kalimat, arti, dan urutan katanya tetap tampil dan pelajaran tetap bisa selesai. Kalimatnya tertulis di dalam gambar video, jadi kuis tidak memutar videonya.

**T-06 Waktu selalu Asia/Jakarta.** Runtun, target, tantangan, dan grafik memakai hari yang sama. Pilihan zona waktu di profil dihapus, kolomnya tetap ada.

**T-07 XP bisa diatur.** `xp_rules` untuk kuis, tantangan, modul, dan ujian; `lessons.xp_reward` per pelajaran. `quiz_questions.xp_reward` tidak dipakai lagi. XP yang sudah didapat tetap.

**T-08 Mode demo tanpa XP.** Menghitung XP di browser berarti menyalin aturan dan menampilkan angka yang tidak tersimpan. Demo menampilkan progres pelajaran dan mengatakan apa yang butuh akun.

**T-09 Materi.** Teori diringkas dari sumber yang disebut di layar. Kosakata tanpa materi atau tanpa video tim tampil sebagai "segera hadir", tidak bisa dibuka, dan tidak dihitung sebagai syarat.

**T-10 Tanpa dependensi baru.** Animasi memakai CSS dan mati saat `prefers-reduced-motion`.
