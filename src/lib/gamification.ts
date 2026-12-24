export interface LevelTier {
  level: number;
  name: string;
  minXp: number;
  nextXp: number | null;
}

export const XP_REWARDS = {
  LESSON_DEFAULT: 40,
  QUIZ_PER_CORRECT: 25,
  DAILY_CHALLENGE: 35,
  MODULE_COMPLETION_BONUS: 50,
} as const;

export const LEVEL_TIERS: LevelTier[] = [
  { level: 1, name: "Pemula", minXp: 0, nextXp: 150 },
  { level: 2, name: "Penjelajah", minXp: 150, nextXp: 400 },
  { level: 3, name: "Komunikator", minXp: 400, nextXp: 800 },
  { level: 4, name: "Mahir", minXp: 800, nextXp: null },
];

export function getLevelInfo(totalXp: number): {
  level: number;
  name: string;
  progressPercent: number;
  xpToNext: number;
} {
  const safeXp = Math.max(0, totalXp);
  let activeTier = LEVEL_TIERS[0];

  for (const tier of LEVEL_TIERS) {
    if (safeXp >= tier.minXp) {
      activeTier = tier;
    }
  }

  if (activeTier.nextXp === null) {
    return {
      level: activeTier.level,
      name: activeTier.name,
      progressPercent: 100,
      xpToNext: 0,
    };
  }

  const span = activeTier.nextXp - activeTier.minXp;
  const gained = safeXp - activeTier.minXp;
  const progressPercent = Math.min(100, Math.round((gained / span) * 100));

  return {
    level: activeTier.level,
    name: activeTier.name,
    progressPercent,
    xpToNext: Math.max(0, activeTier.nextXp - safeXp),
  };
}

export function calculateCompletionPercent(
  completedCount: number,
  totalCount: number
): number {
  if (totalCount <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((completedCount / totalCount) * 100)));
}

/**
 * Formats a Date into YYYY-MM-DD in the user's IANA timezone (e.g., Asia/Jakarta).
 * Prevents UTC midnight boundary bugs when computing daily streaks.
 */
export function getLocalDateString(
  date: Date,
  timeZone = "Asia/Jakarta"
): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function calculateNextStreak(params: {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  todayLocalDate: string;
}): {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string;
} {
  const { currentStreak, longestStreak, lastActivityDate, todayLocalDate } = params;

  if (lastActivityDate === todayLocalDate) {
    return {
      currentStreak,
      longestStreak: Math.max(longestStreak, currentStreak),
      lastActivityDate: todayLocalDate,
    };
  }

  if (lastActivityDate) {
    const lastMs = Date.parse(`${lastActivityDate}T00:00:00Z`);
    const todayMs = Date.parse(`${todayLocalDate}T00:00:00Z`);
    const diffDays = Math.round((todayMs - lastMs) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      const next = currentStreak + 1;
      return {
        currentStreak: next,
        longestStreak: Math.max(longestStreak, next),
        lastActivityDate: todayLocalDate,
      };
    }
  }

  return {
    currentStreak: 1,
    longestStreak: Math.max(longestStreak, 1),
    lastActivityDate: todayLocalDate,
  };
}

export function buildLessonIdempotencyKey(userId: string, lessonId: string): string {
  return `lesson:${userId}:${lessonId}`;
}

export function buildDailyChallengeIdempotencyKey(
  userId: string,
  localDate: string
): string {
  return `daily:${userId}:${localDate}`;
}
