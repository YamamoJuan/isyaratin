import React from "react";
import type { Metadata } from "next";
import { LessonClient } from "@/components/learning/LessonClient";
import { getLessonById, LESSONS } from "@/lib/data/lessons";

export function generateStaticParams() {
  return LESSONS.map((lesson) => ({ lessonId: lesson.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}): Promise<Metadata> {
  const { lessonId } = await params;
  const lesson = getLessonById(lessonId);
  return {
    title: `${lesson.title} — IsyaratIN`,
    description: lesson.subtitle,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const lesson = getLessonById(lessonId);
  return <LessonClient lesson={lesson} />;
}
