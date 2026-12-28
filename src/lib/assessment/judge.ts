import type { GestureRequest } from "@/lib/gesture/contract";
import { judgeShape, type ShapeLabel } from "@/lib/gesture/handshape";

/** A little under the second the camera asks for. */
const MIN_HOLD_MS = 900;
/** Two pictures a second apart show no hold. Slow phones still reach three. */
const MIN_PICTURES = 3;
const MIN_CORRECT = 2 / 3;

/** One entry of p_details in record_assessment_result(). */
export interface JudgedSign {
  label: ShapeLabel;
  verified: boolean;
  pictures: number;
  correct: number;
  held_ms: number;
}

/**
 * Judges one held sign. The page asks first, but only the same judgement on the server counts. That catches a changed or
 * broken page, not a determined cheat: the points come from the learner's browser, so they can be made up.
 */
export function judgeHold(label: ShapeLabel, held?: GestureRequest): JudgedSign {
  const frames = held?.frames ?? [];
  const aspect = held ? held.image_width / held.image_height : 1;
  const correct = frames.filter(({ hands }) => judgeShape(label, hands, aspect).status === "correct").length;
  const heldMs = frames.length ? Math.round(frames[frames.length - 1].timestamp - frames[0].timestamp) : 0;
  return {
    label,
    verified: heldMs >= MIN_HOLD_MS && frames.length >= MIN_PICTURES && correct >= frames.length * MIN_CORRECT,
    pictures: frames.length,
    correct,
    held_ms: heldMs,
  };
}
