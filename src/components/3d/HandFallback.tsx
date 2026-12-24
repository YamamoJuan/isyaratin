"use client";

import React from "react";
import type { HandPose } from "@/types";

interface HandFallbackProps {
  pose: HandPose;
  reason?: "loading" | "unavailable";
}

export function HandFallback({
  pose,
  reason = "loading",
}: HandFallbackProps) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-4 flex h-36 w-36 items-center justify-center rounded-full border border-ivory-border bg-white/80">
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 text-cobalt"
          fill="none"
          aria-hidden="true"
        >
          {/* Abstract stylized 21-point hand landmark silhouette */}
          <path
            d="M60 98V66M60 66L41 56L31 40M60 66L48 34M60 66L61 24M60 66L74 32M60 66L84 44"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={reason === "loading" ? "animate-pulse" : ""}
          />
          {[
            [60, 98],
            [60, 66],
            [41, 56],
            [31, 40],
            [48, 34],
            [61, 24],
            [74, 32],
            [84, 44],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx === 1 ? 5 : 3.5}
              fill={idx % 2 === 0 ? "#3155E7" : "#FF8759"}
            />
          ))}
        </svg>
      </div>
      <p className="font-display text-sm font-semibold text-ink">
        {pose.label}
      </p>
      <p className="mt-1 max-w-xs text-xs text-ink-secondary">
        {reason === "loading"
          ? "Menyiapkan model tangan 3D interaktif..."
          : "Tampilan 3D tidak tersedia di perangkat ini. Panduan pose tetap dapat dibaca secara lengkap."}
      </p>
    </div>
  );
}
