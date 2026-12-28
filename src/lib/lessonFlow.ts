import { isShapeLabel, type ShapeLabel } from "@/lib/gesture/handshape";
import { isMotionLabel, type MotionLabel } from "@/lib/gesture/recording";
import { isOwnVideo, youTubeClip } from "@/lib/signVideo";
import type { LearningCard, LessonContentBlock, LmsLesson } from "@/types/lms";

/** The parts of a lesson this app can show. */
const STEP_TYPES = ["gesture_3d", "video_embed", "text", "true_false", "matching", "practice"];

export type LessonStage = "Materi" | "Kartu" | "Gerakan" | "Latihan";

/** A sign the learner makes in front of the camera, with the video to imitate. */
export interface CameraSign {
  /** What the app checks, or null when it cannot: then learners compare for themselves. */
  label: ShapeLabel | MotionLabel | null;
  name: string;
  videoUrl: string;
}

/** The sign a card asks for, or null when no video shows it. The name of the team's own file says which sign it is. */
export function cameraSign({ term, video_url }: Pick<LearningCard, "term" | "video_url">): CameraSign | null {
  if (!video_url || !(isOwnVideo(video_url) || youTubeClip(video_url))) return null;
  const label = video_url.slice("/videos/".length, -".mp4".length).toUpperCase();
  return { label: isShapeLabel(label) || isMotionLabel(label) ? label : null, name: term, videoUrl: video_url };
}

/** What a lesson consists of, in the order it is learned. */
export function lessonFlow({ contents, cards, quiz_questions }: Pick<LmsLesson, "contents" | "cards" | "quiz_questions">) {
  const signs = cards.map(cameraSign).filter((sign) => sign !== null);
  // Cards and camera already show every video, so a step with the same one would be the third time.
  const repeats = ({ content_type, payload }: LessonContentBlock) =>
    content_type === "video_embed" && signs.length === cards.length && signs.some((sign) => sign.videoUrl === payload.url);
  const steps = contents.filter((step) => STEP_TYPES.includes(step.content_type) && !repeats(step));
  const stages: LessonStage[] = [];
  if (steps.length > 0) stages.push("Materi");
  if (cards.length > 0) stages.push("Kartu");
  if (signs.length > 0) stages.push("Gerakan");
  if (quiz_questions.length > 0) stages.push("Latihan");
  return { steps, signs, stages };
}

/** The round after skipping the sign at this place: it comes back at the end, once. */
export const skipSign = <T>(round: T[], at: number): T[] =>
  round.indexOf(round[at]) < at ? round : [...round, round[at]];
