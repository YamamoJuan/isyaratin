import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { examRequestSchema, type ExamErrorCode, type ExamResult } from "@/lib/assessment/contract";
import { judgeHold, type JudgedSign } from "@/lib/assessment/judge";
import { MAX_BODY_BYTES } from "@/lib/gesture/contract";
import { isShapeLabel } from "@/lib/gesture/handshape";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const HTTP_STATUS: Record<ExamErrorCode, number> = {
  unauthorized: 401,
  not_found: 404,
  attempt_closed: 409,
  too_large: 413,
  invalid_request: 422,
  failed: 502,
  unavailable: 503,
};

const refuse = (code: ExamErrorCode) => NextResponse.json({ error: code }, { status: HTTP_STATUS[code] });

/** Only this key may record a result. It passes every access rule, so it stays inside this file. */
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY;

/** The body as text, or null as soon as it is larger than allowed. The same as in /api/gesture/recognize. */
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

interface Attempt {
  status: string;
  assessment: { integration_status: string; tasks: { label: string }[] };
  result: { passed: boolean; score: number; details: JudgedSign[] } | null;
}

const failedLabels = (details: JudgedSign[]) => details.filter((d) => !d.verified).map((d) => d.label);
const answer = (result: ExamResult) => NextResponse.json(result);

/** Whether results can be recorded, so the page can say so before anyone starts. */
export const GET = async () => NextResponse.json({ available: isSupabaseConfigured() && Boolean(serviceKey()) });

/** Judges the held signs of one exam attempt and records the result. */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient(); // null in demo mode, which has no exam
  if (!supabase) return refuse("unavailable");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return refuse("unauthorized");
  const key = serviceKey();
  if (!key) return refuse("unavailable");

  const body = await readLimited(request);
  if (body === null) return refuse("too_large");
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return refuse("invalid_request");
  }
  const exam = examRequestSchema.safeParse(json);
  if (!exam.success) return refuse("invalid_request");
  const { attempt_id, signs } = exam.data;

  // With the learner's own session, before the service role is used at all.
  const { data, error } = await supabase
    .from("assessment_attempts")
    .select("status, assessment:practical_assessments(integration_status, tasks), result:assessment_results(passed, score, details)")
    .eq("id", attempt_id)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (error) {
    console.error("Exam attempt could not be read:", error.message);
    return refuse("failed");
  }
  if (!data) return refuse("not_found");
  const { status, assessment, result } = data as unknown as Attempt;
  // The answer to an earlier request got lost on the way: send the result again.
  if (result) return answer({ passed: result.passed, score: result.score, failed: failedLabels(result.details), reward: null });
  if (status !== "started" || assessment.integration_status !== "ready") return refuse("attempt_closed");

  const labels = assessment.tasks.map((task) => task.label);
  if (!labels.every(isShapeLabel)) return refuse("unavailable");
  const details = labels.map((label) => judgeHold(label, signs[label]));

  const admin = createClient(getSupabaseEnv().url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const recorded = await admin.rpc("record_assessment_result", {
    p_attempt_id: attempt_id,
    p_verifier: "handshape-1",
    p_details: details,
  });
  if (recorded.error) {
    console.error("Exam result could not be recorded:", recorded.error.message);
    return refuse("failed");
  }
  const { passed, score, xp_awarded, newly_unlocked_achievements } = recorded.data;
  return answer({ passed, score, failed: failedLabels(details), reward: { xp_awarded, newly_unlocked_achievements } });
}
