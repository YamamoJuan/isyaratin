import type { Metadata } from "next";
import { QuizPage } from "@/components/quiz/QuizPage";

export const metadata: Metadata = { title: "Kuis" };

/** The scope is a lesson's slug, "akhir-" with a course's slug, "semua" or "harian". */
export default async function Page({ params }: { params: Promise<{ scope: string }> }) {
  return <QuizPage address={(await params).scope} />;
}
