import React from "react";
import type { Metadata } from "next";
import { AlphabetClient } from "@/components/alphabet/AlphabetClient";

export const metadata: Metadata = {
  title: "Alfabet A–Z — IsyaratIN",
  description:
    "Pelajari alfabet A hingga Z secara interaktif dengan visualisasi model tangan 3D.",
};

export default function AlphabetPage() {
  return <AlphabetClient />;
}
