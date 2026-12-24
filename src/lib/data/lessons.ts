import type { LearningPath, Lesson } from "@/types";

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: "pengenalan-bisindo",
    title: "Pengenalan BISINDO",
    subtitle: "Fondasi & Etika Komunikasi",
    description:
      "Pahami akar budaya Tuli Indonesia, peran ekspresi wajah, dan isyarat sapaan pertama yang hangat.",
    lessonCount: 4,
    completedCount: 3,
    estimatedMinutes: 20,
    accent: "cobalt",
    firstLessonId: "sapaan-halo",
    href: "/belajar/sapaan-halo",
    tag: "Jalur 01",
  },
  {
    id: "alfabet-angka",
    title: "Alfabet dan Angka",
    subtitle: "Ejaan Jari & Hitungan Dasar",
    description:
      "Kenali bentuk tangan untuk huruf A–Z dan angka dasar sebagai fondasi mengeja nama serta informasi penting.",
    lessonCount: 6,
    completedCount: 2,
    estimatedMinutes: 30,
    accent: "tangerine",
    firstLessonId: "angka-dasar",
    href: "/alfabet",
    tag: "Jalur 02",
  },
  {
    id: "kosakata-sehari-hari",
    title: "Kosakata Sehari-hari",
    subtitle: "Interaksi Kampus & Publik",
    description:
      "Pelajari kata-kata praktis seperti terima kasih, tolong, belajar, dan teman untuk percakapan ringan.",
    lessonCount: 8,
    completedCount: 1,
    estimatedMinutes: 40,
    accent: "lime",
    firstLessonId: "terima-kasih",
    href: "/belajar/terima-kasih",
    tag: "Jalur 03",
  },
  {
    id: "ekspresi-percakapan",
    title: "Ekspresi dan Percakapan",
    subtitle: "Ritme & Bahasa Tubuh",
    description:
      "Gabungkan gerakan tangan dengan mimik wajah agar makna tersampaikan utuh dan terasa natural.",
    lessonCount: 5,
    completedCount: 0,
    estimatedMinutes: 25,
    accent: "lavender",
    firstLessonId: "ekspresi-baik",
    href: "/belajar/ekspresi-baik",
    tag: "Jalur 04",
  },
];

