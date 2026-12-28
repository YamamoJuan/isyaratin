import { describe, expect, it } from "vitest";
import type { GestureFrame } from "../gesture/contract";
import { isShapeLabel, judgeShape, type ShapeLabel } from "../gesture/handshape";
import recorded from "./handshape-samples.json";

type Hand = GestureFrame["hands"][number];

/** Landmarks MediaPipe found in the team's own 16:9 recordings, one signer. */
const samples = recorded as unknown as Record<ShapeLabel | "cutOffAngka4", Hand | Hand[]>;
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

/** Letters by lesson package, without those the app does not check. One picture from each of two takes. */
const PACKAGES = ["ABCDE", "FGHI", "KLO", "PQRST", "VWX"].map((letters) => [...letters].map((l) => `HURUF_${l}` as const));
const pictures = recorded as unknown as Record<`HURUF_${string}`, Hand[][]>;

describe("judgeShape for letters", () => {
  const status = (asked: ShapeLabel, hands: Hand[]) => judgeShape(asked, hands, ASPECT).status;
  const fixes = (asked: ShapeLabel, hands: Hand[]) => {
    const verdict = judgeShape(asked, hands, ASPECT);
    return verdict.status === "wrong" ? verdict.fixes : [verdict.status];
  };

  for (const letters of PACKAGES) {
    for (const shown of letters) {
      it(`accepts ${shown} for itself only`, () => {
        for (const hands of pictures[shown]) {
          for (const asked of letters) {
            // V is two raised fingers, which one hand of another letter may also show.
            if (asked === "HURUF_V" && shown !== asked) continue;
            expect(status(asked, hands) === "correct", `asked ${asked}`).toBe(asked === shown);
          }
        }
      });

      it(`accepts ${shown} mirrored, small, turned and with the hands in the other order`, () => {
        for (const hands of pictures[shown]) {
          expect(status(shown, hands.map(mirror))).toBe("correct");
          expect(status(shown, hands.map((hand) => shrink(hand, 0.3)))).toBe("correct");
          expect(status(shown, hands.map((hand) => turn(hand, 15)))).toBe("correct");
          expect(status(shown, hands.map((hand) => turn(hand, -15)))).toBe("correct");
          expect(status(shown, [...hands].reverse())).toBe("correct");
        }
      });
    }
  }

  it("does not take an open hand or a number for another letter", () => {
    for (const asked of PACKAGES.flat()) {
      if (asked === "HURUF_V") continue;
      for (const shown of ["ANGKA_1", "ANGKA_2", "ANGKA_3", "ANGKA_5"] as const) {
        // E is a 3 on its side, so only the angle differs.
        expect(status(asked, [handsOf(shown)[0]]), `${asked} for ${shown}`).not.toBe("correct");
      }
    }
  });

  it("asks for the number of hands the letter needs", () => {
    const [d] = pictures.HURUF_D;
    expect(fixes("HURUF_D", [d[0]])).toEqual(["Pakai dua tangan"]);
    expect(fixes("HURUF_C", d)).toEqual(["Pakai satu tangan"]);
    const [c] = pictures.HURUF_C;
    const resting = move(shrink(handsOf("ANGKA_5")[0], 0.2), (x, y) => [x + 0.4, y + 0.3]);
    expect(status("HURUF_C", [...c, resting])).toBe("correct");
  });

  it("counts a hand that was found twice as one", () => {
    const [c] = pictures.HURUF_C;
    expect(status("HURUF_C", [...c, ...c])).toBe("correct");
    const [d] = pictures.HURUF_D;
    expect(fixes("HURUF_D", [d[0], d[0]])).toEqual(["Pakai dua tangan"]);
  });

  it("accepts K when the other hand is lost", () => {
    const [k] = pictures.HURUF_K;
    expect(k.some((hand) => status("HURUF_K", [hand]) === "correct")).toBe(true);
  });

  it("names the user's own hand", () => {
    // The signer holds B with three fingers on the right hand, and the index finger on the left.
    const [b] = pictures.HURUF_B;
    const bent = b.map((hand) =>
      hand.handedness === "Left" ? { ...hand, landmarks: hand.landmarks.map((p, i) => (i > 6 && i < 9 ? hand.landmarks[5] : p)) } : hand
    );
    expect(fixes("HURUF_B", bent)[0]).toBe("Luruskan telunjuk kiri");
    expect(fixes("HURUF_B", bent.map(mirror))[0]).toBe("Luruskan telunjuk kanan");
  });

  it("asks to bring hands together that are apart", () => {
    const [a] = pictures.HURUF_A;
    const apart = a.map((hand) => move(shrink(hand, 0.4), (x, y) => [x + (hand.handedness === "Left" ? 0.2 : 0), y]));
    expect(fixes("HURUF_A", apart)).toEqual(["Dekatkan kedua tangan"]);
  });

  it("gives one instruction for hands it cannot read", () => {
    const [c] = pictures.HURUF_C;
    expect(judgeShape("HURUF_C", [], ASPECT)).toEqual({ status: "none" });
    const far = c.map((hand) => shrink(hand, 0.05));
    expect(judgeShape("HURUF_C", far, ASPECT)).toEqual({ status: "unclear", hint: "Dekatkan tangan ke kamera" });
    const cutOff = c.map((hand) => move(hand, (x, y) => [x - hand.landmarks[9].x - 0.1, y]));
    expect(judgeShape("HURUF_C", cutOff, ASPECT)).toEqual({ status: "unclear", hint: "Geser tangan ke tengah kamera" });
  });
});

it("knows which signs it can check", () => {
  for (const label of [...LABELS, ...PACKAGES.flat()]) expect(isShapeLabel(label), label).toBe(true);
  for (const letter of "JMNUYZ") expect(isShapeLabel(`HURUF_${letter}`), letter).toBe(false);
  for (const label of ["ANGKA_6", "HURUF_other", "HURUF_", "MAKAN"]) expect(isShapeLabel(label), label).toBe(false);
});
