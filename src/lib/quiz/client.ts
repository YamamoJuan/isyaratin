import { rpc } from "@/lib/lms/repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Reward } from "@/types/lms";

/** A question as learners get it. Which option is right arrives with the verdict, after answering. */
export interface QuizQuestion {
  id: string;
  prompt: string;
  target_word: string;
  options: { id: string; pose_id: string; description: string }[];
}

export interface Verdict {
  is_correct: boolean;
  correct_option_id: string;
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
  answer: (questionId: string, optionId: string) => Promise<Verdict>;
  finish: () => Promise<QuizResult>;
}

/** Starts a quiz about one lesson, or about everything. Graded by the server in both modes. */
export async function startQuiz(lessonId: string | null): Promise<QuizSession> {
  return isSupabaseConfigured() ? startSaved(lessonId) : startDemo(lessonId);
}

async function startSaved(lessonId: string | null): Promise<QuizSession> {
  const { attempt_id, questions } = await rpc<{ attempt_id: string; questions: QuizQuestion[] }>("start_quiz_secure", {
    p_lesson_id: lessonId,
  });
  return {
    questions,
    answer: (questionId, optionId) =>
      rpc<Verdict>("answer_quiz_secure", {
        p_attempt_id: attempt_id,
        p_question_id: questionId,
        p_option_id: optionId,
      }),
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

async function startDemo(lessonId: string | null): Promise<QuizSession> {
  const { questions }: { questions: QuizQuestion[] } = await demo(undefined, lessonId ? `?lesson=${lessonId}` : "");
  const verdicts = new Map<string, boolean>();
  return {
    questions,
    answer: async (questionId, optionId) => {
      const verdict: Verdict = await demo({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: questionId, option_id: optionId }),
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
