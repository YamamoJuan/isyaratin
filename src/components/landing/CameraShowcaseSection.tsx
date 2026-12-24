"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Camera, CheckCircle2, Hand, Sparkles } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils";

const MOCK_DETECTIONS = [
  {
    id: "halo",
    word: "Halo / Sapa",
    confidence: "94%",
    status: "Pose cocok — jari terbuka seimbang",
    points: [
      [180, 275],
      [148, 232],
      [124, 194],
      [106, 158],
      [162, 186],
      [152, 134],
      [146, 94],
      [184, 178],
      [184, 120],
      [184, 78],
      [208, 184],
      [216, 130],
      [222, 92],
      [228, 198],
      [246, 154],
      [258, 122],
    ],
  },
  {
    id: "baik",
    word: "Baik / Setuju",
    confidence: "91%",
    status: "Ibu jari terdeteksi tegak dengan jelas",
    points: [
      [180, 275],
      [146, 224],
      [130, 170],
      [126, 118],
      [172, 196],
      [174, 212],
      [176, 224],
      [194, 194],
      [194, 214],
      [194, 226],
      [214, 198],
      [214, 216],
      [212, 228],
      [230, 206],
      [228, 222],
      [224, 232],
    ],
  },
];

export function CameraShowcaseSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const sample = MOCK_DETECTIONS[activeIdx];

  return (
    <section
      id="kamera"
      className="border-b border-ivory-border bg-ink py-20 text-white lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Narrative */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-mono text-sky-soft">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              PROTOTIPE ANTARMUKA · FASE BERIKUTNYA
            </div>

            <h2 className="mt-5 font-display text-3xl font-bold leading-[1.12] tracking-[-0.025em] text-white sm:text-4xl lg:text-[2.6rem]">
              Belajar bukan sekadar melihat. Saatnya mencoba.
            </h2>

            <p className="mt-5 text-base leading-relaxed text-white/75">
              Di tahap pengembangan berikutnya, IsyaratIN dirancang mendukung
              latihan berbasis kamera dengan pemetaan 21 titik sendi tangan
              secara langsung di peramban — membantu pemelajar memeriksa akurasi
              gestur secara mandiri.
            </p>

            {/* Sample state switcher for the prototype */}
            <div className="mt-7">
              <p className="font-mono text-xs text-white/50">
                SIMULASI STATUS DETEKSI (MOCKUP UI)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {MOCK_DETECTIONS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={cn(
                      "rounded-sharp border px-3.5 py-2 text-xs font-semibold transition-colors",
                      activeIdx === idx
                        ? "border-lime bg-lime text-ink"
                        : "border-white/20 bg-white/5 text-white/80 hover:border-white/40"
                    )}
                  >
                    Simulasi: {item.word}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 border-l-2 border-tangerine pl-4 text-xs leading-relaxed text-white/65">
              Transparansi produk: Tampilan di samping adalah prototipe
              antarmuka (UI mockup). Akses kamera dan inferensi pengenalan
              gerakan belum diaktifkan pada rilis frontend ini.
            </p>
          </div>

          {/* Right Camera Prototype Mockup */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-editorial border border-white/15 bg-[#1B2034]">
              {/* Top Camera Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-tangerine" />
                  <span className="font-mono text-xs text-white/85">
                    MODE LATIHAN KAMERA · PRATINJAU UI
                  </span>
                </div>
                <span className="rounded-sharp border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-white/70">
                  Kamera Tidak Aktif
                </span>
              </div>

              {/* Camera Viewport Mockup */}
              <div className="relative grid grid-cols-1 md:grid-cols-12">
                {/* Simulated Camera Feed + Hand Landmark Overlay */}
                <div className="relative flex h-[320px] items-center justify-center border-b border-white/10 bg-[#121626] p-6 md:col-span-7 md:h-[360px] md:border-b-0 md:border-r">
                  {/* Viewfinder corners */}
                  <div
                    className="pointer-events-none absolute inset-5 border border-dashed border-white/15"
                    aria-hidden="true"
                  />
                  <span className="absolute left-7 top-7 font-mono text-[10px] text-sky-soft/80">
                    LANDMARK 21-TITIK (SIMULASI)
                  </span>

                  {/* Animated Landmark Skeleton */}
                  <svg
                    viewBox="0 0 360 320"
                    className="h-full w-full max-w-[300px]"
                    fill="none"
                    aria-label="Ilustrasi titik landmark tangan"
                  >
                    {/* Connections from wrist (index 0) */}
                    {[
                      [0, 1],
                      [1, 2],
                      [2, 3],
                      [0, 4],
                      [4, 5],
                      [5, 6],
                      [0, 7],
                      [7, 8],
                      [8, 9],
                      [0, 10],
                      [10, 11],
                      [11, 12],
                      [0, 13],
                      [13, 14],
                      [14, 15],
                      [4, 7],
                      [7, 10],
                      [10, 13],
                    ].map(([a, b], i) => (
                      <motion.line
                        key={i}
                        animate={{
                          x1: sample.points[a][0],
                          y1: sample.points[a][1],
                          x2: sample.points[b][0],
                          y2: sample.points[b][1],
                        }}
                        transition={{ type: "spring", stiffness: 160, damping: 20 }}
                        stroke="#5277FF"
                        strokeWidth="2.5"
                        strokeOpacity="0.85"
                      />
                    ))}

                    {sample.points.map(([cx, cy], idx) => (
                      <motion.circle
                        key={idx}
                        animate={{ cx, cy }}
                        transition={{ type: "spring", stiffness: 160, damping: 20 }}
                        r={idx === 0 ? 6 : 4.5}
                        fill={idx % 3 === 0 ? "#C8E86B" : "#FF8759"}
                        stroke="#121626"
                        strokeWidth="1.5"
                      />
                    ))}
                  </svg>
                </div>

                {/* Right Feedback Panel */}
                <div className="flex flex-col justify-between p-5 md:col-span-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono text-sky-soft">
                      <Hand className="h-4 w-4" aria-hidden="true" />
                      HASIL SIMULASI
                    </div>
                    <p className="mt-3 font-display text-2xl font-bold text-white">
                      {sample.word}
                    </p>

                    <div className="mt-4 rounded-sharp border border-white/10 bg-white/5 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-white/65">Kecocokan Pose</span>
                        <span className="font-mono font-semibold text-lime">
                          {sample.confidence}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          key={sample.id}
                          initial={{ width: "35%" }}
                          animate={{ width: sample.confidence }}
                          transition={{ duration: 0.45 }}
                          className="h-full bg-lime"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-start gap-2.5 rounded-sharp border border-lime/25 bg-lime/10 p-3.5 text-xs text-lime">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span className="leading-relaxed text-white/90">
                        {sample.status}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-white/55">
                    <Sparkles className="h-3.5 w-3.5 text-tangerine" />
                    <span>Siap diintegrasikan dengan MediaPipe Hands</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
