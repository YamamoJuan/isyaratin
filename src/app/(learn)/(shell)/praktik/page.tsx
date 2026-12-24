import type { Metadata } from "next";
import { PracticeClient } from "@/components/practice/PracticeClient";

export const metadata: Metadata = { title: "Praktik kamera" };

export default function PracticePage() {
  return <PracticeClient />;
}
