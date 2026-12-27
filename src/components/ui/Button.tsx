import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  /** The one main action of a screen. */
  primary:
    "bg-primary text-white shadow-[0_3px_0_0_theme(colors.primary.dark)] hover:bg-primary-dark active:translate-y-[3px] active:shadow-none",
  secondary: "border border-line bg-card text-ink hover:bg-mist",
  quiet: "text-primary hover:bg-primary-soft",
};

interface Look {
  variant?: keyof typeof VARIANTS;
  className?: string;
}

const look = ({ variant = "primary", className }: Look) =>
  cn(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-center font-semibold transition",
    VARIANTS[variant],
    className
  );

export function Button({
  variant,
  className,
  busy,
  disabled,
  children,
  type = "button",
  ...props
}: Look & { busy?: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={look({ variant, className: cn("disabled:cursor-not-allowed disabled:opacity-50", className) })}
      {...props}
    >
      {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, className, ...props }: Look & React.ComponentProps<typeof Link>) {
  return <Link className={look({ variant, className })} {...props} />;
}
