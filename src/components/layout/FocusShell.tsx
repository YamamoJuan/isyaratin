import Link from "next/link";
import { X } from "lucide-react";
import { ProgressBar } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

interface Props {
  close: { href: string; label: string };
  /** 0 to 100 */
  progress: number;
  /** Colours the bottom bar after an answer. */
  tone?: "good" | "bad";
  /** The bottom bar: feedback and the one button that moves on. */
  action: React.ReactNode;
  children: React.ReactNode;
}

/** Lessons and quizzes: no menu, only closing, progress, content and one action in a fixed place. */
export function FocusShell({ close, progress, tone, action, children }: Props) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-3 py-2">
        <Link
          href={close.href}
          aria-label={close.label}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-soft hover:bg-mist hover:text-ink"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </Link>
        <ProgressBar value={Math.round(progress)} label="Progres" className="mr-2 flex-1" />
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-4">{children}</main>
      <footer
        className={cn(
          "sticky bottom-0 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]",
          tone === "good" && "border-good-soft bg-good-soft",
          tone === "bad" && "border-bad-soft bg-bad-soft"
        )}
      >
        <div className="mx-auto max-w-3xl px-5 py-4">{action}</div>
      </footer>
    </div>
  );
}
