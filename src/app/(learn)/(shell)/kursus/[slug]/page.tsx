import type { Metadata } from "next";
import { CourseDetail } from "@/components/course/CourseDetail";

export const metadata: Metadata = { title: "Kursus" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <CourseDetail slug={(await params).slug} />;
}
