import { BookOpen, Layers, Puzzle } from "lucide-react";
import type { Progress } from "@/lib/learning";

/** What demo mode does know: the progress kept in this browser. */
export function DemoStats({ progress }: { progress: Progress }) {
  const tiles = [
    { icon: BookOpen, look: "bg-lime", value: progress.completedLessonIds.length, label: "Pelajaran" },
    { icon: Puzzle, look: "bg-tangerine", value: progress.passedQuizIds.length, label: "Kuis lulus" },
    { icon: Layers, look: "bg-lavender", value: progress.understoodCardIds.length, label: "Kartu paham" },
  ];
  return (
    <dl aria-label="Progres di browser ini" className="grid grid-cols-3 gap-3 sm:gap-4">
      {tiles.map(({ icon: Icon, look, value, label }) => (
        <div key={label} className={`flex flex-col-reverse justify-end rounded-3xl p-4 sm:p-5 ${look}`}>
          <dt className="text-sm font-semibold">{label}</dt>
          <dd className="text-title tabular-nums">
            <Icon className="mb-2 h-6 w-6" aria-hidden="true" />
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
