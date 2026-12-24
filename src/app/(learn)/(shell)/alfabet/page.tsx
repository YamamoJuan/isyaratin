import type { Metadata } from "next";
import { AlphabetClient } from "@/components/alphabet/AlphabetClient";

export const metadata: Metadata = { title: "Alfabet" };

export default function AlphabetPage() {
  return <AlphabetClient />;
}
