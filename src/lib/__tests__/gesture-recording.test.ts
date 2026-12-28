import type { HandLandmarkerResult } from "@mediapipe/tasks-vision";
import { describe, expect, it } from "vitest";
import { cameraProblem } from "@/lib/gesture/handCamera";
import type { ShapeVerdict } from "@/lib/gesture/handshape";
import { signTracker, toFrame, type SignView } from "@/lib/gesture/recording";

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

  it("tells camera problems apart", () => {
    const named = (name: string) => Object.assign(new Error(), { name });
    expect(cameraProblem(named("NotAllowedError"))).toBe("camera_denied");
    expect(cameraProblem(named("NotFoundError"))).toBe("camera_missing");
    expect(cameraProblem(named("NotReadableError"))).toBe("camera_busy");
  });
});

describe("signTracker", () => {
  const correct: ShapeVerdict = { status: "correct" };
  const none: ShapeVerdict = { status: "none" };
  const wrong = (...fixes: string[]): ShapeVerdict => ({ status: "wrong", fixes });

  /** Plays the verdicts at a steady pace. */
  function play(verdicts: ShapeVerdict[], step: number) {
    const track = signTracker();
    return verdicts.map((verdict, i) => track({ timestamp: i * step, hands: [] }, verdict));
  }
  const times = (n: number, verdict: ShapeVerdict) => Array<ShapeVerdict>(n).fill(verdict);

  it.each([33, 250, 700])("succeeds once after a second, with a picture every %i ms", (step) => {
    const answers = play(times(60, correct), step);
    const at = answers.findIndex((a) => a.held);
    expect(at).toBe(Math.ceil(1000 / step));
    expect(answers[at].held!.map((f) => f.timestamp)).toEqual(Array.from({ length: at + 1 }, (_, i) => i * step));
    expect(answers.filter((a) => a.held)).toHaveLength(1);
    expect(answers[59].view).toEqual({ status: "done" });
  });

  it.each([33, 250])("forgives one bad picture, with a picture every %i ms", (step) => {
    const verdicts = times(40, correct);
    verdicts[3] = none;
    const answers = play(verdicts, step);
    expect(answers[3].view.status).toBe("correct");
    expect(answers.findIndex((a) => a.held)).toBe(Math.ceil(1000 / step));
  });

  it("starts the hold again when the sign is really gone", () => {
    const answers = play([...times(20, correct), ...times(20, wrong("a")), ...times(20, correct)], 33);
    expect(answers.some((a) => a.held)).toBe(false);
    expect(answers[39].view).toEqual({ status: "wrong", fixes: ["a"] });
  });

  it("never succeeds on a mix of right and wrong", () => {
    const mix = Array.from({ length: 200 }, (_, i) => (i % 3 === 0 ? correct : wrong("a")));
    expect(play(mix, 33).some((a) => a.held)).toBe(false);
  });

  it("does not count time in the background as holding", () => {
    const track = signTracker();
    track({ timestamp: 0, hands: [] }, correct);
    expect(track({ timestamp: 5000, hands: [] }, correct).view).toEqual({ status: "correct", progress: 0 });
  });

  it("shows at most two fixes and does not flicker between them", () => {
    const flicker = Array.from({ length: 60 }, (_, i) => (i % 2 ? wrong("a", "b", "c") : wrong("b", "a")));
    const shown = play(flicker, 33).slice(15).map((a) => a.view as Extract<SignView, { status: "wrong" }>);
    expect(new Set(shown.map((v) => v.fixes.join())).size).toBe(1);
    expect(shown[0].fixes).toHaveLength(2);
  });
});
