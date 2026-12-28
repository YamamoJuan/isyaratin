import { recognize } from "@/lib/server/recognizer";
import { recognitionSchema, type GestureErrorCode, type GestureRequest, type Recognition } from "./contract";

const TIMEOUT_MS = 5000;
const HEALTH_TIMEOUT_MS = 2000;

/** Without an address the app recognises gestures itself, with the same model. */
const serviceUrl = (path: string) => new URL(path, process.env.ML_SERVICE_URL);

type Result = { ok: true; recognition: Recognition } | { ok: false; code: GestureErrorCode };

/** Server only: the browser never learns the address of the Python service. */
export async function askMlService(gesture: GestureRequest): Promise<Result> {
  if (!process.env.ML_SERVICE_URL) return { ok: true, recognition: recognize(gesture) };
  try {
    const response = await fetch(serviceUrl("/v1/recognize"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gesture),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (response.status === 422) return { ok: false, code: "invalid_request" };
    if (!response.ok) {
      console.error(`ML service answered ${response.status}`);
      return { ok: false, code: "ml_error" };
    }
    const parsed = recognitionSchema.safeParse(await response.json());
    if (!parsed.success) {
      console.error("ML service sent an unexpected answer", parsed.error.issues);
      return { ok: false, code: "ml_error" };
    }
    return { ok: true, recognition: parsed.data };
  } catch (error) {
    if (error instanceof SyntaxError) return { ok: false, code: "ml_error" };
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    console.error("ML service not reachable:", error instanceof Error ? error.message : error);
    return { ok: false, code: timedOut ? "ml_timeout" : "ml_unavailable" };
  }
}

export async function isMlServiceOnline(): Promise<boolean> {
  if (!process.env.ML_SERVICE_URL) return true;
  try {
    const response = await fetch(serviceUrl("/health"), {
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false; // Not running is an answer here, not an error.
  }
}
