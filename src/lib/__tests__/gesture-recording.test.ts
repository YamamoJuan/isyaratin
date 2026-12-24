import type { HandLandmarkerResult } from "@mediapipe/tasks-vision";
import { describe, expect, it } from "vitest";
import { cameraProblem } from "@/lib/gesture/handCamera";
import { toFrame, trimEmptyEnds } from "@/lib/gesture/recording";

const points = Array.from({ length: 21 }, (_, i) => ({ x: i / 21, y: 0.5, z: 0.1, visibility: 0 }));
const detected = (...sides: string[]) =>
  ({
    landmarks: sides.map(() => points),
    handedness: sides.map((categoryName) => [{ categoryName, score: 1, index: 0, displayName: "" }]),
  }) as unknown as HandLandmarkerResult;

describe("recording", () => {
  it("keeps MediaPipe's sides and points for no, one and two hands", () => {
    expect(toFrame(detected(), 5)).toEqual({ timestamp: 5, hands: [] });
    const { hands } = toFrame(detected("Left", "Right"), 5);
    expect(hands.map((h) => h.handedness)).toEqual(["Left", "Right"]);
    expect(hands[1].landmarks).toHaveLength(21);
    expect(hands[1].landmarks[20]).toEqual({ x: 20 / 21, y: 0.5 });
  });

  it("trims only the ends without a hand", () => {
    const frames = [0, 1, 0, 1, 0, 0].map((n, i) => toFrame(detected(...Array(n).fill("Left")), i));
    expect(trimEmptyEnds(frames).map((f) => f.timestamp)).toEqual([1, 2, 3]);
    expect(trimEmptyEnds(frames.slice(4))).toHaveLength(2);
    expect(trimEmptyEnds([])).toEqual([]);
  });

  it("tells camera problems apart", () => {
    const named = (name: string) => Object.assign(new Error(), { name });
    expect(cameraProblem(named("NotAllowedError"))).toBe("camera_denied");
    expect(cameraProblem(named("NotFoundError"))).toBe("camera_missing");
    expect(cameraProblem(named("NotReadableError"))).toBe("camera_busy");
  });
});
