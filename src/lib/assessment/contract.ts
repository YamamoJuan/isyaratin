import { z } from "zod";
import { gestureRequestSchema } from "@/lib/gesture/contract";
import type { Reward } from "@/types/lms";

/** What the exam page and /api/assessment send each other. */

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
