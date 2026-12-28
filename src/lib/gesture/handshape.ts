import type { GestureFrame } from "./contract";
import letterPoses from "./letterPoses.json";

/** Signs whose fingers can be checked. */
export type ShapeLabel = `ANGKA_${1 | 2 | 3 | 4 | 5}` | `HURUF_${string}`;

/**
 * How the team's signer holds each letter: a few pictures per letter, each with one or two hands of 21 points, in palms.
 * Of two hands, the signer's right one comes first. "other" has hands that are none of these letters, such as numbers.
 */
const POSES = Object.fromEntries(
  Object.entries(letterPoses).map(([letter, poses]) => [
    letter,
    poses.map((pose) =>
      pose.map((flat) => Array.from({ length: 21 }, (_, i) => ({ x: flat[2 * i] / 100, y: flat[2 * i + 1] / 100 })))
    ),
  ])
);

/**
 * Whether the app can check this sign.
 * Not J, which is a moving I. Not M, N, U, Y and Z: in the team's own recordings MediaPipe often finds no hand, or not
 * the hand that makes the letter.
 */
export const isShapeLabel = (label: string): label is ShapeLabel =>
  /^ANGKA_[1-5]$/.test(label) || label === "HURUF_V" || (/^HURUF_[A-Z]$/.test(label) && Object.hasOwn(POSES, label.slice(6)));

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

type Point = Hand["landmarks"][number];
/** Something that is not like the example. Up to an error of 1 it is accepted. */
type Difference = { error: number; fix: string };

const LETTER_FINGERS = [["jempol", 1], ...FINGERS] as const;
/** How far a finger or the other hand may be off, in palms, and how far a hand may be turned, in radians. */
const FINGER_TOLERANCE = 0.55;
const PLACE_TOLERANCE = 0.7;
const TURN_TOLERANCE = 0.7;
/** Another letter wins when its error is below this share of the error of the letter asked for. */
const RIVAL_SHARE = 0.7;
/** Two hands closer than this, in palms, belong to one sign. */
const TOGETHER = 2.5;
/** Two-handed, but MediaPipe hardly ever sees the hand below, so only the upper one is checked. */
const HELPER_UNSEEN = new Set(["T"]);

const middle = (points: Point[]): Point => ({
  x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
  y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
});
// Runs thousands of times per picture, and Math.hypot is several times slower.
const gap = (a: Point, b: Point) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
const palmOf = (points: Point[]) => Math.max(...[5, 9, 17].map((base) => gap(points[0], points[base])));

/** Lays the hand over the example, whatever its place, size and angle, and compares finger by finger. */
function compareHand(hand: Point[], example: Point[], side: string) {
  const [from, to] = [middle(hand), middle(example)];
  let [along, across, size] = [0, 0, 0];
  hand.forEach(({ x, y }, i) => {
    const hx = x - from.x;
    const hy = y - from.y;
    const ex = example[i].x - to.x;
    const ey = example[i].y - to.y;
    along += hx * ex + hy * ey;
    across += hx * ey - hy * ex;
    size += hx * hx + hy * hy;
  });
  const scale = Math.sqrt(example.reduce((sum, point) => sum + gap(point, to) ** 2, 0) / size);
  /** The angle that turns the hand into the example. */
  const turn = Math.atan2(across, along);
  const [cos, sin] = [Math.cos(turn) * scale, Math.sin(turn) * scale];
  const laid = hand.map(({ x, y }) => ({
    x: to.x + (x - from.x) * cos - (y - from.y) * sin,
    y: to.y + (x - from.x) * sin + (y - from.y) * cos,
  }));

  const fingers = LETTER_FINGERS.map(([name, base]): Difference => {
    const miss = (joint: number) => gap(laid[base + joint], example[base + joint]);
    const off = Math.max(miss(1), miss(2), miss(3));
    const longer = gap(laid[base + 3], laid[0]) - gap(example[base + 3], example[0]);
    const verb = Math.abs(longer) < 0.25 ? "Geser" : longer > 0 ? "Tekuk" : "Luruskan";
    return { error: off / FINGER_TOLERANCE, fix: `${verb} ${name}${side}` };
  });
  return { fingers, turn };
}

type Match = { shape: Difference[]; turns: Difference[]; used: Point[][] };
const worst = (differences: Difference[]) => Math.max(...differences.map(({ error }) => error));

