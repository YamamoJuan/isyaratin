export type FingerName = "thumb" | "index" | "middle" | "ring" | "pinky";

export interface FingerJointAngles {
  /** Base knuckle flexion (radians, 0 = straight, positive = curl inward) */
  mcp: number;
  /** Middle joint flexion */
  pip: number;
  /** Tip joint flexion */
  dip: number;
  /** Lateral spread / splay (radians) */
  splay: number;
}

export interface ThumbJointAngles {
  /** Carpometacarpal opposition rotation across palm */
  cmcY: number;
  /** Carpometacarpal abduction */
  cmcZ: number;
  /** Base flexion */
  mcp: number;
  /** Tip flexion */
  ip: number;
}

export interface HandPose {
  id: string;
  label: string;
  category: "sapaan" | "alfabet" | "angka" | "kosakata" | "ekspresi";
  shortNote: string;
  isIllustrativePlaceholder: boolean;
  wrist: [number, number, number];
  thumb: ThumbJointAngles;
  index: FingerJointAngles;
  middle: FingerJointAngles;
  ring: FingerJointAngles;
  pinky: FingerJointAngles;
  highlightedFingers: FingerName[];
  accentColor?: "cobalt" | "tangerine" | "lime" | "lavender";
  annotations?: {
    finger: FingerName | "palm";
    text: string;
  }[];
}

export type CameraPreset = "front" | "side" | "top" | "three-quarter";

export interface LessonStep {
  title: string;
  instruction: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  moduleTitle: string;
  order: number;
  title: string;
  subtitle: string;
  durationMinutes: number;
  xpReward: number;
  difficulty: "Pemula" | "Dasar" | "Menengah";
  poseId: string;
  summary: string;
  contextNote: string;
  keyPoints: LessonStep[];
  culturalTip: string;
  isIllustrativePlaceholder: boolean;
}

export interface LearningPath {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  lessonCount: number;
  completedCount: number;
  estimatedMinutes: number;
  accent: "cobalt" | "tangerine" | "lime" | "lavender";
  firstLessonId: string;
  href: string;
  tag: string;
}

export interface AlphabetEntry {
  letter: string;
  poseId: string;
  postureSummary: string;
  fingerCue: string;
  practiceWord: string;
  isIllustrativePlaceholder: boolean;
}

export interface QuizOption {
  id: string;
  label: string;
  sublabel: string;
  poseId: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  context: string;
  targetWord: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
  xpReward: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
  accent: "cobalt" | "tangerine" | "lime" | "lavender";
}
