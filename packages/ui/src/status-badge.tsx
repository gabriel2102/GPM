import type { PropsWithChildren } from "react";

import { cn } from "./utils/cn";

export type StatusBadgeTone =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "muted"
  | "brand";

export function StatusBadge({
  tone = "default",
  children,
}: PropsWithChildren<{ tone?: StatusBadgeTone }>) {
  const toneClass =
    tone === "success"
      ? "border-success/30 text-success"
      : tone === "warning"
        ? "border-amber-400/30 text-amber-300"
        : tone === "danger"
          ? "border-red-400/30 text-red-300"
          : tone === "brand"
            ? "border-brand/30 text-brand"
            : tone === "muted"
              ? "border-white/10 text-zinc-500"
              : "border-white/10 text-zinc-300";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border bg-transparent px-2 py-0.5 text-[11px] font-medium",
        toneClass,
      )}
    >
      {children}
    </span>
  );
}
