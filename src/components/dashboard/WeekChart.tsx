import { cn } from "@/lib/utils";
import type { LearningStats } from "@/lib/learning";

/** The day is a date without a time, so it is read and written in the same zone. */
const dayName = (day: string, weekday: "short" | "long") =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("id-ID", { weekday, timeZone: "UTC" });

/** XP per day for the last seven days; today is the last bar. */
export function WeekChart({ week }: { week: LearningStats["week"] }) {
  const most = Math.max(...week.map((d) => d.xp), 1);
  return (
    <ul className="flex h-36 gap-2">
      {week.map(({ day, xp }, i) => {
        const today = i === week.length - 1;
        return (
          <li key={day} className="group relative flex flex-1 flex-col items-center gap-1">
            <span className="sr-only">
              {dayName(day, "long")}: {xp} XP
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "text-sm tabular-nums",
                !(today || (xp === most && xp > 0)) && "opacity-0 transition-opacity group-hover:opacity-100"
              )}
            >
              {xp}
            </span>
            <span aria-hidden="true" className="flex w-full flex-1 items-end justify-center border-b border-line">
              <span
                className="w-full max-w-6 rounded-t bg-primary"
                style={{ height: xp ? `max(4px, ${(xp / most) * 100}%)` : 0 }}
              />
            </span>
            <span aria-hidden="true" className={cn("text-sm", today ? "font-bold" : "text-ink-soft")}>
              {today ? "Kini" : dayName(day, "short")}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
