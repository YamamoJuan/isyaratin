import { describe, expect, it } from "vitest";
import {
  buildDailyChallengeIdempotencyKey,
  buildLessonIdempotencyKey,
  calculateCompletionPercent,
  calculateNextStreak,
  getLevelInfo,
  getLocalDateString,
} from "@/lib/gamification";

describe("Gamification & Progress Rules", () => {
  it("computes level tiers accurately across XP thresholds", () => {
    expect(getLevelInfo(0)).toMatchObject({
      level: 1,
      name: "Pemula",
      progressPercent: 0,
      xpToNext: 150,
    });
    expect(getLevelInfo(150)).toMatchObject({
      level: 2,
      name: "Penjelajah",
      progressPercent: 0,
      xpToNext: 250,
    });
    expect(getLevelInfo(600)).toMatchObject({
      level: 3,
      name: "Komunikator",
      progressPercent: 50,
      xpToNext: 200,
    });
    expect(getLevelInfo(1200)).toMatchObject({
      level: 4,
      name: "Mahir",
      progressPercent: 100,
      xpToNext: 0,
    });
  });

  it("calculates completion percentage safely", () => {
    expect(calculateCompletionPercent(0, 0)).toBe(0);
    expect(calculateCompletionPercent(2, 5)).toBe(40);
    expect(calculateCompletionPercent(7, 5)).toBe(100);
  });

  it("handles UTC vs Asia/Jakarta midnight boundary correctly for streaks", () => {
    // 2026-12-10 18:30 UTC is already 2026-12-11 01:30 WIB (Asia/Jakarta)
    const lateUtc = new Date("2026-12-10T18:30:00Z");
    expect(getLocalDateString(lateUtc, "UTC")).toBe("2026-12-10");
    expect(getLocalDateString(lateUtc, "Asia/Jakarta")).toBe("2026-12-11");
  });

  it("updates streaks idempotently on same day, increments on next day, and resets after gap", () => {
    expect(
      calculateNextStreak({
        currentStreak: 4,
        longestStreak: 6,
        lastActivityDate: "2026-12-10",
        todayLocalDate: "2026-12-10",
      })
    ).toEqual({
      currentStreak: 4,
      longestStreak: 6,
      lastActivityDate: "2026-12-10",
    });

    expect(
      calculateNextStreak({
        currentStreak: 4,
        longestStreak: 4,
        lastActivityDate: "2026-12-10",
        todayLocalDate: "2026-12-11",
      })
    ).toEqual({
      currentStreak: 5,
      longestStreak: 5,
      lastActivityDate: "2026-12-11",
    });

    expect(
      calculateNextStreak({
        currentStreak: 5,
        longestStreak: 7,
        lastActivityDate: "2026-12-08",
        todayLocalDate: "2026-12-11",
      })
    ).toEqual({
      currentStreak: 1,
      longestStreak: 7,
      lastActivityDate: "2026-12-11",
    });
  });

  it("produces deterministic idempotency keys to prevent duplicate XP rewards", () => {
    expect(buildLessonIdempotencyKey("user-1", "lesson-a")).toBe(
      "lesson:user-1:lesson-a"
    );
    expect(buildDailyChallengeIdempotencyKey("user-1", "2026-12-10")).toBe(
      "daily:user-1:2026-12-10"
    );
  });
});
