import React from "react";
import type { Metadata } from "next";
import { CourseCatalogClient } from "@/components/lms/CourseCatalogClient";

export const metadata: Metadata = {
  title: "Katalog Kursus BISINDO — IsyaratIN",
  description:
    "Jelajahi jalur pembelajaran dan kursus terstruktur Bahasa Isyarat Indonesia (BISINDO).",
};

export default function KursusPage() {
  return <CourseCatalogClient />;
}
