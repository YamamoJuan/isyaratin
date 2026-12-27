import { NextResponse } from "next/server";
import { gestureRequestSchema, MAX_BODY_BYTES, type GestureErrorCode } from "@/lib/gesture/contract";
import { askMlService, isMlServiceOnline } from "@/lib/gesture/mlService";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const HTTP_STATUS: Record<GestureErrorCode, number> = {
  unauthorized: 401,
  too_large: 413,
  invalid_request: 422,
  ml_error: 502,
  ml_unavailable: 503,
  ml_timeout: 504,
};

const refuse = (code: GestureErrorCode) => NextResponse.json({ error: code }, { status: HTTP_STATUS[code] });

/** The body as text, or null as soon as it is larger than allowed, whatever Content-Length claims. */
async function readLimited(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks).toString("utf8");
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

/** Whether recordings can be judged right now, so the page can say so before anyone records. */
export const GET = async () => NextResponse.json({ online: await isMlServiceOnline() });

/**
 * Passes one recorded gesture to the ML service. The model is experimental, so this must stay free of XP, progress and
 * quiz scores, and stores nothing.
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient(); // null in demo mode without Supabase, where every page is open
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return refuse("unauthorized");
  }

  const body = await readLimited(request);
  if (body === null) return refuse("too_large");

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return refuse("invalid_request");
  }
  const gesture = gestureRequestSchema.safeParse(json);
  if (!gesture.success) return refuse("invalid_request");

  const result = await askMlService(gesture.data);
  return result.ok ? NextResponse.json(result.recognition) : refuse(result.code);
}
