import type { Metadata } from "next";
import { LessonPage } from "@/components/learning/LessonPage";

export const metadata: Metadata = { title: "Pelajaran" };

export default async function Page({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  return <LessonPage key={lessonId} slug={lessonId} />;
}
