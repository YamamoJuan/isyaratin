"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/context/AuthContext";
import { EMPTY_PROGRESS, PASS_SCORE, savedProgress, type Progress, type QuizScore } from "@/lib/learning";
import * as repository from "@/lib/lms/repository";
import type { LessonReward, LmsCourse } from "@/types/lms";

/**
 * The courses and the learner's progress, for every page.
 * Demo mode (no Supabase) uses the built-in courses and keeps progress in this browser, without XP.
 */
export interface Learning {
  status: "loading" | "error" | "ready";
  /** Why the last load failed: the database misses migrations, or anything else, mostly the connection. */
  problem: "schema" | "network" | null;
  courses: LmsCourse[];
  progress: Progress;
  isDemo: boolean;
  /** Loads again, after an error or after something earned progress. */
  reload: () => Promise<void>;
  startLesson: (lessonId: string) => Promise<void>;
  /** The reward, or null in demo mode. Throws when it could not be saved. */
  completeLesson: (lessonId: string, seconds: number) => Promise<LessonReward | null>;
  reviewCard: (cardId: string, understood: boolean) => Promise<void>;
  /** Call after a finished quiz. The scope is a lesson id, a course id, "mixed" or "daily". */
  recordQuiz: (scope: string, score: QuizScore) => Promise<void>;
}

const LearningContext = createContext<Learning | null>(null);

const DEMO_KEY = "isyaratin-demo-progress";

function readDemo(): Progress {
  try {
    return savedProgress(JSON.parse(localStorage.getItem(DEMO_KEY) ?? "{}"));
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, isConfigured } = useAuth();
  const isDemo = !isConfigured;
  const userId = user?.id;
  const [status, setStatus] = useState<Learning["status"]>("loading");
  const [problem, setProblem] = useState<Learning["problem"]>(null);
  const [courses, setCourses] = useState<LmsCourse[]>([]);
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);

  const reload = useCallback(async () => {
    try {
      if (isDemo) {
        const curriculum = (await import("@/lib/data/curriculum.json")).default as unknown as LmsCourse[];
        setCourses(curriculum);
        setProgress(readDemo());
      } else {
        const [loaded, saved] = await Promise.all([
          repository.fetchCourses(),
          userId ? repository.fetchProgress(userId) : EMPTY_PROGRESS,
        ]);
        setCourses(loaded);
        setProgress(saved);
      }
      setProblem(null);
      setStatus("ready");
    } catch (error) {
      console.error("Courses could not be loaded:", error);
      setProblem(repository.isSchemaError(error) ? "schema" : "network");
      // After a failed refresh, what is on screen (such as a quiz result) is still right.
      setStatus((before) => (before === "ready" ? before : "error"));
    }
  }, [isDemo, userId]);

  useEffect(() => {
    if (!authLoading) void reload();
  }, [authLoading, reload]);

  const changeDemo = useCallback((change: (before: Progress) => Partial<Progress>) => {
    const before = readDemo();
    const after = { ...before, ...change(before) };
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(after));
    } catch {
      // Storage is blocked or full: progress still works until the page closes.
    }
    setProgress(after);
  }, []);

  const value = useMemo<Learning>(
    () => ({
      status,
      problem,
      courses,
      progress,
      isDemo,
      reload,
      startLesson: async (lessonId) => {
        if (isDemo) changeDemo(() => ({ lastLessonId: lessonId }));
        else await repository.startLesson(lessonId);
      },
      completeLesson: async (lessonId, seconds) => {
        if (isDemo) {
          changeDemo((before) => ({
            lastLessonId: lessonId,
            completedLessonIds: [...new Set([...before.completedLessonIds, lessonId])],
          }));
          return null;
        }
        const reward = await repository.completeLesson(lessonId, seconds);
        await reload();
        return reward;
      },
      reviewCard: async (cardId, understood) => {
        const change = (before: Progress) => {
          const others = before.understoodCardIds.filter((id) => id !== cardId);
          return { understoodCardIds: understood ? [...others, cardId] : others };
        };
        if (isDemo) return changeDemo(change);
        await repository.reviewCard(cardId, understood);
        setProgress((before) => ({ ...before, ...change(before) }));
      },
      recordQuiz: async (scope, score) => {
        if (!isDemo) return reload();
        const passed = score.correct * 100 >= PASS_SCORE * score.total;
        changeDemo((before) => ({
          quizScores: { ...before.quizScores, [scope]: score },
          passedQuizIds: passed ? [...new Set([...before.passedQuizIds, scope])] : before.passedQuizIds,
        }));
      },
    }),
    [status, problem, courses, progress, isDemo, reload, changeDemo]
  );

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

export function useLearning() {
  const context = useContext(LearningContext);
  if (!context) throw new Error("useLearning must be used inside LearningProvider");
  return context;
}
