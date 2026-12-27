import { describe, expect, it } from "vitest";
import { getLevelInfo, getLocalDateString } from "@/lib/gamification";

describe("Gamification & Progress Rules", () => {
  it("computes level tiers accurately across XP thresholds", () => {
    expect(getLevelInfo(0)).toMatchObject({ level: 1, name: "Pemula", progressPercent: 0, xpToNext: 100 });
    expect(getLevelInfo(100)).toMatchObject({ level: 2, name: "Penjelajah", progressPercent: 0, xpToNext: 200 });
    expect(getLevelInfo(450)).toMatchObject({ level: 3, name: "Pembelajar", progressPercent: 50, xpToNext: 150 });
    expect(getLevelInfo(999)).toMatchObject({ level: 4, name: "Mahir", xpToNext: 1 });
    expect(getLevelInfo(5000)).toMatchObject({ level: 5, name: "Penguasa Isyarat", progressPercent: 100, xpToNext: 0 });
  });

  it("handles UTC vs Asia/Jakarta midnight boundary correctly for streaks", () => {
    // 2026-12-10 18:30 UTC is already 2026-12-11 01:30 WIB (Asia/Jakarta)
    const lateUtc = new Date("2026-12-10T18:30:00Z");
    expect(getLocalDateString(lateUtc, "UTC")).toBe("2026-12-10");
    expect(getLocalDateString(lateUtc, "Asia/Jakarta")).toBe("2026-12-11");
  });
});
