"use client";

import { Button } from "@/components/ui/Button";
import { Message } from "@/components/ui/feedback";
import { useLearning } from "@/lib/context/LearningContext";

/** Shows its children once courses and progress are loaded. */
export function WhenReady({ children }: { children: (learning: ReturnType<typeof useLearning>) => React.ReactNode }) {
  const learning = useLearning();
  if (learning.status === "loading") {
    return (
      <p role="status" className="px-5 py-32 text-center text-ink-soft">
        Memuat…
      </p>
    );
  }
  if (learning.status === "error") {
    return (
      <Message title="Pelajaran belum bisa dimuat" text="Periksa koneksi internetmu.">
        <Button onClick={learning.reload}>Coba lagi</Button>
      </Message>
    );
  }
  return children(learning);
}
