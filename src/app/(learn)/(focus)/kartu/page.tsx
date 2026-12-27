import type { Metadata } from "next";
import { ReviewPage } from "@/components/learning/ReviewPage";

export const metadata: Metadata = { title: "Ulas kartu" };

export default function Page() {
  return <ReviewPage />;
}
