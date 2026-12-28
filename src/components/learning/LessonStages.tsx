import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** The parts of a lesson, so the learner sees what is behind them and what is still to come. */
export function LessonStages({ title, stages, current }: { title: string; stages: string[]; current: string }) {
  const at = stages.indexOf(current);
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
      <p className="font-semibold">{title}</p>
      <ol className="flex flex-wrap gap-1.5">
        {stages.map((stage, i) => (
          <li
            key={stage}
            aria-current={i === at ? "step" : undefined}
            className={cn(
              "flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition-colors",
              i < at ? "bg-primary-soft text-primary" : i === at ? "bg-ink text-white" : "bg-mist text-ink-soft"
            )}
          >
            {i < at && <Check className="h-4 w-4 animate-pop" role="img" aria-label="Selesai:" />}
            {stage}
          </li>
        ))}
      </ol>
    </div>
  );
}
