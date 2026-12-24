import type { LmsLearningPath } from "@/types/lms";

export const SEED_LEARNING_PATHS: LmsLearningPath[] = [
  {
    id: "11111111-1111-4111-8111-000000000001",
    slug: "pengenalan-bisindo",
    title: "Pengenalan BISINDO",
    subtitle: "Fondasi & Etika Komunikasi",
    description:
      "Pahami akar budaya Tuli Indonesia, peran ekspresi wajah, dan isyarat sapaan pertama yang hangat.",
    accent: "cobalt",
    sort_order: 1,
    is_published: true,
    courses: [
      {
        id: "22222222-2222-4222-8222-000000000001",
        learning_path_id: "11111111-1111-4111-8111-000000000001",
        slug: "dasar-dasar-bisindo",
        title: "Dasar-Dasar BISINDO",
        description:
          "Kursus pembuka untuk pemula tanpa pengalaman bahasa isyarat sebelumnya. Memadukan etika komunikasi Tuli, sapaan dasar, dan pengamatan 3D.",
        difficulty: "Pemula",
        estimated_minutes: 25,
        accent: "cobalt",
        objectives: [
          "Memahami perbedaan mendasar antara BISINDO dan SIBI",
          "Menguasai etika kontak mata dan ruang isyarat",
          "Mempraktikkan sapaan dan respons dasar dengan percaya diri",
        ],
        sort_order: 1,
        is_published: true,
        is_illustrative_placeholder: true,
        modules: [
          {
            id: "33333333-3333-4333-8333-000000000001",
            course_id: "22222222-2222-4222-8222-000000000001",
            title: "Modul 1: Membuka Percakapan",
            description:
              "Etika komunikasi inklusif, sapaan pertama, dan apresiasi dasar.",
            sort_order: 1,
            unlock_after_module_id: null,
            is_published: true,
            lessons: [
              {
                id: "44444444-4444-4444-8444-000000000001",
                module_id: "33333333-3333-4333-8333-000000000001",
                slug: "sapaan-halo",
                title: "Sapaan Pertama: Halo",
                subtitle:
                  "Membuka percakapan dengan kontak mata dan gestur ramah.",
                duration_minutes: 4,
                xp_reward: 40,
                difficulty: "Pemula",
                pose_id: "halo",
                summary:
                  "Dalam BISINDO, sapaan tidak hanya bertumpu pada posisi tangan. Kontak mata yang hangat dan ekspresi wajah yang terbuka adalah bagian utama dari tata bahasa isyarat.",
                context_note:
                  "Gunakan saat menyapa teman Tuli atau membuka percakapan baru di ruang kelas maupun pertemuan santai.",
                cultural_tip:
                  "BISINDO berkembang secara alami di komunitas Tuli Indonesia dan memiliki variasi daerah.",
                sort_order: 1,
                is_published: true,
                is_illustrative_placeholder: true,
                contents: [
                  {
                    id: "55555555-5555-4555-8555-000000000001",
                    lesson_id: "44444444-4444-4444-8444-000000000001",
                    content_type: "text",
                    title: "Mengapa Kontak Mata Penting?",
                    payload: {
                      body: "Sebelum menggerakkan tangan, pastikan lawan bicara melihat ke arahmu. Dalam komunikasi Tuli, memutus kontak mata secara tiba-tiba terasa seperti memutus kalimat di tengah jalan.",
                    },
                    sort_order: 1,
                  },
                  {
                    id: "55555555-5555-4555-8555-000000000002",
                    lesson_id: "44444444-4444-4444-8444-000000000001",
                    content_type: "true_false",
                    title: "Cek Pemahaman Cepat",
                    payload: {
                      statement:
                        "Dalam BISINDO, ekspresi wajah hanyalah hiasan tambahan dan tidak memengaruhi makna kalimat.",
                      correctAnswer: false,
                      explanation:
                        "Tidak tepat. Ekspresi wajah adalah bagian penting dari tata bahasa BISINDO untuk membedakan kalimat tanya, pernyataan, dan nuansa emosi.",
                    },
                    sort_order: 2,
                  },
                  {
                    id: "55555555-5555-4555-8555-000000000003",
                    lesson_id: "44444444-4444-4444-8444-000000000001",
                    content_type: "practice",
                    title: "Latihan Mandiri 30 Detik",
                    payload: {
                      checklist: [
                        "Angkat tangan setinggi bahu dengan telapak rileks",
                        "Pertahankan kontak mata dengan cermin atau rekan belajar",
                        "Ucapkan sapaan disertai senyum ringan",
                      ],
                    },
                    sort_order: 3,
                  },
                ],
              },
              {
                id: "44444444-4444-4444-8444-000000000002",
                module_id: "33333333-3333-4333-8333-000000000001",
                slug: "terima-kasih",
                title: "Mengungkapkan Terima Kasih",
                subtitle:
                  "Gestur apresiasi yang sederhana namun bermakna dalam.",
                duration_minutes: 5,
                xp_reward: 50,
                difficulty: "Pemula",
                pose_id: "terima_kasih",
                summary:
                  "Isyarat apresiasi membantu membangun keakraban sejak pertemuan pertama.",
                context_note:
                  "Cocok digunakan setelah menerima bantuan atau menyelesaikan percakapan.",
                cultural_tip:
                  "Anggukan halus menambah nuansa rasa terima kasih yang mendalam.",
                sort_order: 2,
                is_published: true,
                is_illustrative_placeholder: true,
                contents: [
                  {
                    id: "55555555-5555-4555-8555-000000000004",
                    lesson_id: "44444444-4444-4444-8444-000000000002",
                    content_type: "matching",
                    title: "Cocokkan Konteks & Gestur",
                    payload: {
                      pairs: [
                        {
                          left: "Menyapa teman baru",
                          right: "Telapak terbuka rileks (Halo)",
                        },
                        {
                          left: "Mengapresiasi bantuan",
                          right: "Empat jari rapat mengarah depan (Terima Kasih)",
                        },
                        {
                          left: "Merespons kabar baik",
                          right: "Ibu jari tegak + anggukan (Baik)",
                        },
                      ],
                    },
                    sort_order: 1,
                  },
                ],
              },
            ],
          },
          {
            id: "33333333-3333-4333-8333-000000000002",
            course_id: "22222222-2222-4222-8222-000000000001",
            title: "Modul 2: Respons & Perkenalan",
            description:
              "Menunjukkan persetujuan, kata belajar, dan membangun percakapan dua arah.",
            sort_order: 2,
            unlock_after_module_id: "33333333-3333-4333-8333-000000000001",
            is_published: true,
            lessons: [
              {
                id: "44444444-4444-4444-8444-000000000003",
                module_id: "33333333-3333-4333-8333-000000000002",
                slug: "kosakata-belajar",
                title: "Kosakata Inti: Belajar",
                subtitle:
                  "Memahami dinamika perubahan bentuk tangan dari menguncup ke terbuka.",
                duration_minutes: 5,
                xp_reward: 55,
                difficulty: "Dasar",
                pose_id: "belajar",
                summary:
                  "Banyak kosakata isyarat memadukan bentuk awal dan arah gerak.",
                context_note:
                  'Berguna saat memperkenalkan diri: "Saya sedang belajar BISINDO."',
                cultural_tip:
                  "Menyampaikan bahwa kamu sedang belajar membantu lawan bicara menyesuaikan tempo isyaratnya.",
                sort_order: 1,
                is_published: true,
                is_illustrative_placeholder: true,
              },
              {
                id: "44444444-4444-4444-8444-000000000004",
                module_id: "33333333-3333-4333-8333-000000000002",
                slug: "ekspresi-baik",
                title: "Ekspresi Persetujuan: Baik & Paham",
                subtitle:
                  "Merespons percakapan secara aktif agar interaksi terasa hidup.",
                duration_minutes: 4,
                xp_reward: 45,
                difficulty: "Pemula",
                pose_id: "baik",
                summary:
                  "Umpan balik visual singkat membantu menjaga kelancaran percakapan.",
                context_note:
                  'Digunakan saat menanggapi "Apa kabar?" atau mengonfirmasi instruksi.',
                cultural_tip:
                  "Tunjukkan mimik bingung secara jujur jika perlu pengulangan.",
                sort_order: 2,
                is_published: true,
                is_illustrative_placeholder: true,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000002",
    slug: "alfabet-dan-angka",
    title: "Alfabet dan Angka",
    subtitle: "Ejaan Jari & Hitungan Dasar",
    description:
      "Kenali konfigurasi jari untuk alfabet dan angka sebagai fondasi mengeja nama serta informasi penting.",
    accent: "tangerine",
    sort_order: 2,
    is_published: true,
    courses: [
      {
        id: "22222222-2222-4222-8222-000000000002",
        learning_path_id: "11111111-1111-4111-8111-000000000002",
        slug: "ejaan-jari-dan-hitungan",
        title: "Ejaan Jari & Hitungan 1–5",
        description:
          "Latih kejelasan posisi jari melalui visualisasi 3D interaktif agar perbedaan setiap angka dan huruf terbaca jelas.",
        difficulty: "Pemula",
        estimated_minutes: 30,
        accent: "tangerine",
        objectives: [
          "Membedakan jari aktif dan jari tertutup dengan bersih",
          "Mengenal ilustrasi bentuk angka 1 hingga 5",
          "Memahami peran dua tangan pada alfabet BISINDO autentik",
        ],
        sort_order: 1,
        is_published: true,
        is_illustrative_placeholder: true,
        modules: [
          {
            id: "33333333-3333-4333-8333-000000000003",
            course_id: "22222222-2222-4222-8222-000000000002",
            title: "Modul 1: Angka Dasar 1–5",
            description: "Fokus pemisahan jari aktif untuk angka dasar.",
            sort_order: 1,
            unlock_after_module_id: null,
            is_published: true,
            lessons: [
              {
                id: "44444444-4444-4444-8444-000000000005",
                module_id: "33333333-3333-4333-8333-000000000003",
                slug: "angka-dasar",
                title: "Mengenal Angka 1 sampai 5",
                subtitle:
                  "Membedakan konfigurasi jari yang jelas dan mudah dibaca.",
                duration_minutes: 6,
                xp_reward: 60,
                difficulty: "Pemula",
                pose_id: "angka_tiga",
                summary:
                  "Angka dasar melatih kelenturan jari secara individual.",
                context_note:
                  "Sering dipakai saat menyebutkan jumlah atau jadwal pertemuan.",
                cultural_tip:
                  "Selalu terbuka pada variasi angka lokal di berbagai daerah Indonesia.",
                sort_order: 1,
                is_published: true,
                is_illustrative_placeholder: true,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000003",
    slug: "kosakata-sehari-hari",
    title: "Kosakata Sehari-hari",
    subtitle: "Interaksi Kampus & Publik",
    description:
      "Pelajari kata-kata praktis seperti terima kasih, tolong, belajar, dan teman untuk percakapan ringan.",
    accent: "lime",
    sort_order: 3,
    is_published: true,
    courses: [
      {
        id: "22222222-2222-4222-8222-000000000003",
        learning_path_id: "11111111-1111-4111-8111-000000000003",
        slug: "kosakata-interaksi-harian",
        title: "Kosakata Interaksi Harian",
        description:
          "Kumpulan kosakata inti yang paling sering digunakan di lingkungan kampus, tempat kerja, dan ruang publik.",
        difficulty: "Dasar",
        estimated_minutes: 35,
        accent: "lime",
        objectives: [
          "Mengungkapkan rasa terima kasih dan permohonan bantuan",
          "Memperkenalkan diri sebagai pemelajar BISINDO",
          "Menggabungkan gestur dengan tempo gerakan yang tenang",
        ],
        sort_order: 1,
        is_published: true,
        is_illustrative_placeholder: true,
        modules: [
          {
            id: "33333333-3333-4333-8333-000000000004",
            course_id: "22222222-2222-4222-8222-000000000003",
            title: "Modul 1: Kata Sapaan & Bantuan",
            description:
              "Kosakata penting untuk interaksi ramah di ruang publik.",
            sort_order: 1,
            unlock_after_module_id: null,
            is_published: true,
            lessons: [],
          },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000004",
    slug: "ekspresi-dan-percakapan",
    title: "Ekspresi dan Percakapan",
    subtitle: "Ritme & Bahasa Tubuh",
    description:
      "Gabungkan gerakan tangan dengan mimik wajah agar makna tersampaikan utuh dan terasa natural.",
    accent: "lavender",
    sort_order: 4,
    is_published: true,
    courses: [
      {
        id: "22222222-2222-4222-8222-000000000004",
        learning_path_id: "11111111-1111-4111-8111-000000000004",
        slug: "ekspresi-dan-umpan-balik",
        title: "Ekspresi & Umpan Balik Visual",
        description:
          "Pelajari bagaimana mimik wajah, anggukan, dan gestur singkat membuat percakapan visual terasa hidup.",
        difficulty: "Dasar",
        estimated_minutes: 20,
        accent: "lavender",
        objectives: [
          "Memberikan respons persetujuan secara visual",
          "Menyelaraskan mimik wajah dengan makna kalimat",
          "Meminta pengulangan dengan sopan saat belum paham",
        ],
        sort_order: 1,
        is_published: true,
        is_illustrative_placeholder: true,
        modules: [],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000005",
    slug: "praktik-komunikasi",
    title: "Praktik Komunikasi",
    subtitle: "Simulasi Skenario Nyata",
    description:
      "Latih rangkaian percakapan terstruktur untuk perkenalan, meminta bantuan, dan ruang kolaborasi inklusif.",
    accent: "cobalt",
    sort_order: 5,
    is_published: true,
    courses: [],
  },
];
