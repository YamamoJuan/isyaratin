import type { Recognition } from "@/lib/gesture/contract";

/**
 * What the practical assessment needs from the camera. Nothing implements this yet: it is connected last.
 * Today's code is openHandCamera() in src/lib/gesture/handCamera.ts, which calls onHands for every picture
 * and does not report fps or latency; see T-05 in docs/TECHNICAL_DECISIONS.md.
 */
export interface HandTrackingResult {
  hands: {
    /** MediaPipe's 21 points, as fractions of the picture. */
    landmarks: { x: number; y: number; z: number }[];
    handedness: "Left" | "Right";
    confidence: number;
  }[];
  handCount: number;
  fps: number;
  latencyMs: number;
}

export interface HandTracker {
  processFrame(video: HTMLVideoElement): Promise<HandTrackingResult>;
}

/** One entry of p_details in record_assessment_result(). A visible hand alone never makes a sign verified. */
export interface VerifiedSign {
  /** A label from practical_assessments.tasks. */
  label: string;
  verified: boolean;
  recognition: Recognition;
}

/** Runs on the server. Its findings go to record_assessment_result() with the service role, never through the browser. */
export interface GestureVerifier {
  /** Stored with every result, for example the model version. */
  name: string;
  verify(label: string, frames: HandTrackingResult[]): Promise<VerifiedSign>;
}
