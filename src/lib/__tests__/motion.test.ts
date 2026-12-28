import { describe, expect, it } from "vitest";
import type { GestureFrame } from "../gesture/contract";
import { judgeMotion, motionExample, type MotionReference } from "../gesture/motion";
import { motionTracker } from "../gesture/recording";
import wordMotions from "../gesture/wordMotions.json";
import recorded from "./motion-samples.json";

type Hand = GestureFrame["hands"][number];

/** Landmarks from the team's own 16:9 recordings, one signer, ten pictures per second, coordinates times 1000. */
const samples = recorded as unknown as Record<"unseen" | "otherSign" | "letter", RawFrame[]> & { examples: RawFrame[][] };
type RawFrame = ["L" | "R", ...number[]][];
const ASPECT = 16 / 9;

const at = (frames: Hand[][]): GestureFrame[] => frames.map((hands, i) => ({ timestamp: i * 100, hands }));
const read = (raw: RawFrame[]): Hand[][] =>
  raw.map((hands) =>
    hands.map(([side, ...numbers]) => ({
      handedness: side === "L" ? "Left" : "Right",
      landmarks: Array.from({ length: 21 }, (_, i) => ({ x: numbers[i * 2] / 1000, y: numbers[i * 2 + 1] / 1000 })),
    })),
  );
const change = (frames: Hand[][], to: (x: number, y: number) => [number, number], swap = false): Hand[][] =>
  frames.map((hands) =>
    hands.map(({ handedness, landmarks }) => ({
      handedness: swap ? (handedness === "Left" ? "Right" : "Left") : handedness,
      landmarks: landmarks.map((point) => {
        const [x, y] = to(point.x, point.y);
        return { x, y };
      }),
    })),
  );
const otherHand = (frames: Hand[][]) => change(frames, (x, y) => [1 - x, y], true);
const nobody: Hand[][] = Array.from({ length: 6 }, () => []);

/** Without the first and last 0.3 s, in which the hand rises and drops. */
const core = (raw: RawFrame[]) => read(raw).slice(3, -3);
const target: MotionReference = { examples: samples.examples.map((raw) => motionExample(at(core(raw)), ASPECT)) };
const unseen = read(samples.unseen);
const judge = (frames: Hand[][], sign = target, aspect = ASPECT) => judgeMotion(sign, at(frames), aspect);

describe("judgeMotion", () => {
  it("accepts an unseen repeat without being told where it starts or ends", () => {
    expect(judge([...nobody, ...unseen, ...nobody]).status).toBe("correct");
  });

  it("accepts it further away, elsewhere in the picture, with the other hand and on a phone", () => {
    expect(judge(change(unseen, (x, y) => [0.1 + x * 0.7, 0.2 + y * 0.7])).status).toBe("correct");
    expect(judge(otherHand(unseen)).status).toBe("correct");
    const onPhone = change(unseen, (x, y) => [0.5 + (x - 0.5) * ASPECT * (16 / 9), y]);
    expect(judge(onPhone, target, 9 / 16).status).toBe("correct");
  });

  it("accepts it when MediaPipe swaps left and right for a moment", () => {
    const swapped = unseen.map((hands, i) => (i % 5 === 3 ? change([hands], (x, y) => [x, y], true)[0] : hands));
    expect(judge(swapped).status).toBe("correct");
  });

  it("accepts it at a slower pace", () => {
    expect(judge(unseen.flatMap((hands, i) => (i % 2 ? [hands, hands] : [hands]))).status).toBe("correct");
  });

  it("rejects another sign and a letter once the hands are gone", () => {
    for (const other of [samples.otherSign, samples.letter]) {
      expect(judge([...read(other), ...nobody])).toEqual({
        status: "wrong",
        hint: "Gerakannya belum mirip, lihat contohnya lagi",
      });
    }
  });

  it("waits while the hands are still busy", () => {
    expect(judge(read(samples.otherSign).slice(0, 8)).status).toBe("moving");
  });

  it("stops waiting when the hands rest in the picture", () => {
    const resting = Array.from({ length: 14 }, () => read(samples.letter)[8]);
    expect(judge(resting).status).toBe("wrong");
  });

  it("asks for the right number of hands", () => {
    const both = (frames: Hand[][]) => {
      const other = otherHand(change(frames, (x, y) => [x * 0.5 + 0.5, y]));
      return change(frames, (x, y) => [x * 0.5 + 0.5, y]).map((hands, i) => [...hands, ...other[i]]);
    };
    const twoHands = { examples: samples.examples.map((raw) => motionExample(at(both(core(raw))), ASPECT)) };
    expect(judge(both(unseen), twoHands).status).toBe("correct");
    expect(judge([...unseen, ...nobody], twoHands)).toEqual({ status: "wrong", hint: "Pakai dua tangan" });
    expect(judge([...both(unseen), ...nobody])).toEqual({ status: "wrong", hint: "Pakai satu tangan saja" });
  });

  it("reports nothing without hands, for a glimpse of one, or for a bystander", () => {
    expect(judgeMotion(target, [], ASPECT)).toEqual({ status: "none" });
    expect(judge(nobody)).toEqual({ status: "none" });
    expect(judge([...unseen.slice(0, 3), ...nobody])).toEqual({ status: "none" });
    expect(judge(change(unseen, (x, y) => [x * 0.2, y * 0.2]))).toEqual({ status: "none" });
  });
});

describe("motionTracker", () => {
  const FIRST = wordMotions.KATA_TOLONG.examples[0];
  /** The stored example itself, as pictures: the camera has to accept it, and give its pictures once. */
  const pictures = (examples: typeof FIRST): Hand[][] =>
    examples.map(({ hands }) =>
      hands.flatMap((flat, side) =>
        flat ? [{
          handedness: side ? ("Right" as const) : ("Left" as const),
          landmarks: [{ x: 0.5, y: 0.6 }, ...Array.from({ length: 20 }, (_, i) => ({ x: 0.5 + (flat[2 * i] * 0.2) / ASPECT, y: 0.6 + flat[2 * i + 1] * 0.2 }))],
        }] : []
      )
    );
  const play = (frames: Hand[][], track = motionTracker("KATA_TOLONG"), from = 0) =>
    frames.map((hands, i) => track({ timestamp: from + i * 100, hands }, ASPECT));

  it("is done when the word is seen, hands over the pictures once, and stays done", () => {
    const track = motionTracker("KATA_TOLONG");
    const seen = play([...pictures(FIRST), ...nobody], track);
    expect(seen.filter((s) => s.held)).toHaveLength(1);
    expect(play(nobody, track, 5000).every((s) => s.view.status === "done" && !s.held)).toBe(true);
  });

  it("shows that it reads, then what is wrong, for another sign", () => {
    const views = play([...read(samples.letter), ...nobody]).map((s) => s.view.status);
    expect(views).toContain("unclear");
    expect(views.at(-1)).toBe("wrong");
    expect(views).not.toContain("done");
  });

  it("does not join movements across a break", () => {
    const track = motionTracker("KATA_TOLONG");
    play(read(samples.letter).slice(0, 8), track);
    expect(play([[]], track, 60_000)[0].view.status).toBe("none");
  });
});
