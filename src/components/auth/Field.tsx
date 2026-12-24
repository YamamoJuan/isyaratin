"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface FieldProps extends React.ComponentProps<"input"> {
  label: string;
  name: string;
  hint?: string;
  error?: string;
}

/** Password fields get a button that shows what was typed. */
export function Field({ label, hint, error, type = "text", ...props }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const note = error ?? hint;
  const ToggleIcon = visible ? EyeOff : Eye;

  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={visible ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={cn(
            "h-12 w-full rounded-xl border bg-paper px-4",
            error ? "border-bad" : "border-line",
            isPassword && "pr-12"
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${label.toLowerCase()}`}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-xl text-ink-soft hover:text-ink"
          >
            <ToggleIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} className={cn("mt-1.5 text-sm", error ? "text-bad" : "text-ink-soft")}>
          {note}
        </p>
      )}
    </div>
  );
}
