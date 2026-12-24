import React from "react";
import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Dasbor Belajar — IsyaratIN",
  description:
    "Pantau progres belajar BISINDO, lanjutkan modul aktif, dan selesaikan tantangan harianmu.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
