import { z } from "zod";

/** The input and output of the recognition service in isyaratin-ml (docs/integration.md there). */

export const MAX_FRAMES = 600;
export const MAX_GESTURE_MS = 10_000;
export const MAX_BODY_BYTES = 4_000_000;

/** Fractions of the picture. A hand can stick out a little; pixel values cannot pass. */
const coordinate = z.number().min(-2).max(3);

const handSchema = z.strictObject({
  /** MediaPipe's categoryName, unchanged. Swapping it breaks recognition. */
  handedness: z.enum(["Left", "Right"]),
  landmarks: z.array(z.strictObject({ x: coordinate, y: coordinate })).length(21),
});

const frameSchema = z.strictObject({
  /** Milliseconds, any starting point. */
  timestamp: z.number().finite().min(0),
  /** Empty when no hand was found. Never leave the frame out. */
  hands: z.array(handSchema).max(2),
});

export const gestureRequestSchema = z.strictObject({
  image_width: z.number().int().min(1).max(10_000),
  image_height: z.number().int().min(1).max(10_000),
  frames: z
    .array(frameSchema)
    .max(MAX_FRAMES)
    .refine((frames) => frames.every((f, i) => i === 0 || f.timestamp > frames[i - 1].timestamp), {
      message: "timestamps must increase",
    })
    .refine((frames) => frames.length === 0 || frames[frames.length - 1].timestamp - frames[0].timestamp <= MAX_GESTURE_MS, {
      message: "gesture is too long",
    }),
});

/** Other fields the service sends, such as its debugging list of nearest labels, are dropped. */
const answer = { model_version: z.string(), experimental: z.boolean() };
const similarity = z.number().min(0).max(1);

export const recognitionSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("recognized"), predicted_label: z.string().min(1), similarity, ...answer }),
  z.object({ status: z.literal("unknown"), similarity, ...answer }),
  z.object({
    status: z.literal("insufficient_data"),
    reason: z.enum(["too_short", "too_few_frames", "hand_not_visible"]),
    ...answer,
  }),
]);

export type GestureFrame = z.infer<typeof frameSchema>;
export type GestureRequest = z.infer<typeof gestureRequestSchema>;
export type Recognition = z.infer<typeof recognitionSchema>;

export type GestureErrorCode =
  | "unauthorized"
  | "too_large"
  | "invalid_request"
  | "ml_unavailable"
  | "ml_timeout"
  | "ml_error";
