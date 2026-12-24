"use client";

import { HandScene } from "@/components/3d/HandScene";
import { Stage } from "@/components/ui/Stage";
import { getHandPose } from "@/lib/data/handPoses";

const POSE = { ...getHandPose("halo"), accentColor: "cobalt" as const };

export function HeroHand() {
  return (
    <Stage className="h-72 md:h-[32rem]">
      <HandScene pose={POSE} cameraPreset="three-quarter" />
    </Stage>
  );
}
