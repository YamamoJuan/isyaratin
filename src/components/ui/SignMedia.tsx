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

/** The app's own videos have a smaller AV1 copy next to the H.264 file, which every browser can play. */
const sourcesOf = (url: string) =>
  url.startsWith("/videos/")
    ? [{ src: url.replace(/\.mp4$/, ".av1.mp4"), type: 'video/mp4; codecs="av01.0.05M.10"' }, { src: url }]
    : [{ src: url }];

/** How a sign is shown: its video when there is one that loads, otherwise the illustration. */
export function SignMedia({ poseId, videoUrl, alt, controls, className }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [slow, setSlow] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  if (!videoUrl || missing === videoUrl) {
    return (
      <Stage className={className}>
        {poseId ? (
          <HandImage poseId={poseId} alt={alt} />
        ) : (
          videoUrl && <p className="flex h-full items-center justify-center p-4 font-semibold">Video belum bisa dimuat</p>
        )}
      </Stage>
    );
  }
  const sources = sourcesOf(videoUrl);
  const button =
    "flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-semibold hover:bg-mist";
  const player = (
    <Stage className={className}>
      <video
        key={videoUrl}
        ref={video}
        aria-label={alt || "Video isyarat"}
        autoPlay
        loop={!controls}
        muted
        playsInline
        onLoadedMetadata={(event) => {
          event.currentTarget.playbackRate = slow ? 0.5 : 1;
        }}
        className="h-full w-full object-contain"
      >
        {sources.map((source, i) => (
          <source key={source.src} {...source} onError={i === sources.length - 1 ? () => setMissing(videoUrl) : undefined} />
        ))}
      </video>
    </Stage>
  );
  if (!controls) return player;
  return (
    <div>
      {player}
      {/* Below the picture: on top they would cover the hands. */}
      <div className="mt-3 grid grid-cols-2 gap-3">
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
          className={cn(button, slow && "border-accent bg-accent text-white hover:bg-accent")}
          onClick={() => {
            video.current!.playbackRate = slow ? 1 : 0.5;
            setSlow(!slow);
          }}
        >
          <Gauge className="h-5 w-5" aria-hidden="true" />
          Lambat
        </button>
      </div>
    </div>
  );
}
