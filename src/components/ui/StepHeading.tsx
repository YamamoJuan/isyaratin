"use client";

import { useEffect, useRef } from "react";

/** Give it a key per step: the new heading takes focus, so keyboard and screen reader users follow along. */
export function StepHeading(props: React.ComponentProps<"h1">) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return <h1 ref={ref} tabIndex={-1} {...props} />;
}
