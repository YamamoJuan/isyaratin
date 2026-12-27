"use client";

import { Button } from "@/components/ui/Button";
import { Message, Skeleton } from "@/components/ui/feedback";
import { useLearning } from "@/lib/context/LearningContext";

/** Shows its children once courses and progress are loaded. */
export function WhenReady({ children }: { children: (learning: ReturnType<typeof useLearning>) => React.ReactNode }) {
  const learning = useLearning();
  if (learning.status === "loading") {
    return <Skeleton />;
  }
  if (learning.status === "error" && learning.problem === "schema") {
    return (
      <Message title="Database belum diperbarui">
        <div className="space-y-3 text-ink-soft">
          <p>
            Versi aplikasi ini membutuhkan migration sampai <strong className="text-ink">009</strong>. Pengelola perlu
            menjalankan file di <code>supabase/migrations</code> yang belum diterapkan. Langkahnya ada di{" "}
            <code>SUPABASE_SETUP.md</code>.
          </p>
          <p>
            Untuk mencoba tanpa database, jalankan <code>npm run demo</code>.
          </p>
        </div>
        <Button onClick={learning.reload}>Coba lagi</Button>
      </Message>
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
