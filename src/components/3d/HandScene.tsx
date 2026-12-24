"use client";

import React, { Component, lazy, Suspense, useEffect, useState } from "react";
import type { CameraPreset, HandPose } from "@/types";
import { HandFallback } from "./HandFallback";
import { cn } from "@/lib/utils";

const HandCanvas = lazy(() => import("./HandCanvas"));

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
      role="img"
      aria-label="Ilustrasi 3D bentuk tangan"
      // The controls block touch scrolling with an inline style. Up and down must scroll the page.
      className={cn("relative h-full w-full overflow-hidden [&_*]:!touch-pan-y", className)}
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
    </div>
  );
}
