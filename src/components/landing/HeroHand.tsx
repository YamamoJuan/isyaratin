"use client";

import { useState } from "react";
import { HandScene } from "@/components/3d/HandScene";
import { Stage } from "@/components/ui/Stage";
import { getHandPose } from "@/lib/data/handPoses";
import { cn } from "@/lib/utils";

const POSES = [
  { id: "halo", label: "Halo" },
  { id: "angka_satu", label: "1" },
  { id: "angka_dua", label: "2" },
  { id: "angka_tiga", label: "3" },
  { id: "oke", label: "Oke" },
];

/** A hand the visitor can turn, and give another shape. */
export function HeroHand() {
  const [poseId, setPoseId] = useState("halo");
  return (
    <div>
      <Stage className="h-72 md:h-[28rem]">
        <HandScene
          pose={{ ...getHandPose(poseId), accentColor: "cobalt" }}
          cameraPreset="three-quarter"
          pointerParallax
        />
      </Stage>
      <div role="group" aria-label="Ganti bentuk tangan" className="mt-3 grid grid-cols-5 gap-2">
        {POSES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === poseId}
            onClick={() => setPoseId(id)}
            className={cn(
              "min-h-12 rounded-xl border font-bold transition active:scale-95",
              id === poseId ? "border-accent bg-accent text-white" : "border-line bg-card hover:border-accent",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-ink-soft">Seret tangannya untuk memutar. Ilustrasi, belum diverifikasi.</p>
    </div>
  );
}
