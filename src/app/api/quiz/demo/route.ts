import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getLocalDateString } from "@/lib/gamification";
import type { QuizAnswer, QuizKind, QuizQuestion, Verdict } from "@/lib/quiz/client";
import rows from "@/lib/server/quiz-bank.json";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// Demo mode only: with Supabase the database grades, and this route must not give away its key.
export const dynamic = "force-dynamic";

/** Options are in their right order. */
interface BankQuestion extends Omit<QuizQuestion, "labels" | "options"> {
  lesson_id: string | null;
  explanation: string;
  options: (QuizQuestion["options"][number] & { label: string; is_correct: boolean })[];
}
const bank = rows as BankQuestion[];

const answerSchema = z.object({
  question_id: z.string().uuid(),
  answer: z.union([z.string().max(100), z.array(z.string()).max(20), z.record(z.string())]),
});

const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

const shuffled = <T extends { id: string }>(items: T[], seed: string): T[] => {
  const rank = ({ id }: T) => createHash("md5").update(id + seed).digest("hex");
  return [...items].sort((a, b) => rank(a).localeCompare(rank(b)));
};

const hidesLabel = (kind: QuizKind, poseId: string | null) =>
  kind === "sign_choice" || kind === "matching" || (kind === "ordering" && poseId !== null);

/** What start_quiz_secure() sends for a question. */
function withoutKey(q: BankQuestion, seed: string): QuizQuestion {
  const options = q.kind === "fill_blank" ? [] : q.kind === "true_false" ? q.options : shuffled(q.options, seed);
  return {
    id: q.id,
    kind: q.kind,
    prompt: q.prompt,
    pose_id: q.pose_id,
    video_url: q.video_url,
    options: options.map(({ id, label, pose_id, video_url, description }) => ({
      id,
      label: hidesLabel(q.kind, pose_id) ? null : label,
      pose_id,
      video_url,
      description,
    })),
    labels: q.kind === "matching" ? q.options.map((o) => o.label).sort() : [],
  };
}

function rightAnswer({ kind, options }: BankQuestion): QuizAnswer {
  if (kind === "matching") return Object.fromEntries(options.map((o) => [o.id, o.label]));
  if (kind === "ordering") return options.map((o) => o.id);
  const right = options.find((o) => o.is_correct)!;
  return kind === "fill_blank" ? right.label : right.id;
}

/** As answer_quiz_secure() grades. Null when the answer does not fit the question. */
function grade(question: BankQuestion, answer: QuizAnswer): boolean | null {
  const { kind, options } = question;
  if (kind === "matching" || kind === "ordering") {
    if (typeof answer === "string" || Array.isArray(answer) !== (kind === "ordering")) return null;
    const ids = Array.isArray(answer) ? answer : Object.keys(answer);
    if (ids.length !== options.length || !options.every((o) => ids.includes(o.id))) return null;
    return options.every((o, i) => (Array.isArray(answer) ? answer[i] === o.id : answer[o.id] === o.label));
  }
  if (typeof answer !== "string") return null;
  if (kind === "fill_blank") {
    const text = answer.trim().replace(/\s+/g, " ").toLowerCase();
    return text ? options.some((o) => o.label.toLowerCase() === text) : null;
  }
  return options.find((o) => o.id === answer)?.is_correct ?? null;
}

export async function GET(request: Request) {
  if (isSupabaseConfigured()) return notFound();
  const query = new URL(request.url).searchParams;
  const scope = query.get("scope");
  const lessons = query.getAll("lesson");
  const seed = scope === "daily" ? getLocalDateString(new Date()) : String(Math.random());
  let questions = lessons.length ? bank.filter((q) => q.lesson_id && lessons.includes(q.lesson_id)) : bank;
  if (scope !== "lesson") questions = shuffled(questions, seed).slice(0, scope === "daily" ? 5 : scope === "course" ? 12 : 10);
  if (questions.length === 0) return notFound();
  return NextResponse.json({ questions: questions.map((q) => withoutKey(q, String(Math.random()))) });
}

export async function POST(request: Request) {
  if (isSupabaseConfigured()) return notFound();
  const body = answerSchema.safeParse(await request.json().catch(() => null));
  const question = bank.find((q) => q.id === body.data?.question_id);
  const isCorrect = question && body.data ? grade(question, body.data.answer) : null;
  if (!question || isCorrect === null) return NextResponse.json({ error: "invalid_request" }, { status: 422 });
  const verdict: Verdict = {
    is_correct: isCorrect,
    correct_answer: rightAnswer(question),
    explanation: question.explanation,
  };
  return NextResponse.json(verdict);
}
