import type { GestureFrame } from "./contract";

/** One hand at one moment, in palm sizes: 20 points relative to the wrist, then how far the wrist just moved. */
type Hand = number[] | null;

interface Pose {
  /** The signer's left and right hand. */
  hands: [Hand, Hand];
  /** From the left wrist to the right one, when both are seen. */
  apart: [number, number] | null;
}

/** One performance of the sign, one pose every STEP_MS. */
export type MotionExample = Pose[];

export interface MotionReference {
  examples: MotionExample[];
}

export type MotionVerdict =
  /** No hands, or only a glimpse of them. */
  | { status: "none" }
  /** Hands are busy and nothing has matched yet. */
  | { status: "moving" }
  /** The hands went away or came to rest without a match; hint is in Indonesian. */
  | { status: "wrong"; hint: string }
  /** The sign was seen since the hands appeared. Stays so until the caller empties the buffer. */
  | { status: "correct" };

const STEP_MS = 100;
const TRAVEL_STEPS = 3; // the wrist's movement is measured over this many steps
const MOVE_WEIGHT = 0.5;
const ONE_HAND_MISSING = 1;
const SMALL_HAND = 0.12; // palm size / picture height, as in recognizer.ts: smaller is a bystander
const GONE_STEPS = 4;
const REST_STEPS = 10;
const REST_TRAVEL = 0.15;
const MIN_STEPS = 6;
// Set before measuring. Higher finds more repeats, but at 0.6 twice as many other signs pass too.
const MOTION_LIMIT = 0.45;

type Point = { x: number; y: number };
interface Seen {
  wrist: Point;
  size: number;
  shape: number[];
}

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function readHand({ landmarks }: GestureFrame["hands"][number], aspect: number): Seen {
  const points = landmarks.map(({ x, y }) => ({ x: x * aspect, y }));
  const [wrist] = points;
  const size = Math.max(gap(wrist, points[9]), gap(points[5], points[17]));
  return { wrist, size, shape: points.slice(1).flatMap(({ x, y }) => [(x - wrist.x) / size, (y - wrist.y) / size]) };
}

/** The nearest picture to every STEP_MS, with each hand in the place of the signer's left or right one. */
function track(frames: GestureFrame[], aspect: number): (Seen | null)[][] {
  const result: (Seen | null)[][] = [];
  if (!frames.length) return result;
  const last = frames[frames.length - 1].timestamp;
  const steps = Math.floor((last - frames[0].timestamp) / STEP_MS);
  let at = 0;
  for (let step = steps; step >= 0; step--) {
    const moment = last - step * STEP_MS;
    while (at + 1 < frames.length && Math.abs(frames[at + 1].timestamp - moment) <= Math.abs(frames[at].timestamp - moment)) at++;
    const hands = frames[at].hands
      .map((hand) => ({ side: hand.handedness === "Left" ? 0 : 1, seen: readHand(hand, aspect) }))
      .filter(({ seen }) => seen.size >= SMALL_HAND);

    // MediaPipe sometimes swaps or repeats left and right for a moment. A hand is still the same hand when it is
    // where that hand just was, so the name only decides when the place does not.
    const doubt = (side: number, hand: (typeof hands)[number]) => {
      const before = result.slice(-2).findLast((pose) => pose[side])?.[side];
      return (before ? Math.min(gap(before.wrist, hand.seen.wrist) / hand.seen.size, 2) : 1) + (side === hand.side ? 0 : 0.5);
    };
    const asIs = hands.reduce((sum, hand, i) => sum + doubt(hands.length === 2 ? i : 0, hand), 0);
    const swapped = hands.reduce((sum, hand, i) => sum + doubt(hands.length === 2 ? 1 - i : 1, hand), 0);
    const placed = [hands[0]?.seen ?? null, hands[1]?.seen ?? null];
    result.push(asIs <= swapped ? placed : placed.reverse());
  }
  return result;
}

const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
const round = (value: number) => Math.round(value * 100) / 100;

function poses(tracked: (Seen | null)[][]): Pose[] {
  // One size for the whole movement: a palm that turns away looks smaller, but the arm does not move further.
  const size = middle(tracked.flat().flatMap((hand) => (hand ? [hand.size] : [])));
  return tracked.map((now, i) => {
    const hands = now.map((hand, side) => {
      if (!hand) return null;
      const before = tracked.slice(Math.max(0, i - TRAVEL_STEPS), i + 1).find((pose) => pose[side])![side]!;
      const travel = [(hand.wrist.x - before.wrist.x) / size, (hand.wrist.y - before.wrist.y) / size];
      return [...hand.shape, ...travel].map(round);
    }) as Pose["hands"];
    const [left, right] = now;
    return {
      hands,
      apart: left && right && [round((right.wrist.x - left.wrist.x) / size), round((right.wrist.y - left.wrist.y) / size)],
    };
  });
}

