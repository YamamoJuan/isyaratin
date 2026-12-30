import { expect, it } from "vitest";
import curriculum from "@/lib/data/curriculum.json";
import { isShapeLabel } from "@/lib/gesture/handshape";
import { lessonsOf } from "@/lib/learning";
import { cameraSign, lessonFlow, skipSign } from "@/lib/lessonFlow";
import { isOwnVideo, youTubeClip } from "@/lib/signVideo";
import type { LmsCourse, LmsLesson } from "@/types/lms";

const lessons = (curriculum as unknown as LmsCourse[]).flatMap(lessonsOf);
const flow = (slug: string) => lessonFlow(lessons.find((l) => l.slug === slug)!);
/** A lesson with nothing but cards, each with its video. */
const withCards = (...urls: (string | null)[]) =>
  ({ contents: [], cards: urls.map((video_url) => ({ term: "X", video_url })), quiz_questions: [{ id: "q" }] }) as unknown as LmsLesson;

it("a package goes from cards to gestures to its quiz, with the letters in order", () => {
  const { steps, signs, stages } = flow("abjad-f-j");
  expect(stages).toEqual(["Kartu", "Gerakan", "Latihan"]);
  expect(steps).toEqual([]);
  expect(signs.map((s) => s.name)).toEqual([..."FGHIJ"].map((l) => `Huruf ${l}`));
  expect(signs[0]).toEqual({ label: "HURUF_F", name: "Huruf F", videoUrl: "/videos/huruf_f.mp4" });
});

it("the numbers lesson has the gestures too, and does not show its videos a third time", () => {
  const { signs, stages } = flow("angka-dasar");
  expect(stages).toEqual(["Kartu", "Gerakan", "Latihan"]);
  expect(signs.map((s) => s.label)).toEqual([1, 2, 3, 4, 5].map((n) => `ANGKA_${n}`));
});

it("letters the camera cannot check are still practised, without a verdict", () => {
  const { signs } = flow("abjad-k-o");
  expect(signs.map((s) => s.name)).toEqual([..."KLMNO"].map((l) => `Huruf ${l}`));
  for (const { label, name } of signs) expect(label).toBe(isShapeLabel(`HURUF_${name.at(-1)}`) ? `HURUF_${name.at(-1)}` : null);
  expect(signs.some((s) => s.label === null)).toBe(true);
});

it("four of the team's words are checked by their movement, the others compared by the learner", () => {
  const signs = ["kata-menyapa", "kata-kenalan", "kata-sopan-santun", "kata-mau-dan-tidak"].flatMap((slug) => {
    const { signs, stages } = flow(slug);
    expect(stages).toEqual(["Kartu", "Gerakan", "Latihan"]);
    return signs;
  });
  expect(signs).toHaveLength(17);
  expect(signs.flatMap((s) => s.label ?? [])).toEqual(["KATA_TOLONG", "KATA_TERIMA_KASIH", "KATA_TIDAK", "KATA_MAU"]);
});

it("sentences have the same stages, and the camera never claims to check them", () => {
  const all = (curriculum as unknown as LmsCourse[]).flatMap((c) => c.modules.flatMap((m) => m.lessons));
  const sentences = all.filter((l) => l.slug.startsWith("kalimat-"));
  expect(sentences).toHaveLength(6);
  for (const lesson of sentences) {
    const { signs, stages } = lessonFlow(lesson);
    expect(stages).toEqual(["Kartu", "Gerakan", "Latihan"]);
    expect(signs.map((s) => s.label)).toEqual(lesson.cards.map(() => null));
  }
});

it("lessons without videos stay as they were", () => {
  const others = lessons.filter((l) => !l.cards.some((c) => c.video_url));
  expect(others).toHaveLength(10);
  for (const lesson of others) {
    const { steps, stages } = lessonFlow(lesson);
    expect(stages).toEqual(["Materi", "Kartu", "Latihan"]);
    expect(steps).toEqual(lesson.contents);
  }
});

it("steps stay when only some cards have a sign", () => {
  const lesson = withCards("/videos/huruf_a.mp4", null);
  lesson.contents = [{ content_type: "video_embed", payload: { url: "/videos/huruf_a.mp4" } }] as unknown as LmsLesson["contents"];
  expect(lessonFlow(lesson)).toMatchObject({ steps: lesson.contents, signs: [{ label: "HURUF_A" }], stages: ["Materi", "Kartu", "Gerakan", "Latihan"] });
});

it("shows only the app's own videos and credited pieces from YouTube", () => {
  const clip = "https://www.youtube-nocookie.com/embed/NaafQwd0XEY?start=12&end=45&rel=0";
  expect(youTubeClip(clip)).toMatchObject({ embedUrl: clip, channel: "Dan Hyuk", watchUrl: "https://www.youtube.com/watch?v=NaafQwd0XEY&t=12s" });
  expect(isOwnVideo("/videos/huruf_a.mp4")).toBe(true);
  for (const url of [
    null,
    "https://www.youtube.com/embed/NaafQwd0XEY?start=12&end=45&rel=0",
    "https://www.youtube-nocookie.com/embed/AAAAAAAAAAA?start=12&end=45&rel=0",
    `${clip}&autoplay=1`,
    `x${clip}`,
    "https://example.com/videos/huruf_a.mp4",
    "/videos/../huruf_a.mp4",
    "javascript:alert(1)",
  ]) {
    expect(youTubeClip(url)).toBeNull();
    expect(isOwnVideo(url ?? "")).toBe(false);
    expect(cameraSign({ term: "X", video_url: url })).toBeNull();
  }
});

it("a skipped sign comes back once, at the end", () => {
  const round = skipSign(["A", "B", "C"], 1);
  expect(round).toEqual(["A", "B", "C", "B"]);
  expect(skipSign(round, 3)).toBe(round);
  expect(skipSign(["A"], 0)).toEqual(["A", "A"]);
});
