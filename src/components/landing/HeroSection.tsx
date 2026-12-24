"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Rotate3d, Sparkles, Tag } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { HandScene } from "@/components/3d/HandScene";
import { getHandPose } from "@/lib/data/handPoses";
import { cn } from "@/lib/utils";

const HERO_POSES = [
  { id: "halo", label: "Halo" },
  { id: "kasih", label: "Sayang" },
  { id: "terima_kasih", label: "Terima Kasih" },
  { id: "baik", label: "Baik" },
];

export function HeroSection() {
  const [activePoseId, setActivePoseId] = useState<string>("halo");
  const [showAnnotations, setShowAnnotations] = useState<boolean>(true);
  const [showLandmarks, setShowLandmarks] = useState<boolean>(false);

  const activePose = getHandPose(activePoseId);

  return (
    <section className="relative overflow-hidden border-b border-ivory-border bg-ivory editorial-grid-bg">
      <Container className="py-10 sm:py-14 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 xl:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 border border-ivory-border bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary"
            >
              <span className="h-2 w-2 rounded-full bg-cobalt" />
              <span className="font-mono tracking-tight">
                BISINDO · Pembelajaran Visual 3D
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mt-6 font-display text-[2.65rem] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[3.75rem]"
            >
              Bahasa tanpa suara.
              <span className="mt-1 block text-cobalt">
                Makna tanpa batas.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg"
            >
              Belajar BISINDO dengan cara yang lebih interaktif. Kenali setiap
              gerakan, pahami setiap makna, dan mulai terhubung melalui bahasa
              isyarat.
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-sharp bg-cobalt px-6 py-3.5 text-sm font-semibold text-white shadow-tactile-cobalt transition-all hover:bg-cobalt-electric active:translate-y-[1px]"
              >
                Mulai Belajar
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#cara-kerja"
                className="inline-flex items-center gap-2 rounded-sharp border border-ink/20 bg-white px-5 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ivory-deep"
              >
                Jelajahi Cara Kerjanya
              </Link>
            </motion.div>

            {/* Interactive Hero Pose Switcher */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.32 }}
              className="mt-10 border-t border-ivory-border pt-6"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs text-ink-muted">
                  COBA UBAH POSE TANGAN 3D
                </p>
                <span className="text-xs text-ink-muted">
                  Ilustrasi interaktif
                </span>
              </div>
              <div
                className="mt-3 flex flex-wrap gap-2"
                role="tablist"
                aria-label="Pilih pose tangan 3D"
              >
                {HERO_POSES.map((item) => {
                  const selected = item.id === activePoseId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActivePoseId(item.id)}
                      className={cn(
                        "rounded-sharp border px-3.5 py-2 text-sm font-medium transition-all",
                        selected
                          ? "border-ink bg-ink text-white"
                          : "border-ivory-border bg-white text-ink-secondary hover:border-ink/40 hover:text-ink"
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* Right 3D Sculptural Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.14 }}
            className="lg:col-span-6 xl:col-span-6"
          >
            <div className="relative overflow-hidden rounded-editorial border border-ivory-border bg-white shadow-subtle">
              {/* Controlled Soft Studio Backdrop inside Stage */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-tint/65 via-sky-tint/15 to-white"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute right-6 top-6 h-20 w-20 rounded-full bg-lime/45"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-16 left-6 h-14 w-14 rounded-sharp bg-tangerine/25"
                aria-hidden="true"
              />

              {/* Top Stage Controls */}
              <div className="relative z-10 flex items-center justify-between border-b border-ivory-border/80 bg-white/85 px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                  <Rotate3d className="h-4 w-4 text-cobalt" aria-hidden="true" />
                  <span>Geser untuk memutar 360°</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAnnotations((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-sharp border px-2.5 py-1 text-xs font-medium transition-colors",
                      showAnnotations
                        ? "border-cobalt bg-cobalt-soft text-cobalt"
                        : "border-ivory-border bg-white text-ink-secondary hover:text-ink"
                    )}
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    Anotasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLandmarks((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-sharp border px-2.5 py-1 text-xs font-medium transition-colors",
                      showLandmarks
                        ? "border-cobalt bg-cobalt-soft text-cobalt"
                        : "border-ivory-border bg-white text-ink-secondary hover:text-ink"
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Titik Sendi
                  </button>
                </div>
              </div>

              {/* 3D Canvas Viewport */}
              <div className="relative h-[380px] w-full sm:h-[440px] lg:h-[480px]">
                <HandScene
                  pose={activePose}
                  interactive={true}
                  pointerParallax={true}
                  showAnnotations={showAnnotations}
                  showLandmarks={showLandmarks}
                  cameraPreset="three-quarter"
                  handScale={1.06}
                />
              </div>

              {/* Bottom Editorial Gesture Caption */}
              <div className="relative z-10 flex flex-col justify-between gap-2 border-t border-ivory-border bg-ivory/90 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-bold text-ink">
                      {activePose.label}
                    </span>
                    <span className="rounded-sharp bg-white px-2 py-0.5 font-mono text-[11px] text-ink-muted border border-ivory-border">
                      Ilustrasi
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {activePose.shortNote}
                  </p>
                </div>
                <Link
                  href="/belajar/sapaan-halo"
                  className="shrink-0 text-xs font-semibold text-cobalt underline-offset-4 hover:underline"
                >
                  Pelajari detail →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
