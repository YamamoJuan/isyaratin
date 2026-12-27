"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

interface Props {
  close: { href: string; label: string };
  /** What is lost by closing now. Asks first when given. */
  loses?: string;
  /** 0 to 100 */
  progress: number;
  /** Where the learner is, under the progress bar. */
  above?: React.ReactNode;
  /** Colours the bottom bar after an answer. */
  tone?: "good" | "bad";
  /** The bottom bar: feedback and the one button that moves on. */
  action: React.ReactNode;
  children: React.ReactNode;
}

/** Lessons and quizzes: no menu, only closing, progress, content and one action in a fixed place. */
export function FocusShell({ close, loses, progress, above, tone, action, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-3 py-2">
        <Link
          href={close.href}
          aria-label={close.label}
          onClick={(event) => {
            if (!loses) return;
            event.preventDefault();
            dialog.current?.showModal();
          }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-soft hover:bg-mist hover:text-ink"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </Link>
        <ProgressBar value={Math.round(progress)} label="Progres" className="mr-2 flex-1" />
      </header>
      {above && <div className="mx-auto w-full max-w-3xl px-5">{above}</div>}
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-4">{children}</main>
      <footer
        className={cn(
          "sticky bottom-0 border-t transition-colors duration-300 border-line bg-card pb-[env(safe-area-inset-bottom)]",
          tone === "good" && "border-good-soft bg-good-soft",
          tone === "bad" && "border-bad-soft bg-bad-soft"
        )}
      >
        <div className="mx-auto max-w-3xl px-5 py-4">{action}</div>
      </footer>
      {loses && (
        <dialog
          ref={dialog}
          aria-labelledby="leave-title"
          className="w-[min(24rem,calc(100%-2.5rem))] rounded-3xl bg-card p-6 text-ink backdrop:bg-ink/50"
        >
          <h2 id="leave-title" className="text-heading">
            Keluar sekarang?
          </h2>
          <p className="mt-2 text-ink-soft">{loses}</p>
          <div className="mt-6 flex flex-col gap-3">
            <Button onClick={() => dialog.current?.close()}>Lanjut belajar</Button>
            <Button variant="quiet" onClick={() => router.push(close.href)}>
              Keluar
            </Button>
          </div>
        </dialog>
      )}
    </div>
  );
}
