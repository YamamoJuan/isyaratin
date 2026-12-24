"use client";

import React, { Component, Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { CameraPreset, FingerName, HandPose } from "@/types";
import { HandFallback } from "./HandFallback";
import { cn } from "@/lib/utils";

const FINGER_LABEL_ID: Record<FingerName | "palm", string> = {
  palm: "Telapak",
  thumb: "Ibu Jari",
  index: "Telunjuk",
  middle: "Jari Tengah",
  ring: "Jari Manis",
  pinky: "Kelingking",
};

const HandCanvas = dynamic(() => import("./HandCanvas"), {
  ssr: false,
});

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export interface HandSceneProps {
  pose: HandPose;
  interactive?: boolean;
  pointerParallax?: boolean;
  showLandmarks?: boolean;
  showAnnotations?: boolean;
  cameraPreset?: CameraPreset;
  resetTrigger?: number;
  handScale?: number;
  className?: string;
}

export function HandScene({
  pose,
  interactive = true,
  pointerParallax = false,
  showLandmarks = false,
  showAnnotations = false,
  cameraPreset = "three-quarter",
  resetTrigger = 0,
  handScale = 1,
  className,
}: HandSceneProps) {
  const [mounted, setMounted] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setMounted(true);
    setWebglReady(detectWebGLSupport());
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(media.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, []);

  return (
    <div
      className={cn("relative h-full w-full overflow-hidden", className)}
      aria-label={`Visualisasi tangan 3D untuk pose ${pose.label}`}
    >
      {!mounted ? (
        <HandFallback pose={pose} reason="loading" />
      ) : !webglReady ? (
        <HandFallback pose={pose} reason="unavailable" />
      ) : (
        <SceneErrorBoundary
          fallback={<HandFallback pose={pose} reason="unavailable" />}
        >
          <Suspense fallback={<HandFallback pose={pose} reason="loading" />}>
            <HandCanvas
              pose={pose}
              interactive={interactive}
              pointerParallax={pointerParallax}
              showLandmarks={showLandmarks}
              cameraPreset={cameraPreset}
              resetTrigger={resetTrigger}
              reducedMotion={reducedMotion}
              handScale={handScale}
            />
          </Suspense>
        </SceneErrorBoundary>
      )}

      {/* Clean DOM HUD overlay for pose annotations (avoids R3F <Html> React 19 nested-root race & top clipping) */}
      {showAnnotations && pose.annotations && pose.annotations.length > 0 && (
        <div className="pointer-events-none absolute inset-x-4 bottom-3 z-10 flex flex-wrap items-center gap-2">
          {pose.annotations.map((item) => (
            <div
              key={`${item.finger}-${item.text}`}
              className="inline-flex items-center gap-1.5 rounded-sharp border border-cobalt/25 bg-white px-2.5 py-1 text-[11px] font-medium text-ink shadow-sm"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cobalt" />
              <span className="font-mono text-[10px] font-semibold uppercase text-cobalt">
                {FINGER_LABEL_ID[item.finger]}
              </span>
              <span className="text-ink-secondary">·</span>
              <span>{item.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
