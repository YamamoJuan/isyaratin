import { z } from "zod";
import { gestureRequestSchema } from "@/lib/gesture/contract";
import type { ShapeLabel } from "@/lib/gesture/handshape";
import type { Reward } from "@/types/lms";

/** What the exam page and /api/assessment send each other. */

const CHECKABLE: Record<ShapeLabel, true> = { ANGKA_1: true, ANGKA_2: true, ANGKA_3: true, ANGKA_4: true, ANGKA_5: true };

/** Whether the app can check this sign. An exam with any other sign cannot be taken. */
export const isCheckable = (label: string): label is ShapeLabel => Object.hasOwn(CHECKABLE, label);

export const examRequestSchema = z.strictObject({
  attempt_id: z.string().uuid(),
  /** The pictures of each hold, by label. A skipped sign is left out. */
  signs: z.record(gestureRequestSchema),
});

export type ExamRequest = z.infer<typeof examRequestSchema>;

export interface ExamResult {
  passed: boolean;
  score: number;
  /** Labels of the signs that were not accepted. */
  failed: string[];
  /** Null when the result was already recorded and is only sent again. */
  reward: Omit<Reward, "current_streak"> | null;
}

export type ExamErrorCode =
  | "unavailable"
  | "unauthorized"
  | "too_large"
  | "invalid_request"
  | "not_found"
  /** Replaced by a newer attempt, or the exam was closed. */
  | "attempt_closed"
  | "failed";
