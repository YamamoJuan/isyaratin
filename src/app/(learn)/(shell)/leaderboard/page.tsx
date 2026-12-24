import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/profile/LeaderboardClient";

export const metadata: Metadata = { title: "Peringkat" };

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}
