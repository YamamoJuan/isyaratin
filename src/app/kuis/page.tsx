import React from "react";
import type { Metadata } from "next";
import { QuizClient } from "@/components/quiz/QuizClient";

export const metadata: Metadata = {
  title: "Kuis Interaktif — IsyaratIN",
  description:
    "Uji pengenalan kosakata dan konfigurasi jari BISINDO melalui kuis visual 3D interaktif.",
};

export default function QuizPage() {
  return <QuizClient />;
}
