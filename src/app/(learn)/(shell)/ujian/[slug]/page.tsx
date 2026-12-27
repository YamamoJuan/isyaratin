import type { Metadata } from "next";
import { AssessmentPage } from "@/components/course/AssessmentPage";

export const metadata: Metadata = { title: "Ujian praktik" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <AssessmentPage slug={(await params).slug} />;
}
