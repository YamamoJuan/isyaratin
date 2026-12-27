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

**T-04 Deteksi tangan bukan bukti isyarat benar.** `record_assessment_result` menghitung skor dari `verified` per isyarat dan menolak hasil tanpa isyarat yang diwajibkan. Selama `integration_status = 'pending'`, percobaan ujian tidak bisa dibuat.

**T-05 Kontrak kamera.** `processFrame(video): Promise<HandTrackingResult>` yang disebut di brief **tidak ada** di repo ini maupun di `isyaratin-ml`. Yang ada: `openHandCamera({ video, canvas, signal, onHands, onLost })` di `src/lib/gesture/handCamera.ts`, dan `POST /api/gesture/recognize`. Kontrak untuk ujian ada di `src/lib/assessment/contract.ts`; adaptor ditulis di tahap 5. FPS, latensi, dan jumlah tangan belum dilaporkan kode sekarang.

**T-06 Waktu selalu Asia/Jakarta.** Runtun, target, tantangan, dan grafik memakai hari yang sama. Pilihan zona waktu di profil dihapus, kolomnya tetap ada.

**T-07 XP bisa diatur.** `xp_rules` untuk kuis, tantangan, modul, dan ujian; `lessons.xp_reward` per pelajaran. `quiz_questions.xp_reward` tidak dipakai lagi. XP yang sudah didapat tetap.

**T-08 Mode demo tanpa XP.** Menghitung XP di browser berarti menyalin aturan dan menampilkan angka yang tidak tersimpan. Demo menampilkan progres pelajaran dan mengatakan apa yang butuh akun.

**T-09 Materi.** Teori diringkas dari sumber yang disebut di layar. Pose tetap ditandai ilustrasi. Kosakata tanpa materi terverifikasi tampil sebagai "segera hadir", tidak bisa dibuka, dan tidak dihitung sebagai syarat.

**T-10 Tanpa dependensi baru.** Animasi memakai CSS dan mati saat `prefers-reduced-motion`.
