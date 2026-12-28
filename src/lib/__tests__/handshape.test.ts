import { describe, expect, it } from "vitest";
import type { GestureFrame } from "../gesture/contract";
import { judgeShape, type ShapeLabel } from "../gesture/handshape";
import recorded from "./handshape-samples.json";

type Hand = GestureFrame["hands"][number];

/** Landmarks MediaPipe found in the team's own 16:9 recordings, one signer. */
const samples = recorded as Record<ShapeLabel | "cutOffAngka4", Hand | Hand[]>;
const ASPECT = 16 / 9;
const LABELS: ShapeLabel[] = ["ANGKA_1", "ANGKA_2", "ANGKA_3", "ANGKA_4", "ANGKA_5"];
const handsOf = (label: ShapeLabel) => samples[label] as Hand[];

const move = (hand: Hand, to: (x: number, y: number) => [number, number]): Hand => ({
  ...hand,
  landmarks: hand.landmarks.map(({ x, y }) => {
    const [newX, newY] = to(x, y);
    return { x: newX, y: newY };
  }),
});
const mirror = (hand: Hand): Hand => ({
  ...move(hand, (x, y) => [1 - x, y]),
  handedness: hand.handedness === "Left" ? "Right" : "Left",
});
const shrink = (hand: Hand, scale: number) => move(hand, (x, y) => [0.4 + x * scale, 0.3 + y * scale]);
const turn = (hand: Hand, degrees: number) => {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return move(shrink(hand, 0.4), (x, y) => {
    const [dx, dy] = [(x - 0.5) * ASPECT, y - 0.5];
    return [0.5 + (dx * cos - dy * sin) / ASPECT, 0.5 + dx * sin + dy * cos];
  });
};
/** The same hand in a tall phone picture. */
const PHONE = 9 / 16;
const onPhone = (hand: Hand) =>
  move(hand, (x, y) => [0.5 + ((x - hand.landmarks[9].x) * 0.5 * ASPECT) / PHONE, 0.5 + (y - hand.landmarks[9].y) * 0.5]);

describe("judgeShape", () => {
  for (const shown of LABELS) {
    it(`accepts ${shown} for itself only`, () => {
      expect(handsOf(shown).length).toBeGreaterThan(3);
      for (const hand of handsOf(shown)) {
        for (const asked of LABELS) {
          expect(judgeShape(asked, [hand], ASPECT).status === "correct", `asked ${asked}`).toBe(asked === shown);
        }
      }
    });

    it(`accepts ${shown} mirrored, small, turned and on a phone`, () => {
      for (const hand of handsOf(shown)) {
        expect(judgeShape(shown, [mirror(hand)], ASPECT)).toEqual({ status: "correct" });
        expect(judgeShape(shown, [shrink(hand, 0.2)], ASPECT)).toEqual({ status: "correct" });
        expect(judgeShape(shown, [turn(hand, 30)], ASPECT)).toEqual({ status: "correct" });
        expect(judgeShape(shown, [turn(hand, -30)], ASPECT)).toEqual({ status: "correct" });
        expect(judgeShape(shown, [onPhone(hand)], PHONE)).toEqual({ status: "correct" });
      }
    });
  }

  it("names the finger to change", () => {
    const fixes = (asked: ShapeLabel, shown: ShapeLabel) => judgeShape(asked, [handsOf(shown)[0]], ASPECT);
    expect(fixes("ANGKA_2", "ANGKA_1")).toEqual({ status: "wrong", fixes: ["Luruskan jari tengah"] });
    expect(fixes("ANGKA_1", "ANGKA_2")).toEqual({ status: "wrong", fixes: ["Tekuk jari tengah"] });
    expect(fixes("ANGKA_2", "ANGKA_3")).toEqual({ status: "wrong", fixes: ["Tekuk jari manis"] });
    expect(fixes("ANGKA_4", "ANGKA_3")).toEqual({ status: "wrong", fixes: ["Luruskan kelingking"] });
    expect(fixes("ANGKA_4", "ANGKA_5")).toEqual({ status: "wrong", fixes: ["Tekuk jempol"] });
    expect(fixes("ANGKA_5", "ANGKA_4")).toEqual({ status: "wrong", fixes: ["Luruskan jempol"] });
  });

  it("judges the best of two hands, in either order", () => {
    const [right, wrong] = [handsOf("ANGKA_2")[0], mirror(handsOf("ANGKA_5")[0])];
    const cutOff = samples.cutOffAngka4 as Hand;
    expect(judgeShape("ANGKA_2", [wrong, right], ASPECT)).toEqual({ status: "correct" });
    expect(judgeShape("ANGKA_2", [right, wrong], ASPECT)).toEqual({ status: "correct" });
    expect(judgeShape("ANGKA_2", [cutOff, right], ASPECT)).toEqual({ status: "correct" });
    expect(judgeShape("ANGKA_2", [cutOff, handsOf("ANGKA_3")[0]], ASPECT).status).toBe("wrong");
  });

  it("says when there is no hand", () => {
    expect(judgeShape("ANGKA_1", [], ASPECT)).toEqual({ status: "none" });
  });

  it("gives one instruction for a hand it cannot read", () => {
    const four = samples.cutOffAngka4 as Hand;
    const hint = { status: "unclear", hint: "Geser tangan ke tengah kamera" };
    for (const asked of LABELS) expect(judgeShape(asked, [four], ASPECT)).toEqual(hint);

    const [one] = handsOf("ANGKA_1");
    expect(judgeShape("ANGKA_1", [shrink(one, 0.05)], ASPECT)).toEqual({
      status: "unclear",
      hint: "Dekatkan tangan ke kamera",
    });
    // Pointing at the camera squeezes the hand from wrist to fingertips.
    expect(judgeShape("ANGKA_1", [move(one, (x, y) => [x, 0.5 + (y - 0.5) * 0.2])], ASPECT)).toEqual({
      status: "unclear",
      hint: "Hadapkan telapak tangan ke kamera",
    });
  });
});
