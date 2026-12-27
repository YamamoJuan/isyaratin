import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { Card } from "@/components/ui/feedback";
import { findLesson, type Progress } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";

/** The lessons finished last, with the latest score of their exercise. */
export function RecentLessons({
  courses,
  progress,
  isDemo,
}: {
  courses: LmsCourse[];
  progress: Progress;
  isDemo: boolean;
}) {
  // The database lists the newest first; the browser adds the newest at the end.
  const ids = isDemo ? [...progress.completedLessonIds].reverse() : progress.completedLessonIds;
  const lessons = ids.flatMap((id) => findLesson(courses, (l) => l.id === id)?.lesson ?? []).slice(0, 4);
  if (lessons.length === 0) return null;
  return (
    <Card>
      <h2 className="text-heading">Terakhir selesai</h2>
      <ul className="mt-2 divide-y divide-line">
        {lessons.map((lesson) => {
          const score = progress.quizScores[lesson.id];
          return (
            <li key={lesson.id}>
              <Link
                href={score ? `/kuis/${lesson.slug}` : `/belajar/${lesson.slug}`}
                className="-mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-mist"
              >
                <CircleCheck className="h-6 w-6 shrink-0 text-good" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{lesson.title}</span>
                  <span className="block text-sm text-ink-soft">
                    {score ? `Latihan ${score.correct}/${score.total}, ulangi` : "Buka lagi"}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
