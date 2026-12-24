import React from "react";
import type { Metadata } from "next";
import { PracticeClient } from "@/components/practice/PracticeClient";

export const metadata: Metadata = {
  title: "Praktik Kamera (Eksperimental) — IsyaratIN",
  description: "Coba pengenalan gerakan tangan lewat kamera dengan model eksperimental.",
};

export default function PracticePage() {
  return <PracticeClient />;
}
