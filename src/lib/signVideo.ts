/** Videos made by others, shown only in YouTube's own player and always with their maker's name. */
const SOURCES: Record<string, { title: string; channel: string }> = {
  NaafQwd0XEY: { title: "Kalimat Sehari-hari dalam BISINDO part 1", channel: "Dan Hyuk" },
  pgyXPdeucQc: { title: "Kalimat Sehari-hari dalam BISINDO part 2", channel: "Dan Hyuk" },
};

const EMBED = /^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})\?start=(\d+)&end=(\d+)&rel=0$/;

export interface YouTubeClip {
  embedUrl: string;
  /** The same moment on YouTube itself. */
  watchUrl: string;
  title: string;
  channel: string;
}

/** The team's own recordings, served by the app. */
export const isOwnVideo = (url: string) => /^\/videos\/\w+\.mp4$/.test(url);

/** A piece of a video that may be embedded and credited, or null for every other address. */
export function youTubeClip(url: string | null): YouTubeClip | null {
  const [, id, start] = url?.match(EMBED) ?? [];
  if (!url || !id || !Object.hasOwn(SOURCES, id)) return null;
  return { embedUrl: url, watchUrl: `https://www.youtube.com/watch?v=${id}&t=${start}s`, ...SOURCES[id] };
}
