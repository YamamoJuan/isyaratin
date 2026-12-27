import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/lms";

/** The names come from the database; the looks follow the current palette. */
export const AVATARS: Record<UserProfile["avatar_seed"], { label: string; look: string }> = {
  cobalt: { label: "Biru", look: "bg-accent text-white" },
  lavender: { label: "Lavender", look: "bg-lavender text-ink" },
  lime: { label: "Hijau muda", look: "bg-lime text-ink" },
  tangerine: { label: "Oranye", look: "bg-tangerine text-ink" },
  ink: { label: "Hitam", look: "bg-ink text-white" },
};

export function Avatar({
  name,
  seed,
  className,
}: {
  name: string;
  seed: UserProfile["avatar_seed"];
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold",
        AVATARS[seed].look,
        className
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
