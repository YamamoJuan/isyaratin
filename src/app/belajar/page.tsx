import { redirect } from "next/navigation";
import { LESSONS } from "@/lib/data/lessons";

export default function BelajarIndexPage() {
  redirect(`/belajar/${LESSONS[0].id}`);
}
