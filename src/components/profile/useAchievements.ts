import { useCallback, useEffect, useState } from "react";
import { fetchAchievements } from "@/lib/lms/repository";
import type { Achievement } from "@/types/lms";

export function useAchievements() {
  const [list, setList] = useState<Achievement[] | "loading" | "error">("loading");
  const load = useCallback(() => {
    setList("loading");
    fetchAchievements().then(setList, (error) => {
      console.error("Achievements could not be loaded:", error);
      setList("error");
    });
  }, []);
  useEffect(load, [load]);
  return { list, load };
}
