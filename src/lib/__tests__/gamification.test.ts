import { describe, expect, it } from "vitest";
import { getLevelInfo, getLocalDateString } from "@/lib/gamification";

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

  it("handles UTC vs Asia/Jakarta midnight boundary correctly for streaks", () => {
    // 2026-12-10 18:30 UTC is already 2026-12-11 01:30 WIB (Asia/Jakarta)
    const lateUtc = new Date("2026-12-10T18:30:00Z");
    expect(getLocalDateString(lateUtc, "UTC")).toBe("2026-12-10");
    expect(getLocalDateString(lateUtc, "Asia/Jakarta")).toBe("2026-12-11");
  });
});
