"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { YouTubeClip } from "@/lib/signVideo";

/** YouTube's own player with the maker's name. Nothing may cover it, and pages must work when it stays empty. */
export function YouTubePlayer({ clip, title }: { clip: YouTubeClip; title: string }) {
  const [replays, setReplays] = useState(0);
  return (
    <div>
      <iframe
        key={replays}
        src={`${clip.embedUrl}&playsinline=1${replays > 0 ? "&autoplay=1" : ""}`}
        title={title}
        loading="lazy"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full bg-mist"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-ink-soft">
          Video:{" "}
          <a href={clip.watchUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:no-underline">
            {clip.title}
          </a>{" "}
          oleh {clip.channel}, YouTube
        </p>
        <button
          type="button"
          onClick={() => setReplays(replays + 1)}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-semibold hover:bg-mist"
        >
          <RotateCcw className="h-5 w-5" aria-hidden="true" />
          Putar lagi
        </button>
      </div>
    </div>
  );
}
