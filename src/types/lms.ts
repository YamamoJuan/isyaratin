export type UserRole = "learner" | "admin";

export type DailyGoalKind = "xp" | "lessons" | "questions";

export interface UserProfile {
  id: string;
  full_name: string;
  avatar_seed: "cobalt" | "tangerine" | "lime" | "lavender" | "ink";
  daily_goal_kind: DailyGoalKind;
  daily_goal_target: number;
  role: UserRole;
  show_on_leaderboard: boolean;
  created_at?: string;
}

export type LessonContentType =
  | "text"
  | "image"
  | "gesture_3d"
  | "video_embed"
  | "multiple_choice"
  | "true_false"
  | "matching"
  | "practice";

export interface LessonContentBlock {
  id: string;
  lesson_id: string;
  content_type: LessonContentType;
  title: string;
  payload: Record<string, unknown>;
  sort_order: number;
}

export interface LearningCard {
  id: string;
  lesson_id: string;
  term: string;
  meaning: string;
  note: string;
  pose_id: string | null;
  video_url: string | null;
  sort_order: number;
}

export interface PracticalAssessment {
  title: string;
  instructions: string[];
  tasks: { label: string; title: string }[];
  pass_score: number;
  integration_status: "pending" | "ready";
}

export interface LmsLesson {
  id: string;
  module_id: string;
  slug: string;
  title: string;
  subtitle: string;
  duration_minutes: number;
  xp_reward: number;
  difficulty: "Pemula" | "Dasar" | "Menengah";
  pose_id: string;
  summary: string;
  context_note: string;
  cultural_tip: string;
  sort_order: number;
  is_published: boolean;
  is_illustrative_placeholder: boolean;
  /** Announced without verified material: cannot be opened and is not required. */
  is_coming_soon: boolean;
  contents: LessonContentBlock[];
  cards: LearningCard[];
  quiz_questions: { id: string }[];
}

export interface LmsModule {
  id: string;
  course_id: string;
  title: string;
  description: string;
  sort_order: number;
  unlock_after_module_id: string | null;
  is_published: boolean;
  lessons: LmsLesson[];
}

export interface LmsCourse {
  id: string;
  learning_path_id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: "Pemula" | "Dasar" | "Menengah";
  estimated_minutes: number;
  accent: "cobalt" | "tangerine" | "lime" | "lavender";
  objectives: string[];
  sort_order: number;
  is_published: boolean;
  is_illustrative_placeholder: boolean;
  /** The title of its learning path. */
  category: string;
  assessment: PracticalAssessment | null;
  modules: LmsModule[];
}

export interface LmsLearningPath {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  accent: "cobalt" | "tangerine" | "lime" | "lavender";
  sort_order: number;
  is_published: boolean;
  courses: LmsCourse[];
}

/** Rewards are decided by the database only. */
export interface Reward {
  xp_awarded: number;
  current_streak: number;
  newly_unlocked_achievements: { code: string; title: string }[];
}

export interface LessonReward extends Reward {
  already_completed: boolean;
}

export interface Achievement {
  code: string;
  title: string;
  description: string;
}

export interface LeaderboardEntry {
  user_id: string;
  full_name: string;
  avatar_seed: UserProfile["avatar_seed"];
  total_xp: number;
  current_streak: number;
  rank_position: number;
}
