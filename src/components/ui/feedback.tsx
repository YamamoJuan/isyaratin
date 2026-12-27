import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-3 overflow-hidden rounded-full bg-mist", className)}
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${value}%` }} />
    </div>
  );
}

const TONES = {
  info: { icon: Info, look: "bg-mist text-ink" },
  good: { icon: CircleCheck, look: "bg-good-soft text-good" },
  bad: { icon: CircleAlert, look: "bg-bad-soft text-bad" },
};

export function Notice({
  tone = "info",
  className,
  children,
  ...props
}: { tone?: keyof typeof TONES } & React.ComponentProps<"div">) {
  const { icon: Icon, look } = TONES[tone];
  return (
    <div className={cn("flex gap-3 rounded-xl px-4 py-3 text-sm", look, className)} {...props}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

/** A white card on the warm page. */
export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("rounded-3xl border border-line/60 bg-card p-5 shadow-card sm:p-6", className)} {...props} />;
}

/** The shape of a page while its data loads. */
export function Skeleton() {
  return (
    <div role="status" className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
      <span className="sr-only">Memuat…</span>
      <div aria-hidden="true" className="animate-pulse space-y-6">
        <div className="h-9 w-56 rounded-xl bg-mist" />
        <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <div className="h-64 rounded-3xl bg-mist" />
          <div className="h-64 rounded-3xl bg-mist" />
        </div>
        <div className="h-40 rounded-3xl bg-mist" />
      </div>
    </div>
  );
}

/** Takes the place of page content that is empty, missing or failed. Always offers a next step. */
export function Message({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-5 py-20 text-center">
      <h1 className="text-title">{title}</h1>
      {text && <p className="text-ink-soft">{text}</p>}
      <div className="mt-3 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

export function Unverified({ what = "Ilustrasi", className }: { what?: string; className?: string }) {
  return <p className={cn("text-sm text-ink-soft", className)}>{what}, belum diverifikasi sebagai BISINDO</p>;
}