/** Turns one recorded performance into an example. Leave raising and lowering the hands out of the recording. */
export const motionExample = (frames: GestureFrame[], aspect: number): MotionExample => poses(track(frames, aspect));

/** The same sign made with the other hand. */
const mirror = (example: MotionExample): MotionExample =>
  example.map(({ hands: [left, right], apart }) => ({
    hands: [right, left].map((hand) => hand && hand.map((v, i) => (i % 2 ? v : -v))) as Pose["hands"],
    apart: apart && [apart[0], -apart[1]],
  }));

function handCost(a: Hand, b: Hand): number {
  if (!a || !b) return a || b ? ONE_HAND_MISSING : 0;
  const between = (i: number) => Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1]);
  let shape = 0;
  for (let i = 0; i < 40; i += 2) shape += between(i);
  return shape / 20 + MOVE_WEIGHT * between(40);
}

const poseCost = (a: Pose, b: Pose) =>
  handCost(a.hands[0], b.hands[0]) +
  handCost(a.hands[1], b.hands[1]) +
  (a.apart && b.apart ? MOVE_WEIGHT * Math.min(Math.hypot(a.apart[0] - b.apart[0], a.apart[1] - b.apart[1]), 1) : 0);

const handsUsed = (example: MotionExample) =>
  Math.max(example.flatMap(({ hands }) => hands.filter(Boolean)).length / example.length, 1);

/**
 * How far the example is from the most similar stretch of the movement, by dynamic time warping. The stretch may start
 * and end anywhere, so no one has to mark it, and it may take half to twice as long as the example.
 */
function nearest(example: MotionExample, movement: Pose[]): number {
  const costs = example.map((pose) => movement.map((other) => poseCost(pose, other)));
  const total = costs.map(() => movement.map(() => Infinity));
  for (let i = 0; i < example.length; i++) {
    for (let j = 0; j < movement.length; j++) {
      const now = costs[i][j];
      if (i === 0) total[i][j] = now;
      if (i > 0 && j > 0) total[i][j] = total[i - 1][j - 1] + now;
      if (i > 0 && j > 1) total[i][j] = Math.min(total[i][j], total[i - 1][j - 2] + (costs[i][j - 1] + now) / 2);
      if (i > 1 && j > 0) total[i][j] = Math.min(total[i][j], total[i - 2][j - 1] + costs[i - 1][j] + now);
    }
  }
  return Math.min(...total[example.length - 1]) / example.length / handsUsed(example);
}

/** Lower is more alike. */
function motionDistance({ examples }: MotionReference, movement: MotionExample): number {
  return Math.min(...examples.flatMap((example) => [nearest(example, movement), nearest(mirror(example), movement)]));
}

/**
 * Looks for the target sign in the latest movement. Give it the pictures of the last 6 to 10 seconds, also those
 * without hands, a few times per second. aspect = width / height.
 *
 * shortcut: hands alone do not show where the body is, so the same movement at the chin and at the chest look equal;
 * add face or pose landmarks when signs that differ only in that must be told apart.
 */
export function judgeMotion(target: MotionReference, frames: GestureFrame[], aspect: number): MotionVerdict {
  const tracked = track(frames, aspect);
  const isSeen = tracked.map((pose) => pose.some(Boolean));
  const end = isSeen.lastIndexOf(true) + 1;
  let start = end;
  while (isSeen.slice(Math.max(0, start - GONE_STEPS), start).some(Boolean)) start--;
  while (start < end && !isSeen[start]) start++;
  if (end - start < MIN_STEPS) return end > start && end === tracked.length ? { status: "moving" } : { status: "none" };

  const movement = poses(tracked.slice(start, end));
  if (motionDistance(target, movement) <= MOTION_LIMIT) return { status: "correct" };

  const gone = tracked.length - end >= GONE_STEPS;
  const latest = movement.slice(-REST_STEPS);
  const resting =
    latest.length === REST_STEPS &&
    latest.every(({ hands }) => hands.every((hand) => !hand || Math.hypot(hand[40], hand[41]) < REST_TRAVEL));
  if (!gone && !resting) return { status: "moving" };

  const wanted = Math.min(...target.examples.map(handsUsed));
  const used = handsUsed(movement);
  if (wanted > 1.6 && used < 1.3) return { status: "wrong", hint: "Pakai dua tangan" };
  if (Math.max(...target.examples.map(handsUsed)) < 1.3 && used > 1.6) return { status: "wrong", hint: "Pakai satu tangan saja" };
  return { status: "wrong", hint: "Gerakannya belum mirip, lihat contohnya lagi" };
}
