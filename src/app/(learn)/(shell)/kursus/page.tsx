import type { Metadata } from "next";
import { CourseList } from "@/components/course/CourseList";

export const metadata: Metadata = { title: "Kursus" };

export default function Page() {
  return <CourseList />;
}
