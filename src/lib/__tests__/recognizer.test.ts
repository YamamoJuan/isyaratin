import { expect, it } from "vitest";
import type { GestureRequest } from "@/lib/gesture/contract";
import model from "@/lib/server/gesture-model.json";
import { recognize } from "@/lib/server/recognizer";

const SIZE = 0.3;
type Hand = number[] | null;

/** An example of the model as a camera would send it, on a square picture. */
function request(frames: Hand[][], step = 100): GestureRequest {
  return {
    image_width: 100,
    image_height: 100,
    frames: frames.map((sides, i) => ({
      timestamp: 1000 + i * step,
      hands: sides.flatMap((hand, side) =>
        hand
          ? [
              {
                handedness: side ? ("Right" as const) : ("Left" as const),
                landmarks: Array.from({ length: 21 }, (_, p) => ({
                  x: hand[p * 2] * SIZE + hand[42] + 0.5,
                  y: hand[p * 2 + 1] * SIZE + hand[43] + 0.5,
                })),
              },
            ]
          : []
      ),
    })),
  };
}
const examples = model.examples as { label: string; frames: Hand[][] }[];
const seenThroughout = examples.filter(({ frames }) => frames.every((sides) => sides.some(Boolean)));

it("recognises its own examples, also made with the other hand", () => {
  expect(seenThroughout.length).toBeGreaterThan(5);
  for (const { label, frames } of seenThroughout) {
    const same = recognize(request(frames));
    expect(same).toMatchObject({ status: "recognized", predicted_label: label, experimental: true });
    expect((same as { similarity: number }).similarity).toBeGreaterThan(0.99);

    const other = request(frames);
    for (const frame of other.frames)
      frame.hands = frame.hands.map((hand) => ({
        handedness: hand.handedness === "Left" ? "Right" : "Left",
        landmarks: hand.landmarks.map(({ x, y }) => ({ x: 1 - x, y })),
      }));
    expect(recognize(other)).toMatchObject({ status: "recognized", predicted_label: label });
  }
});

it("scores a two-handed gesture like the Python service", () => {
  const { label, frames } = examples.find((e) => e.label === "ANGKA_7")!;
  const moved = frames.map(([left, right]) => [left, right && right.map((v, i) => (i === 42 ? v + 0.2 : v))]);
  const answer = recognize(request(moved)) as { similarity: number };
  expect(answer).toMatchObject({ predicted_label: label });
  expect(answer.similarity).toBeCloseTo(0.9347, 3); // what isyaratin-ml answers to the same request
});

it("answers unknown to another shape, and says when there is too little to judge", () => {
  const { frames } = seenThroughout[0];
  const upsideDown = frames.map((sides) => sides.map((hand) => hand && hand.map((v, i) => (i < 42 ? -v : v))));
  expect(recognize(request(upsideDown))).toMatchObject({ status: "unknown" });

  const refused = (gesture: GestureRequest) => (recognize(gesture) as { reason?: string }).reason;
  expect(refused(request([]))).toBe("too_short");
  expect(refused(request(frames, 10))).toBe("too_short");
  expect(refused(request(frames, 200))).toBe("too_few_frames");
  expect(refused(request(frames.map((sides, i) => (i < 8 ? [null, null] : sides))))).toBe("hand_not_visible");
});
