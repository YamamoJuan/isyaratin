"use client";

import { useRef, useState } from "react";
import { Gauge, MessagesSquare, RotateCcw } from "lucide-react";
import { HandImage, Stage } from "@/components/ui/Stage";
import { YouTubePlayer } from "@/components/ui/YouTubePlayer";
import { isOwnVideo, youTubeClip } from "@/lib/signVideo";
import type { LmsLesson } from "@/types/lms";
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
const sourcesOf = (url: string) => [
  { src: url.replace(/\.mp4$/, ".av1.mp4"), type: 'video/mp4; codecs="av01.0.05M.10"' },
  { src: url },
];

/** Stands for a lesson, on a Stage: its hand, or when it has nothing but cards, a still of their first video. */
export function LessonPicture({ lesson, className, priority }: { lesson: LmsLesson; className?: string; priority?: boolean }) {
  const video = lesson.contents.length === 0 && lesson.cards.find((card) => card.video_url)?.video_url;
  if (!video) return <HandImage poseId={lesson.pose_id} alt="" className={className} priority={priority} />;
  // Pictures from YouTube are not ours to show outside its player.
  if (!isOwnVideo(video)) {
    return (
      <span className="absolute inset-0 flex items-center justify-center bg-lavender-soft">
        <MessagesSquare className="h-16 w-16" aria-hidden="true" />
      </span>
    );
  }
  return (
    <video muted playsInline preload="metadata" aria-hidden="true" className={cn("h-full w-full object-contain", className)}>
      {sourcesOf(video).map((source) => (
        // At the start of a recording the hands are still down.
        <source key={source.src} {...source} src={`${source.src}#t=0.8`} />
      ))}
    </video>
  );
}

/** How a sign is shown: its video when there is one that loads, otherwise the illustration. */
export function SignMedia(props: Props) {
  const clip = youTubeClip(props.videoUrl);
  return clip ? <YouTubePlayer clip={clip} title={props.alt || "Video isyarat"} /> : <Recording {...props} />;
}

function Recording({ poseId, videoUrl, alt, controls, className }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [slow, setSlow] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  if (!videoUrl || !isOwnVideo(videoUrl) || missing === videoUrl) {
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
