interface LevelTier {
  level: number;
  name: string;
  minXp: number;
  nextXp: number | null;
}

/** Change the levels here only. */
const LEVEL_TIERS: LevelTier[] = [
  { level: 1, name: "Pemula", minXp: 0, nextXp: 100 },
  { level: 2, name: "Penjelajah", minXp: 100, nextXp: 300 },
  { level: 3, name: "Pembelajar", minXp: 300, nextXp: 600 },
  { level: 4, name: "Mahir", minXp: 600, nextXp: 1000 },
  { level: 5, name: "Penguasa Isyarat", minXp: 1000, nextXp: null },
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
