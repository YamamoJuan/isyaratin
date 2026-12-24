import type { Metadata } from "next";
import { QuizPage } from "@/components/quiz/QuizPage";

export const metadata: Metadata = { title: "Kuis" };

/** The scope is a lesson's slug, or "semua" for every question. */
export default async function Page({ params }: { params: Promise<{ scope: string }> }) {
  return <QuizPage scope={(await params).scope} />;
}
