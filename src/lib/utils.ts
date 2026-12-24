import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without this, tailwind-merge takes text-title for a colour and drops it next to text-ink.
const merge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["display", "title", "heading"] }] } },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
