import type { HandLandmarkerResult } from "@mediapipe/tasks-vision";
import { MAX_FRAMES, type GestureFrame } from "./contract";
import type { ShapeVerdict } from "./handshape";

/** Hands exactly as MediaPipe reports them, for the unmirrored camera picture. */
export function toFrame(result: HandLandmarkerResult, timestamp: number): GestureFrame {
  return {
    timestamp,
    hands: result.landmarks.map((points, i) => ({
      handedness: result.handedness[i][0].categoryName as "Left" | "Right",
      landmarks: points.map(({ x, y }) => ({ x, y })),
    })),
  };
}

/** How long a sign must be held. Time, not a number of pictures, so slow devices can do it too. */
export const HOLD_MS = 1000;
const WINDOW_MS = 400;
/** Slow devices see fewer than this in WINDOW_MS; one bad picture must not count for much there either. */
const MIN_PICTURES = 3;

export type SignView =
  | Exclude<ShapeVerdict, { status: "correct" }>
  | { status: "correct"; /** 0 to 1, in tenths. */ progress: number }
  | { status: "done" };

/** The most common value. What is on screen gets a head start, so that a close call does not flicker. */
function settle<T extends string>(values: T[], shown?: string): T {
  const votes = new Map<T, number>();
  for (const value of values) votes.set(value, (votes.get(value) ?? (value === shown ? values.length / 4 : 0)) + 1);
  return [...votes].reduce((best, next) => (next[1] > best[1] ? next : best))[0];
}

/**
 * Turns the verdicts of single pictures into steady feedback for one sign.
 * Gives the pictures of the hold once, when the sign was held long enough, and stays done after that.
 */
export function signTracker() {
  let recent: { frame: GestureFrame; verdict: ShapeVerdict }[] = [];
  let hold: GestureFrame[] = [];
  let view: SignView = { status: "none" };

  return (frame: GestureFrame, verdict: ShapeVerdict): { view: SignView; held?: GestureFrame[] } => {
    if (view.status === "done") return { view };
    const time = frame.timestamp;
    // The page was in the background: what was seen before says nothing about now.
    if (recent.length > 0 && time - recent[recent.length - 1].frame.timestamp > 2 * HOLD_MS) recent = hold = [];
    recent = [...recent, { frame, verdict }].filter(
      (r, i, all) => time - r.frame.timestamp <= WINDOW_MS || i >= all.length - MIN_PICTURES
    );

    const verdicts = recent.map((r) => r.verdict);
    const status = settle(verdicts.map((v) => v.status), view.status);

    if (status !== "correct") hold = [];
    // The hold starts at the first correct picture, not when the majority has caught up.
    else if (hold.length === 0) hold = recent.slice(verdicts.findIndex((v) => v.status === "correct")).map((r) => r.frame);
    else hold = [...hold, frame].slice(-MAX_FRAMES);

    if (status === "correct") {
      const share = (time - hold[0].timestamp) / HOLD_MS;
      if (share >= 1 && verdict.status === "correct") {
        view = { status: "done" };
        return { view, held: hold };
      }
      view = { status, progress: Math.min(10, Math.floor(share * 10)) / 10 };
    } else if (status === "unclear") {
      const hints = verdicts.flatMap((v) => (v.status === "unclear" ? [v.hint] : []));
      view = { status, hint: settle(hints, view.status === "unclear" ? view.hint : undefined) };
    } else if (status === "wrong") {
      const shown = view.status === "wrong" ? view.fixes : [];
      const fixes = verdicts.flatMap((v) => (v.status === "wrong" ? [v.fixes] : []));
      const first = settle(fixes.map((f) => f[0]), shown[0]);
      const second = settle(fixes.filter((f) => f[0] === first).map((f) => f[1] ?? ""), shown[1] ?? "");
      view = { status, fixes: second ? [first, second] : [first] };
    } else {
      view = { status };
    }
    return { view };
  };
}
