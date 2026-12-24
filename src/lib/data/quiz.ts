import type { QuizQuestion } from "@/types";

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q-1",
    prompt: "Gerakan mana yang sesuai dengan kosakata berikut?",
    context: "Sapaan pembuka saat bertemu teman baru",
    targetWord: "Halo / Sapa",
    options: [
      {
        id: "opt-halo",
        label: "Telapak Terbuka",
        sublabel: "Kelima jari terbuka rileks menghadap depan",
        poseId: "halo",
      },
      {
        id: "opt-baik",
        label: "Ibu Jari Tegak",
        sublabel: "Empat jari mengepal, ibu jari ke atas",
        poseId: "baik",
      },
      {
        id: "opt-satu",
        label: "Telunjuk Tegak",
        sublabel: "Hanya telunjuk yang terangkat lurus",
        poseId: "angka_satu",
      },
      {
        id: "opt-oke",
        label: "Lingkaran Jari",
        sublabel: "Ibu jari dan telunjuk bertemu melingkar",
        poseId: "oke",
      },
    ],
    correctOptionId: "opt-halo",
    explanation:
      "Sapaan 'Halo' menggunakan telapak terbuka yang rileks disertai kontak mata langsung dan ekspresi wajah yang ramah.",
    xpReward: 25,
  },
  {
    id: "q-2",
    prompt: "Konfigurasi jari manakah yang menggambarkan angka 3?",
    context: "Latihan membedakan jari aktif pada hitungan dasar",
    targetWord: "Angka 3",
    options: [
      {
        id: "opt-dua",
        label: "Dua Jari (V)",
        sublabel: "Telunjuk dan jari tengah membuka",
        poseId: "angka_dua",
      },
      {
        id: "opt-tiga",
        label: "Tiga Jari Aktif",
        sublabel: "Ibu jari, telunjuk, dan jari tengah terbuka",
        poseId: "angka_tiga",
      },
      {
        id: "opt-empat",
        label: "Empat Jari Lurus",
        sublabel: "Empat jari berdiri, ibu jari melipat",
        poseId: "angka_empat",
      },
      {
        id: "opt-lima",
        label: "Lima Jari Terbuka",
        sublabel: "Seluruh jari merenggang seimbang",
        poseId: "angka_lima",
      },
    ],
    correctOptionId: "opt-tiga",
    explanation:
      "Pada pose ilustratif Angka 3, ibu jari, telunjuk, dan jari tengah terbuka seimbang sementara jari manis dan kelingking menutup rapi.",
    xpReward: 25,
  },
  {
    id: "q-3",
    prompt: "Gerakan mana yang menunjukkan respons persetujuan singkat?",
    context: "Digunakan saat menanggapi 'Apa kabar?' atau mengonfirmasi pesan",
    targetWord: "Baik / Setuju",
    options: [
      {
        id: "opt-terima",
        label: "Jari Rapat Miring",
        sublabel: "Keempat jari sejajar mengarah ke depan",
        poseId: "terima_kasih",
      },
      {
        id: "opt-teman",
        label: "Telunjuk Melengkung",
        sublabel: "Telunjuk membentuk kait lembut",
        poseId: "teman",
      },
      {
        id: "opt-baik-3",
        label: "Ibu Jari Tegak",
        sublabel: "Ibu jari lurus ke atas dengan kepalan rileks",
        poseId: "baik",
      },
      {
        id: "opt-i",
        label: "Kelingking Tegak",
        sublabel: "Hanya jari kelingking yang berdiri lurus",
        poseId: "alfabet_I",
      },
    ],
    correctOptionId: "opt-baik-3",
    explanation:
      "Ibu jari tegak disertai anggukan ringan menyampaikan respons positif 'Baik' atau 'Setuju' secara jelas dalam komunikasi visual.",
    xpReward: 30,
  },
  {
    id: "q-4",
    prompt: "Huruf manakah yang dibentuk oleh sudut siku-siku ibu jari dan telunjuk?",
    context: "Pengenalan bentuk geometris pada ejaan jari ilustratif",
    targetWord: "Huruf L",
    options: [
      {
        id: "opt-c",
        label: "Lengkungan Terbuka",
        sublabel: "Semua jari membentuk kurva melingkar",
        poseId: "alfabet_C",
      },
      {
        id: "opt-l",
        label: "Sudut Siku-Siku",
        sublabel: "Ibu jari horizontal dan telunjuk vertikal",
        poseId: "alfabet_L",
      },
      {
        id: "opt-w",
        label: "Tiga Cabang Jari",
        sublabel: "Telunjuk, tengah, dan manis terbuka",
        poseId: "alfabet_W",
      },
      {
        id: "opt-y",
        label: "Ibu Jari & Kelingking",
        sublabel: "Dua ujung tangan membuka berlawanan",
        poseId: "alfabet_Y",
      },
    ],
    correctOptionId: "opt-l",
    explanation:
      "Sudut 90° antara ibu jari dan telunjuk membentuk siluet huruf L yang sangat mudah dikenali dari depan.",
    xpReward: 30,
  },
];
