"use client";

import { useRef, useState } from "react";
import { Gauge, RotateCcw } from "lucide-react";
import { HandImage, Stage } from "@/components/ui/Stage";
import { cn } from "@/lib/utils";

interface Props {
  poseId: string | null;
  videoUrl: string | null;
  alt?: string;
  /** Replay and slow motion. Leave out where the picture itself is a button. */
  controls?: boolean;
  className?: string;
}

/** How a sign is shown: its video when there is one, otherwise the illustration. */
export function SignMedia({ poseId, videoUrl, alt, controls, className }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [slow, setSlow] = useState(false);
  if (!videoUrl) {
    return (
      <Stage className={className}>{poseId && <HandImage poseId={poseId} alt={alt} />}</Stage>
    );
  }
  const button = "flex min-h-11 items-center gap-2 rounded-xl bg-card px-3 text-sm font-semibold";
  return (
    <Stage className={className}>
      <video
        ref={video}
        src={videoUrl}
        aria-label={alt || "Video isyarat"}
        autoPlay
        loop={!controls}
        muted
        playsInline
        className="h-full w-full object-contain"
      />
      {controls && (
        <div className="absolute inset-x-3 bottom-3 flex justify-between">
          <button
            type="button"
            className={button}
            onClick={() => {
              video.current!.currentTime = 0;
              void video.current!.play();
            }}
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            Ulangi
          </button>
          <button
            type="button"
            aria-pressed={slow}
            className={cn(button, slow && "bg-accent text-white")}
            onClick={() => {
              video.current!.playbackRate = slow ? 1 : 0.5;
              setSlow(!slow);
            }}
          >
            <Gauge className="h-5 w-5" aria-hidden="true" />
            Lambat
          </button>
        </div>
      )}
    </Stage>
  );
}
