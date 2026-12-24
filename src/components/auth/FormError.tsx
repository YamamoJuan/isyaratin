"use client";

import { useEffect, useRef } from "react";
import { Notice } from "@/components/ui/feedback";

/** Takes focus, because the button that had it was disabled while the form was sent. */
export function FormError({ children }: { children?: string }) {
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => notice.current?.focus(), [children]);

  return (
    children && (
      <Notice ref={notice} tone="bad" role="alert" tabIndex={-1}>
        {children}
      </Notice>
    )
  );
}
