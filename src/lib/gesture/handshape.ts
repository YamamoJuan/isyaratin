import type { GestureFrame } from "./contract";

/** Signs whose fingers can be checked one by one. */
export type ShapeLabel = "ANGKA_1" | "ANGKA_2" | "ANGKA_3" | "ANGKA_4" | "ANGKA_5";

export type ShapeVerdict =
  /** No hand in the picture. */
  | { status: "none" }
  /** A hand is there but cannot be read; hint says what to do, in Indonesian. */
  | { status: "unclear"; hint: string }
  /** What to change, most important first, in Indonesian: "Luruskan jari tengah". Never empty. */
  | { status: "wrong"; fixes: string[] }
  | { status: "correct" };

type Hand = GestureFrame["hands"][number];

/** The four long fingers and the landmark at their base; the tip is three further. Angka n raises the first n. */
const FINGERS = [
  ["telunjuk", 5],
  ["jari tengah", 9],
  ["jari manis", 13],
  ["kelingking", 17],
] as const;

function judgeHand(count: number, hand: Hand, aspect: number): ShapeVerdict {
  const points = hand.landmarks;
  const distance = (a: number, b: number) =>
    Math.hypot((points[a].x - points[b].x) * aspect, points[a].y - points[b].y);

  // Every measure below is a share of the palm, so the size and place of the hand do not matter.
  const palm = Math.max(distance(0, 5), distance(0, 9), distance(0, 17));
  const palmWidth = distance(5, 17);
  if (palm < 0.04) return { status: "unclear", hint: "Dekatkan tangan ke kamera" };

  // MediaPipe guesses the points outside the picture. A few are fine, but past a third the guess is worthless.
  const isOutside = ({ x, y }: Hand["landmarks"][number]) => x < 0 || x > 1 || y < 0 || y > 1;
  const outside = points.filter(isOutside).length;
  const cutOff: ShapeVerdict = { status: "unclear", hint: "Geser tangan ke tengah kamera" };
  // It also draws an unseen finger as folded, so a 4 with the little finger cut off would pass as 3.
  // Folded is only sure when the finger, had it been straight, would have shown up in the picture.
  const unseen = FINGERS.slice(count).some(([, base]) => {
    const beyond = (axis: "x" | "y") => points[base][axis] + 0.7 * (points[base][axis] - points[0][axis]);
    const hidden = points.slice(base, base + 4).filter(isOutside).length > 2;
    return hidden && isOutside({ x: beyond("x"), y: beyond("y") });
  });
  if (outside > 8 || unseen) return cutOff;

  // Fingers toward the camera make the palm look shorter than it is wide.
  if (palmWidth > 1.1 * palm) return { status: "unclear", hint: "Hadapkan telapak tangan ke kamera" };

  const straighten: string[] = [];
  const bend: string[] = [];
  FINGERS.forEach(([name, base], index) => {
    // How far the tip reaches past its base, seen from the wrist: 0.6 to 1.2 when straight, below 0.3 when folded.
    const straight = distance(base + 3, 0) - distance(base, 0) > 0.5 * palm;
    if (index < count && !straight) straighten.push(`Luruskan ${name}`);
    if (index >= count && straight) bend.push(`Tekuk ${name}`);
  });

  // A thumb across the palm ends near the little finger's base: below 1.2 palm widths, against 1.7 when spread.
  // Only 4 and 5 differ by the thumb, so 1 to 3 also accept one that rests beside the hand.
  // Seen from the side the palm has almost no width, hence the lower bound.
  const thumb = distance(4, 17) / Math.max(palmWidth, 0.5 * palm);
  if (count === 5 && thumb < 1.2) straighten.push("Luruskan jempol");
  if (count < 5 && thumb > (count === 4 ? 1.2 : 1.6)) bend.push("Tekuk jempol");

  const fixes = [...straighten, ...bend];
  if (fixes.length === 0) return { status: "correct" };
  // The finger to correct may be one of the guessed ones.
  return outside > 2 ? cutOff : { status: "wrong", fixes };
}

/** Judges one picture. Pure, so the browser and the server give the same answer. aspect = width / height. */
export function judgeShape(label: ShapeLabel, hands: GestureFrame["hands"], aspect: number): ShapeVerdict {
  const effort = (verdict: ShapeVerdict) =>
    verdict.status === "correct" ? 0 : verdict.status === "wrong" ? verdict.fixes.length : 99;
  const count = Number(label.at(-1));
  const [best] = hands.map((hand) => judgeHand(count, hand, aspect)).sort((a, b) => effort(a) - effort(b));
  return best ?? { status: "none" };
}
