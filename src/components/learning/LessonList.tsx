import Link from "next/link";
import { ChevronRight, CircleCheck, Lock } from "lucide-react";
import { HandImage, Stage } from "@/components/ui/Stage";
import { lockedBy } from "@/lib/learning";
import type { LmsCourse } from "@/types/lms";
import { cn } from "@/lib/utils";

/** The lessons of a course in order, with what is done, open and locked. */
export function LessonList({ course, completed }: { course: LmsCourse; completed: string[] }) {
  return (
    <div className="space-y-8">
      {course.modules
        .filter((mod) => mod.lessons.length > 0)
        .map((mod) => {
          const lock = lockedBy(course, mod, completed);
          return (
            <section key={mod.id}>
              <h3 className="font-bold">{mod.title}</h3>
              {lock && (
                <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  Terbuka setelah “{lock.title}” selesai
                </p>
              )}
              <ul className="mt-2 divide-y divide-line">
                {mod.lessons.map((lesson) => {
                  const done = completed.includes(lesson.id);
                  const row = (
                    <>
                      <Stage className={cn("h-16 w-16 shrink-0 rounded-xl", lock && "opacity-40")}>
                        <HandImage poseId={lesson.pose_id} alt="" />
                      </Stage>
                      <span className="flex-1">
                        <span className={cn("block font-semibold", lock && "text-ink-soft")}>{lesson.title}</span>
                        <span className="text-sm text-ink-soft">
                          {done ? "Selesai" : `${lesson.duration_minutes} menit`}
                        </span>
                      </span>
                      {done ? (
                        <CircleCheck className="h-6 w-6 text-good" aria-hidden="true" />
                      ) : (
                        !lock && <ChevronRight className="h-6 w-6 text-ink-soft" aria-hidden="true" />
                      )}
                    </>
                  );
                  return (
                    <li key={lesson.id}>
                      {lock ? (
                        <div className="flex items-center gap-4 py-3">{row}</div>
                      ) : (
                        <Link
                          href={`/belajar/${lesson.slug}`}
                          className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-mist"
                        >
                          {row}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
    </div>
  );
}
