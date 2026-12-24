"use client";

import React, { createContext, useContext, useState } from "react";
import { MOCK_USER } from "@/lib/data/dashboard";

interface LearningState {
  xp: number;
  streakDays: number;
  completedLessonIds: string[];
  dailyChallengeDone: boolean;
  completeLesson: (lessonId: string, xpReward: number) => void;
  addXp: (amount: number) => void;
  completeDailyChallenge: (xpReward: number) => void;
}

const LearningContext = createContext<LearningState | null>(null);

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const [xp, setXp] = useState<number>(MOCK_USER.initialXp);
  const [streakDays] = useState<number>(MOCK_USER.streakDays);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([
    "sapaan-halo",
  ]);
  const [dailyChallengeDone, setDailyChallengeDone] = useState<boolean>(false);

  const completeLesson = (lessonId: string, xpReward: number) => {
    setCompletedLessonIds((prev) => {
      if (prev.includes(lessonId)) return prev;
      setXp((current) => current + xpReward);
      return [...prev, lessonId];
    });
  };

  const addXp = (amount: number) => {
    setXp((current) => current + amount);
  };

  const completeDailyChallenge = (xpReward: number) => {
    if (!dailyChallengeDone) {
      setDailyChallengeDone(true);
      setXp((current) => current + xpReward);
    }
  };

  return (
    <LearningContext.Provider
      value={{
        xp,
        streakDays,
        completedLessonIds,
        dailyChallengeDone,
        completeLesson,
        addXp,
        completeDailyChallenge,
      }}
    >
      {children}
    </LearningContext.Provider>
  );
}

export function useLearning() {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error("useLearning must be used inside LearningProvider");
  }
  return ctx;
}
