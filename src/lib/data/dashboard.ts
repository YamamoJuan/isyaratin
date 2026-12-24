import type { Achievement } from "@/types";

export const MOCK_USER = {
  name: "Nadia Pratama",
  firstName: "Nadia",
  roleLabel: "Pemelajar Aktif · Level 4",
  level: 4,
  initialXp: 640,
  nextLevelXp: 800,
  streakDays: 7,
  completedLessonsCount: 6,
  totalLessonsCount: 23,
  dailyGoalMinutes: 10,
  todayMinutes: 7,
};

export const DAILY_CHALLENGE = {
  title: "Tantangan Hari Ini",
  word: "Sayang / Inklusif",
  poseId: "kasih",
  description:
    "Latih kombinasi tiga jari aktif (ibu jari, telunjuk, kelingking) sambil menjaga dua jari tengah tetap rileks di telapak.",
  xpReward: 35,
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first-steps",
    title: "Langkah Pertama",
    description: "Menyelesaikan pelajaran pengenalan BISINDO pertamamu.",
    unlocked: true,
    progressLabel: "Tercapai",
    accent: "cobalt",
  },
  {
    id: "streak-7",
    title: "Runtun 7 Hari",
    description: "Konsisten berlatih gerakan isyarat selama tujuh hari berturut-turut.",
    unlocked: true,
    progressLabel: "7 / 7 hari",
    accent: "tangerine",
  },
  {
    id: "vocab-explorer",
    title: "Penjelajah Kosakata",
    description: "Mempelajari sedikitnya 10 kosakata sehari-hari dan alfabet dasar.",
    unlocked: false,
    progressLabel: "6 / 10 materi",
    accent: "lime",
  },
  {
    id: "angle-master",
    title: "Pengamat Detail 3D",
    description: "Mengamati pose tangan dari berbagai sudut pandang pada sesi belajar.",
    unlocked: true,
    progressLabel: "Tercapai",
    accent: "lavender",
  },
];
