import { rpc } from "@/lib/lms/repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Reward } from "@/types/lms";

export type QuizKind = "sign_choice" | "meaning_choice" | "true_false" | "fill_blank" | "matching" | "ordering";

export interface QuizOption {
  id: string;
  /** Null where it would give the answer away. */
  label: string | null;
  pose_id: string | null;
  video_url: string | null;
  description: string;
}

/** A question as learners get it. What is right arrives with the verdict, after answering. */
export interface QuizQuestion {
  id: string;
  kind: QuizKind;
  prompt: string;
  pose_id: string | null;
  video_url: string | null;
  options: QuizOption[];
  /** Matching only: the labels to choose from. */
  labels: string[];
}

/** An option id, a text, option ids in order, or option ids with their labels, depending on the kind. */
export type QuizAnswer = string | string[] | Record<string, string>;

export interface Verdict {
  is_correct: boolean;
  correct_answer: QuizAnswer;
  explanation: string;
}

export interface QuizResult {
  correct_count: number;
  total_questions: number;
  /** Null in demo mode, where nothing is rewarded. */
  reward: Reward | null;
}

export interface QuizSession {
  questions: QuizQuestion[];
  answer: (questionId: string, answer: QuizAnswer) => Promise<Verdict>;
  finish: () => Promise<QuizResult>;
}

export type QuizScope =
  | { kind: "lesson"; id: string }
  | { kind: "course"; id: string; lessonIds: string[] }
  | { kind: "mixed" }
  | { kind: "daily" };

/** Starts a quiz. Graded by the server in both modes. */
export async function startQuiz(scope: QuizScope): Promise<QuizSession> {
  return isSupabaseConfigured() ? startSaved(scope) : startDemo(scope);
}

async function startSaved(scope: QuizScope): Promise<QuizSession> {
  const { attempt_id, questions } = await rpc<{ attempt_id: string; questions: QuizQuestion[] }>("start_quiz_secure", {
    p_lesson_id: scope.kind === "lesson" ? scope.id : null,
    p_course_id: scope.kind === "course" ? scope.id : null,
    p_daily: scope.kind === "daily",
  });
  return {
    questions,
    answer: (questionId, answer) =>
      rpc<Verdict>("answer_quiz_secure", { p_attempt_id: attempt_id, p_question_id: questionId, p_answer: answer }),
    finish: async () => {
      const result = await rpc<Omit<QuizResult, "reward"> & Reward>("finish_quiz_secure", { p_attempt_id: attempt_id });
      return { correct_count: result.correct_count, total_questions: result.total_questions, reward: result };
    },
  };
}

const demo = async (init?: RequestInit, query = "") => {
  const response = await fetch(`/api/quiz/demo${query}`, init);
  if (!response.ok) throw new Error(`Demo quiz answered ${response.status}`);
  return response.json();
};

async function startDemo(scope: QuizScope): Promise<QuizSession> {
  const query = new URLSearchParams({ scope: scope.kind });
  for (const id of scope.kind === "lesson" ? [scope.id] : scope.kind === "course" ? scope.lessonIds : []) {
    query.append("lesson", id);
  }
  const { questions }: { questions: QuizQuestion[] } = await demo(undefined, `?${query}`);
  const verdicts = new Map<string, boolean>();
  return {
    questions,
    answer: async (questionId, answer) => {
      const verdict: Verdict = await demo({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: questionId, answer }),
      });
      verdicts.set(questionId, verdict.is_correct);
      return verdict;
    },
    finish: async () => ({
      correct_count: [...verdicts.values()].filter(Boolean).length,
      total_questions: questions.length,
      reward: null,
    }),
  };
}
