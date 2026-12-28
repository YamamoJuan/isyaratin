import type { GestureRequest, Recognition } from "@/lib/gesture/contract";
import model from "./gesture-model.json";

/**
 * The recogniser of isyaratin-ml (src/inference and src/training/features.py there), so no Python service is needed.
 * It names the most similar example by dynamic time warping over hand landmarks. Change both sides together; the model
 * file comes from scripts/export_app_model.py in that repository.
 */
const STEPS = 24;
const ONE_HAND_MISSING = 1;
const PLACE_WEIGHT = 0.5;
const SMALL_HAND = 0.12; // palm size / picture height
const MIN_DURATION_S = 0.5;
const MIN_FPS = 7;
const MIN_HAND_SHARE = 0.7;
const MAX_GAP_S = 0.5;

/** 21 points relative to the wrist in palm sizes, then the wrist's place in the picture. Null when not seen. */
type Hand = number[] | null;
/** The signer's left and right hand. */
type Frame = Hand[];

const examples = model.examples as { label: string; frames: Frame[] }[];

function frameFeatures(hands: GestureRequest["frames"][number]["hands"], aspect: number): Frame {
  const result: Frame = [null, null];
  if (hands.length === 2 && hands[0].handedness === hands[1].handedness) return result; // the side is unknown
  for (const { handedness, landmarks } of hands) {
    const points = landmarks.map(({ x, y }) => [(x - 0.5) * aspect, y - 0.5]);
    const between = (a: number, b: number) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
    const size = Math.max(between(0, 9), between(5, 17));
    if (size < SMALL_HAND) continue; // a bystander, or too small to judge
    const [wristX, wristY] = points[0];
    result[handedness === "Left" ? 0 : 1] = [
      ...points.flatMap(([x, y]) => [(x - wristX) / size, (y - wristY) / size]),
      wristX,
      wristY,
    ];
  }
  return result;
}

/** The nearest real frame to each of STEPS evenly spaced moments. Nothing is interpolated. */
function sequence(times: number[], frames: Frame[]): Frame[] {
  const last = times.length - 1;
  return Array.from({ length: STEPS }, (_, step) => {
    const moment = step === STEPS - 1 ? times[last] : times[0] + (step * (times[last] - times[0])) / (STEPS - 1);
    const after = Math.min(Math.max(times.findIndex((t) => t >= moment), 1), last);
    return frames[moment - times[after - 1] < times[after] - moment ? after - 1 : after];
  });
}

/** The same gesture made with the other hand. */
const mirror = (frames: Frame[]) =>
  frames.map(([left, right]) => [right, left].map((hand) => hand && hand.map((v, i) => (i % 2 ? v : -v))));

function handDistance(a: Hand, b: Hand): number {
  if (!a || !b) return a || b ? ONE_HAND_MISSING : 0;
  const gap = (point: number) => Math.hypot(a[point * 2] - b[point * 2], a[point * 2 + 1] - b[point * 2 + 1]);
  let shape = 0;
  for (let point = 1; point <= 20; point++) shape += gap(point);
  return shape / 20 + PLACE_WEIGHT * gap(21);
}

/** Dynamic time warping. */
function gestureDistance(a: Frame[], b: Frame[]): number {
  let previous = [0, ...Array<number>(STEPS).fill(Infinity)];
  for (const one of a) {
    const row = [Infinity];
    b.forEach((other, j) => {
      const cost = handDistance(one[0], other[0]) + handDistance(one[1], other[1]);
      row.push(cost + Math.min(previous[j + 1], row[j], previous[j]));
    });
    previous = row;
  }
  return previous[STEPS] / STEPS;
}

/** Without dividing by this, two-handed gestures would look twice as far apart as one-handed ones. */
const handsInUse = (frames: Frame[]) => Math.max(frames.flat().filter(Boolean).length / STEPS, 1);

export function recognize({ image_width, image_height, frames }: GestureRequest): Recognition {
  const about = { model_version: model.version, experimental: model.experimental };
  const refuse = (reason: "too_short" | "too_few_frames" | "hand_not_visible"): Recognition => ({
    status: "insufficient_data",
    reason,
    ...about,
  });

  const times = frames.map((f) => f.timestamp / 1000);
  const duration = times.length < 2 ? 0 : times[times.length - 1] - times[0];
  if (duration < MIN_DURATION_S) return refuse("too_short");
  if ((times.length - 1) / duration < MIN_FPS) return refuse("too_few_frames");

  const features = frames.map((f) => frameFeatures(f.hands, image_width / image_height));
  const seen = times.filter((_, i) => features[i].some(Boolean));
  const edges = [times[0], ...seen, times[times.length - 1]];
  const longestGap = Math.max(...edges.slice(1).map((t, i) => t - edges[i]));
  if (seen.length / times.length < MIN_HAND_SHARE || longestGap > MAX_GAP_S) return refuse("hand_not_visible");

  const gesture = sequence(times, features);
  const mirrored = mirror(gesture);
  let nearest = { label: "", distance: Infinity };
  for (const { label, frames: example } of examples) {
    const distance =
      Math.min(gestureDistance(gesture, example), gestureDistance(mirrored, example)) /
      Math.max(handsInUse(gesture), handsInUse(example));
    if (distance < nearest.distance) nearest = { label, distance };
  }
  // 1 for an identical gesture, 0.5 at the limit, 0 at twice the limit. Not a probability.
  const similarity = Math.max(0, 1 - nearest.distance / (2 * model.threshold));
  return nearest.distance <= model.threshold
    ? { status: "recognized", predicted_label: nearest.label, similarity, ...about }
    : { status: "unknown", similarity, ...about };
}
