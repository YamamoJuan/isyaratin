import type { HandLandmarkerResult } from "@mediapipe/tasks-vision";
import {
  recognitionSchema,
  type GestureErrorCode,
  type GestureFrame,
  type GestureRequest,
  type Recognition,
} from "./contract";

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

/** Drops the time before the hand appears and after it leaves. Gaps in between stay, for the service to judge. */
export function trimEmptyEnds(frames: GestureFrame[]): GestureFrame[] {
  const first = frames.findIndex((frame) => frame.hands.length > 0);
  if (first < 0) return frames;
  let end = frames.length;
  while (frames[end - 1].hands.length === 0) end--;
  return frames.slice(first, end);
}

const ERROR_CODES: readonly string[] = [
  "unauthorized",
  "too_large",
  "invalid_request",
  "ml_unavailable",
  "ml_timeout",
  "ml_error",
] satisfies GestureErrorCode[];

export type SendProblem = GestureErrorCode | "backend_unavailable";
export type SendResult = { recognition: Recognition } | { problem: SendProblem };

export async function sendGesture(gesture: GestureRequest): Promise<SendResult> {
  try {
    const response = await fetch("/api/gesture/recognize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gesture),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await response.json();
    if (response.ok) return { recognition: recognitionSchema.parse(body) };
    return { problem: ERROR_CODES.includes(body?.error) ? body.error : "backend_unavailable" };
  } catch (error) {
    console.error("Gesture could not be sent:", error);
    return { problem: "backend_unavailable" };
  }
}