export const LESSONS: Lesson[] = [
  {
    id: "sapaan-halo",
    moduleId: "pengenalan-bisindo",
    moduleTitle: "Dasar-Dasar BISINDO",
    order: 1,
    title: "Sapaan Pertama: Halo",
    subtitle: "Membuka percakapan dengan kontak mata dan gestur ramah.",
    durationMinutes: 4,
    xpReward: 40,
    difficulty: "Pemula",
    poseId: "halo",
    summary:
      "Dalam BISINDO, sapaan tidak hanya bertumpu pada posisi tangan. Kontak mata yang hangat dan ekspresi wajah yang terbuka adalah bagian utama dari tata bahasa isyarat.",
    contextNote:
      "Gunakan saat menyapa teman Tuli atau membuka percakapan baru di ruang kelas maupun pertemuan santai.",
    keyPoints: [
      {
        title: "Posisi Telapak",
        instruction:
          "Angkat tangan setinggi bahu dengan telapak terbuka menghadap lawan bicara.",
      },
      {
        title: "Kelima Jari Rileks",
        instruction:
          "Biarkan jari merenggang alami tanpa kaku agar gerakan terasa bersahabat.",
      },
      {
        title: "Ekspresi Wajah",
        instruction:
          "Sertai dengan senyum ringan dan kontak mata langsung sebelum mulai berisyarat.",
      },
    ],
    culturalTip:
      "BISINDO berkembang secara alami di komunitas Tuli Indonesia dan memiliki variasi daerah. Berbeda dengan SIBI yang bersifat baku formal, BISINDO lebih ekspresif dan menggunakan dua tangan pada banyak kosakata.",
    isIllustrativePlaceholder: true,
  },
  {
    id: "terima-kasih",
    moduleId: "kosakata-sehari-hari",
    moduleTitle: "Dasar-Dasar BISINDO",
    order: 2,
    title: "Mengungkapkan Terima Kasih",
    subtitle: "Gestur apresiasi yang sederhana namun bermakna dalam.",
    durationMinutes: 5,
    xpReward: 50,
    difficulty: "Pemula",
    poseId: "terima_kasih",
    summary:
      "Isyarat apresiasi membantu membangun keakraban sejak pertemuan pertama. Perhatikan kelurusan jari serta arah gerakan yang tenang.",
    contextNote:
      "Cocok digunakan setelah menerima bantuan, menyelesaikan percakapan, atau merespons kebaikan orang lain.",
    keyPoints: [
      {
        title: "Rapatkan Empat Jari",
        instruction:
          "Satukan telunjuk hingga kelingking dengan lembut tanpa menegangkan pergelangan.",
      },
      {
        title: "Arah Gerakan",
        instruction:
          "Awali dekat area dagu lalu gerakkan perlahan ke arah depan menuju lawan bicara.",
      },
      {
        title: "Tempo Terkontrol",
        instruction:
          "Gerakan yang tidak terburu-buru menunjukkan rasa tulus dan lebih mudah dibaca.",
      },
    ],
    culturalTip:
      "Intensitas ekspresi wajah dapat memperkuat makna — anggukan halus menambah nuansa rasa terima kasih yang mendalam.",
    isIllustrativePlaceholder: true,
  },
  {
    id: "angka-dasar",
    moduleId: "alfabet-angka",
    moduleTitle: "Dasar-Dasar BISINDO",
    order: 3,
    title: "Mengenal Angka 1 sampai 5",
    subtitle: "Membedakan konfigurasi jari yang jelas dan mudah dibaca.",
    durationMinutes: 6,
    xpReward: 60,
    difficulty: "Pemula",
    poseId: "angka_tiga",
    summary:
      "Angka dasar melatih kelenturan jari secara individual. Fokus pada pemisahan jari yang aktif dan jari yang menutup ke telapak.",
    contextNote:
      "Sering dipakai saat menyebutkan jumlah, jadwal pertemuan, atau memperkenalkan usia.",
    keyPoints: [
      {
        title: "Kontras Jari Aktif",
        instruction:
          "Pastikan jari yang tidak digunakan menekuk rapi agar tidak menimbulkan salah baca.",
      },
      {
        title: "Sudut Pandang Jelas",
        instruction:
          "Posisikan telapak sedikit menghadap lawan bicara pada ketinggian dada.",
      },
      {
        title: "Latihan Transisi",
        instruction:
          "Coba berpindah perlahan dari 1 hingga 5 sambil menjaga bahu tetap rileks.",
      },
    ],
    culturalTip:
      "Di beberapa daerah Indonesia, cara menunjukkan angka tertentu memiliki variasi lokal. Selalu terbuka untuk bertanya dan menyesuaikan dengan lawan bicara.",
    isIllustrativePlaceholder: true,
  },
  {
    id: "kosakata-belajar",
    moduleId: "kosakata-sehari-hari",
    moduleTitle: "Dasar-Dasar BISINDO",
    order: 4,
    title: "Kosakata Inti: Belajar",
    subtitle: "Memahami dinamika perubahan bentuk tangan dari menguncup ke terbuka.",
    durationMinutes: 5,
    xpReward: 55,
    difficulty: "Dasar",
    poseId: "belajar",
    summary:
      "Banyak kosakata isyarat tidak bersifat statis, melainkan memadukan bentuk awal dan arah gerak. Latihan ini memperkenalkan kesadaran transisi jari.",
    contextNote:
      "Berguna saat memperkenalkan diri sebagai pemelajar BISINDO: 'Saya sedang belajar BISINDO.'",
    keyPoints: [
      {
        title: "Bentuk Awal",
        instruction:
          "Pertemukan ujung jari-jari secara lembut seperti sedang mengambil sesuatu.",
      },
      {
        title: "Posisi Ruang Isyarat",
        instruction:
          "Jaga gerakan berada di area ruang isyarat (signing space) antara dada dan kepala.",
      },
      {
        title: "Ulangi Perlahan",
        instruction:
          "Latih di depan cermin atau gunakan model 3D dari sudut samping untuk memeriksa lengkungan.",
      },
    ],
    culturalTip:
      "Mengatakan 'Saya masih belajar BISINDO' biasanya disambut sangat hangat oleh komunitas Tuli dan membuat lawan bicara menyesuaikan tempo isyaratnya.",
    isIllustrativePlaceholder: true,
  },
  {
    id: "ekspresi-baik",
    moduleId: "ekspresi-percakapan",
    moduleTitle: "Dasar-Dasar BISINDO",
    order: 5,
    title: "Ekspresi Persetujuan: Baik & Paham",
    subtitle: "Merespons percakapan secara aktif agar interaksi terasa hidup.",
    durationMinutes: 4,
    xpReward: 45,
    difficulty: "Pemula",
    poseId: "baik",
    summary:
      "Dalam percakapan visual, umpan balik singkat sangat penting agar pembicara tahu bahwa pesannya tersampaikan dengan jelas.",
    contextNote:
      "Digunakan saat menanggapi pertanyaan 'Apa kabar?' atau mengonfirmasi pemahaman instruksi.",
    keyPoints: [
      {
        title: "Ibu Jari Jelas",
        instruction:
          "Tegakkan ibu jari dengan sudut yang bersih sambil merapatkan empat jari lainnya.",
      },
      {
        title: "Selaraskan Mimik",
        instruction:
          "Padukan dengan anggukan ringan dan tatapan antusias.",
      },
      {
        title: "Jeda Alami",
        instruction:
          "Tahan pose sekitar satu detik agar terbaca jelas sebelum beralih ke kalimat berikutnya.",
      },
    ],
    culturalTip:
      "Jika kamu belum memahami isyarat seseorang, tidak perlu ragu menunjukkan ekspresi bingung yang jujur — dalam bahasa isyarat, mimik tersebut adalah sinyal alami untuk meminta pengulangan.",
    isIllustrativePlaceholder: true,
  },
];

export function getLessonById(id: string): Lesson {
  return LESSONS.find((lesson) => lesson.id === id) ?? LESSONS[0];
}
