"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { HandScene } from "@/components/3d/HandScene";
import { getHandPose } from "@/lib/data/handPoses";
import { cn } from "@/lib/utils";

type PreviewCategory = "alfabet" | "angka" | "kosakata";

const PREVIEW_GROUPS: Record<
  PreviewCategory,
  {
    title: string;
    description: string;
    href: string;
    cta: string;
    items: { id: string; poseId: string; title: string; cue: string }[];
  }
> = {
  alfabet: {
    title: "Alfabet",
    description:
      "Mulai dari bentuk tangan dasar untuk mengeja nama, istilah baru, hingga kosakata serapan.",
    href: "/alfabet",
    cta: "Buka Alfabet A–Z",
    items: [
      {
        id: "a",
        poseId: "alfabet_A",
        title: "Huruf A",
        cue: "Kepalan lembut dengan ibu jari di sisi",
      },
      {
        id: "b",
        poseId: "alfabet_B",
        title: "Huruf B",
        cue: "Empat jari lurus rapat, ibu jari melipat",
      },
      {
        id: "l",
        poseId: "alfabet_L",
        title: "Huruf L",
        cue: "Ibu jari dan telunjuk membentuk sudut 90°",
      },
      {
        id: "y",
        poseId: "alfabet_Y",
        title: "Huruf Y",
        cue: "Ibu jari dan kelingking membuka lebar",
      },
    ],
  },
  angka: {
    title: "Angka",
    description:
      "Latih ketegasan jari aktif dan kontras jari tertutup agar hitungan mudah dibaca dari jarak jauh.",
    href: "/belajar/angka-dasar",
    cta: "Pelajari Modul Angka",
    items: [
      {
        id: "1",
        poseId: "angka_satu",
        title: "Angka 1",
        cue: "Telunjuk lurus tegak",
      },
      {
        id: "2",
        poseId: "angka_dua",
        title: "Angka 2",
        cue: "Telunjuk & jari tengah membentuk V",
      },
      {
        id: "3",
        poseId: "angka_tiga",
        title: "Angka 3",
        cue: "Ibu jari, telunjuk, dan tengah terbuka",
      },
      {
        id: "5",
        poseId: "angka_lima",
        title: "Angka 5",
        cue: "Kelima jari terbuka penuh",
      },
    ],
  },
  kosakata: {
    title: "Kosakata Dasar",
    description:
      "Ungkapan yang paling sering dipakai dalam percakapan hangat sehari-hari.",
    href: "/belajar/terima-kasih",
    cta: "Masuk ke Sesi Belajar",
    items: [
      {
        id: "halo",
        poseId: "halo",
        title: "Halo / Sapa",
        cue: "Telapak terbuka ramah menghadap depan",
      },
      {
        id: "terima-kasih",
        poseId: "terima_kasih",
        title: "Terima Kasih",
        cue: "Jari rapat mengarah lembut ke depan",
      },
      {
        id: "belajar",
        poseId: "belajar",
        title: "Belajar",
        cue: "Ujung jari menguncup lalu membuka",
      },
      {
        id: "oke",
        poseId: "oke",
        title: "Paham / Oke",
        cue: "Ibu jari & telunjuk bertemu melingkar",
      },
    ],
  },
};

export function LearningPreviewSection() {
  const [category, setCategory] = useState<PreviewCategory>("alfabet");
  const [selectedPoseId, setSelectedPoseId] = useState<string>("alfabet_A");

  const currentGroup = PREVIEW_GROUPS[category];
  const activePose = getHandPose(selectedPoseId);

  const handleCategoryChange = (nextCategory: PreviewCategory) => {
    setCategory(nextCategory);
    setSelectedPoseId(PREVIEW_GROUPS[nextCategory].items[0].poseId);
  };

  return (
    <section className="border-b border-ivory-border bg-white py-20 lg:py-28">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <span className="font-mono text-xs tracking-wider text-ink-muted">
              PRATINJAU MATERI INTERAKTIF
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-[-0.025em] text-ink sm:text-4xl">
              Pilih kategori dan lihat tangan 3D berubah seketika.
            </h2>
          </div>

          {/* Category Switcher */}
          <div
            className="inline-flex border border-ivory-border bg-ivory p-1 rounded-sharp self-start"
            role="tablist"
            aria-label="Kategori pratinjau materi"
          >
            {(["alfabet", "angka", "kosakata"] as PreviewCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  onClick={() => handleCategoryChange(cat)}
                  className={cn(
                    "rounded-sharp px-4 py-2 text-sm font-semibold transition-colors",
                    category === cat
                      ? "bg-cobalt text-white"
                      : "text-ink-secondary hover:text-ink"
                  )}
                >
                  {PREVIEW_GROUPS[cat].title}
                </button>
              )
            )}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Interactive Selector List */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {currentGroup.description}
              </p>

              <div className="mt-6 divide-y divide-ivory-border border-y border-ivory-border">
                {currentGroup.items.map((item) => {
                  const active = item.poseId === selectedPoseId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedPoseId(item.poseId)}
                      className={cn(
                        "flex w-full items-center justify-between px-3 py-4 text-left transition-colors",
                        active ? "bg-cobalt-soft/70" : "hover:bg-ivory"
                      )}
                    >
                      <div>
                        <p
                          className={cn(
                            "font-display text-base font-bold",
                            active ? "text-cobalt" : "text-ink"
                          )}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          {item.cue}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "h-2.5 w-2.5 rounded-full transition-colors",
                          active ? "bg-cobalt" : "bg-ivory-border"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8">
              <Link
                href={currentGroup.href}
                className="inline-flex items-center gap-2 rounded-sharp border border-ink bg-ink px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-cobalt hover:border-cobalt"
              >
                {currentGroup.cta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Live 3D Stage */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-editorial border border-ivory-border bg-ivory">
              <div className="flex items-center justify-between border-b border-ivory-border bg-white px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-sm font-bold text-ink">
                    {activePose.label}
                  </span>
                  <span className="rounded-sharp border border-ivory-border bg-ivory px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                    Pratinjau Ilustratif
                  </span>
                </div>
                <span className="font-mono text-xs text-ink-muted">
                  Putar & perbesar bebas
                </span>
              </div>

              <div className="h-[360px] w-full sm:h-[410px]">
                <HandScene
                  pose={activePose}
                  interactive={true}
                  showLandmarks={true}
                  showAnnotations={false}
                  cameraPreset="front"
                  handScale={1.04}
                />
              </div>

              <div className="border-t border-ivory-border bg-white px-5 py-3.5 text-xs text-ink-secondary">
                {activePose.shortNote}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
