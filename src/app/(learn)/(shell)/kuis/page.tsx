import type { Metadata } from "next";
import { QuizList } from "@/components/quiz/QuizList";

export const metadata: Metadata = { title: "Kuis" };

export default function Page() {
  return <QuizList />;
}
