"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Info,
  Sparkles,
} from "lucide-react";
import { Container } from "@/components/layout/Container";
import { HandScene } from "@/components/3d/HandScene";
import { ALPHABET_ENTRIES } from "@/lib/data/alphabet";
import { getHandPose } from "@/lib/data/handPoses";
import type { CameraPreset } from "@/types";
import { cn } from "@/lib/utils";

const VIEW_ANGLES: { id: CameraPreset; label: string }[] = [
  { id: "front", label: "Depan" },
  { id: "three-quarter", label: "3/4" },
  { id: "side", label: "Samping" },
];

export function AlphabetClient() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("front");
  const [showLandmarks, setShowLandmarks] = useState(false);

  const activeEntry = ALPHABET_ENTRIES[selectedIndex];
  const activePose = getHandPose(activeEntry.poseId);

  const handlePrev = () =>
    setSelectedIndex((idx) =>
      idx === 0 ? ALPHABET_ENTRIES.length - 1 : idx - 1
    );
  const handleNext = () =>
    setSelectedIndex((idx) =>
      idx === ALPHABET_ENTRIES.length - 1 ? 0 : idx + 1
    );

  // Accessible keyboard arrow navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setSelectedIndex((idx) =>
          idx === ALPHABET_ENTRIES.length - 1 ? 0 : idx + 1
        );
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((idx) =>
          idx === 0 ? ALPHABET_ENTRIES.length - 1 : idx - 1
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <Container>
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-ivory-border pb-7 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-ink-muted">
              EKSPLORASI ALFABET A–Z · VISUALISASI 3D
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
              Kenali bentuk jari untuk setiap huruf.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Pilih huruf di bawah atau gunakan tombol panah kiri/kanan pada
              papan ketik untuk mengamati transisi jari secara mulus.
            </p>
          </div>
          <span className="font-mono text-xs text-ink-muted">
            Huruf {selectedIndex + 1} dari {ALPHABET_ENTRIES.length}
          </span>
        </div>

        {/* Main Split Experience */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: 3D Demonstration Stage */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-editorial border border-ivory-border bg-white shadow-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-border bg-ivory/70 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-xs text-ink-muted">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Sudut:
                  </span>
                  {VIEW_ANGLES.map((angle) => (
                    <button
                      key={angle.id}
                      type="button"
                      onClick={() => setCameraPreset(angle.id)}
                      className={cn(
                        "rounded-sharp px-2.5 py-1 text-xs font-semibold transition-colors",
                        cameraPreset === angle.id
                          ? "bg-ink text-white"
                          : "border border-ivory-border bg-white text-ink-secondary hover:text-ink"
                      )}
                    >
                      {angle.label}
                    </button>
                  ))}
                </div>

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

              <div className="relative h-[380px] w-full bg-gradient-to-b from-sky-tint/40 to-white sm:h-[430px]">
                {/* Oversized subtle watermark letter */}
                <span
                  className="pointer-events-none absolute left-6 top-4 select-none font-display text-8xl font-extrabold text-ink/[0.05]"
                  aria-hidden="true"
                >
                  {activeEntry.letter}
                </span>

                <HandScene
                  pose={activePose}
                  interactive={true}
                  showLandmarks={showLandmarks}
                  cameraPreset={cameraPreset}
                  handScale={1.08}
                />
              </div>

              {/* Letter Detail Strip */}
              <div className="border-t border-ivory-border bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sharp bg-cobalt font-display text-3xl font-extrabold text-white">
                      {activeEntry.letter}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-ink">
                          Huruf {activeEntry.letter}
                        </h2>
                        <span className="rounded-sharp border border-ivory-border bg-ivory px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                          Ilustrasi 3D
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink-secondary">
                        {activeEntry.postureSummary}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 border-t border-ivory-border pt-4 sm:grid-cols-2">
                  <div className="rounded-sharp bg-ivory p-3.5">
                    <p className="font-mono text-[11px] text-ink-muted">
                      FOKUS POSISI JARI
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink">
                      {activeEntry.fingerCue}
                    </p>
                  </div>
                  <div className="rounded-sharp bg-ivory p-3.5">
                    <p className="font-mono text-[11px] text-ink-muted">
                      CONTOH KATA LATIHAN
                    </p>
                    <p className="mt-1 font-display text-sm font-bold text-cobalt">
                      “{activeEntry.practiceWord}”
                    </p>
                  </div>
                </div>

                {/* Prev / Next Navigation */}
                <div className="mt-5 flex items-center justify-between border-t border-ivory-border pt-4">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 rounded-sharp border border-ivory-border px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Huruf Sebelumnya
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 rounded-sharp bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-cobalt"
                  >
                    Huruf Berikutnya
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: A–Z Interactive Grid + Authenticity Notice */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="rounded-editorial border border-ivory-border bg-white p-6">
              <p className="font-mono text-xs text-ink-muted">
                PILIH HURUF (A–Z)
              </p>
              <div
                className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6"
                role="listbox"
                aria-label="Daftar huruf A sampai Z"
              >
                {ALPHABET_ENTRIES.map((entry, idx) => {
                  const selected = idx === selectedIndex;
                  return (
                    <button
                      key={entry.letter}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => setSelectedIndex(idx)}
                      className={cn(
                        "flex h-12 items-center justify-center rounded-sharp border font-display text-base font-bold transition-all",
                        selected
                          ? "border-cobalt bg-cobalt text-white shadow-tactile-cobalt"
                          : "border-ivory-border bg-ivory text-ink hover:border-ink/40 hover:bg-white"
                      )}
                    >
                      {entry.letter}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-editorial border border-ivory-border bg-white p-6">
              <div className="flex items-start gap-3">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-cobalt"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    Catatan Keaslian Alfabet BISINDO
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    Dalam praktik BISINDO autentik, sejumlah huruf alfabet
                    dibentuk menggunakan <strong>dua tangan</strong> secara
                    bersamaan (berbeda dari SIBI yang memakai satu tangan).
                    Model tangan tunggal 3D di halaman ini ditampilkan sebagai{" "}
                    <em>placeholder ilustratif</em> sambil menunggu integrasi
                    aset dua tangan terverifikasi bersama pengajar Tuli.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
