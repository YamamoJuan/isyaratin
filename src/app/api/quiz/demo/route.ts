import { NextResponse } from "next/server";
import { z } from "zod";
import bank from "@/lib/server/quiz-bank.json";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// Demo mode only: with Supabase the database grades, and this route must not give away its key.
export const dynamic = "force-dynamic";

const answerSchema = z.object({ question_id: z.string().uuid(), option_id: z.string().uuid() });

const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

const shuffled = <T>(items: T[]): T[] =>
  items
    .map((item) => ({ item, rank: Math.random() }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => item);

export async function GET(request: Request) {
  if (isSupabaseConfigured()) return notFound();
  const lesson = new URL(request.url).searchParams.get("lesson");
  const questions = bank.filter((q) => lesson === null || q.lesson_id === lesson);
  if (questions.length === 0) return notFound();
  return NextResponse.json({
    questions: questions.map(({ id, prompt, target_word, options }) => ({
      id,
      prompt,
      target_word,
      options: shuffled(options).map(({ id, pose_id, description }) => ({ id, pose_id, description })),
    })),
  });
}

export async function POST(request: Request) {
  if (isSupabaseConfigured()) return notFound();
  const answer = answerSchema.safeParse(await request.json().catch(() => null));
  const question = bank.find((q) => q.id === answer.data?.question_id);
  const option = question?.options.find((o) => o.id === answer.data?.option_id);
  if (!question || !option) return NextResponse.json({ error: "invalid_request" }, { status: 422 });
  return NextResponse.json({
    is_correct: option.is_correct,
    correct_option_id: question.options.find((o) => o.is_correct)?.id,
    explanation: question.explanation,
  });
}