function comparePose(hands: Point[][], pose: Point[][], mirrored: boolean): Omit<Match, "used"> {
  const sides = pose.length === 1 ? [""] : mirrored ? [" kiri", " kanan"] : [" kanan", " kiri"];
  const compared = hands.map((hand, i) => compareHand(hand, pose[i], sides[i]));
  const shape = compared.flatMap(({ fingers }) => fingers);
  const turns = compared.map(({ turn }, i) => ({
    error: Math.abs(turn) / TURN_TOLERANCE,
    fix: `Putar tangan${sides[i]} seperti contoh`,
  }));
  if (pose.length === 1) return { shape, turns };

  // Where the second hand is, seen from the first, had the user not leaned to one side.
  const palm = (palmOf(hands[0]) + palmOf(hands[1])) / 2;
  const [first, second, exampleFirst, exampleSecond] = [...hands, ...pose].map(middle);
  const lean = (compared[0].turn + compared[1].turn) / 2;
  const [dx, dy] = [(second.x - first.x) / palm, (second.y - first.y) / palm];
  const [x, y] = [dx * Math.cos(lean) - dy * Math.sin(lean), dx * Math.sin(lean) + dy * Math.cos(lean)];
  const [wantedX, wantedY] = [exampleSecond.x - exampleFirst.x, exampleSecond.y - exampleFirst.y];
  const place = {
    error: Math.hypot(x - wantedX, y - wantedY) / PLACE_TOLERANCE,
    fix:
      Math.abs(y - wantedY) > Math.abs(x - wantedX)
        ? `${y > wantedY ? "Turunkan" : "Naikkan"} tangan${sides[0]}`
        : `${Math.abs(x) > Math.abs(wantedX) ? "Dekatkan" : "Jauhkan"} kedua tangan`,
  };
  return { shape: [place, ...shape], turns };
}

/** The picture of the letter that the hands resemble most. Undefined if the letter needs a hand that is not in view. */
function closest(letter: string, hands: Point[][]): Match | undefined {
  const poses = POSES[letter];
  // With one hand in view, the pictures in which MediaPipe lost the other hand still tell whether that one is right.
  const size = hands.length > 1 && poses.some((pose) => pose.length > 1) ? 2 : 1;
  const orders = hands.length > 1 ? [hands, [...hands].reverse()] : [hands];
  const matches = poses
    .filter((pose) => pose.length === size)
    .flatMap((pose) =>
      orders.flatMap((order) =>
        [false, true].map((mirrored) => {
          const used = order.slice(0, size);
          const seen = mirrored ? used.map((hand) => hand.map(({ x, y }) => ({ x: -x, y }))) : used;
          return { ...comparePose(seen, pose, mirrored), used };
        })
      )
    );
  const error = ({ shape, turns }: Match) => worst([...shape, ...turns]);
  return matches.sort((a, b) => error(a) - error(b))[0];
}

function judgeLetter(letter: string, found: Hand[], aspect: number): ShapeVerdict {
  const scaled = found.map(({ landmarks }) => landmarks.map(({ x, y }) => ({ x: x * aspect, y })));
  // MediaPipe sometimes finds the same hand twice.
  const hands = scaled.filter(
    (hand, i) => !scaled.slice(0, i).some((other) => gap(middle(hand), middle(other)) < 0.4 * palmOf(other))
  );
  if (hands.length === 0) return { status: "none" };

  const match = closest(letter, hands);
  const used = match?.used ?? hands;
  if (used.some((hand) => palmOf(hand) < 0.04)) return { status: "unclear", hint: "Dekatkan tangan ke kamera" };
  const outside = Math.max(...used.map((hand) => hand.filter(({ x, y }) => x < 0 || x > aspect || y < 0 || y > 1).length));
  const cutOff: ShapeVerdict = { status: "unclear", hint: "Geser tangan ke tengah kamera" };
  if (outside > 8) return cutOff;
  if (!match) return { status: "wrong", fixes: ["Pakai dua tangan"] };

  // Being tolerant, two letters can both fit. Then the hands count as the one whose shape they resemble clearly more.
  const resembles = (other: string) => {
    const rival = closest(other, hands);
    return (
      !!rival &&
      rival.used.length >= used.length &&
      worst(rival.turns) <= 1 &&
      worst(rival.shape) < RIVAL_SHARE * worst(match.shape)
    );
  };
  const wrong = [...match.shape, ...match.turns].filter(({ error }) => error > 1);
  if (wrong.length === 0 && Object.keys(POSES).some((other) => other !== letter && resembles(other)))
    wrong.push(...match.shape.filter(({ error }) => error === worst(match.shape)));
  // C is also one hand of D, and E one hand of B.
  const oneHanded = POSES[letter].every((pose) => pose.length === 1) && !HELPER_UNSEEN.has(letter);
  if (oneHanded && hands.length > 1 && gap(middle(hands[0]), middle(hands[1])) < TOGETHER * palmOf(used[0]))
    return { status: "wrong", fixes: ["Pakai satu tangan"] };
  if (wrong.length > 0) {
    if (outside > 2) return cutOff;
    return { status: "wrong", fixes: wrong.sort((a, b) => b.error - a.error).map(({ fix }) => fix) };
  }
  return { status: "correct" };
}

/** Judges one picture. Pure, so the browser and the server give the same answer. aspect = width / height. */
export function judgeShape(label: ShapeLabel, hands: GestureFrame["hands"], aspect: number): ShapeVerdict {
  if (label.startsWith("HURUF_") && label !== "HURUF_V") return judgeLetter(label.slice(6), hands, aspect);
  const effort = (verdict: ShapeVerdict) =>
    verdict.status === "correct" ? 0 : verdict.status === "wrong" ? verdict.fixes.length : 99;
  // V is made with the same fingers as 2.
  const count = label === "HURUF_V" ? 2 : Number(label.at(-1));
  const [best] = hands.map((hand) => judgeHand(count, hand, aspect)).sort((a, b) => effort(a) - effort(b));
  return best ?? { status: "none" };
}
