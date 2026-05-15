import type { PropsWithChildren } from "react";

import { cn } from "./utils/cn";

export function Surface({
  className,
  children,
}: PropsWithChildren<{ className?: string }>) {
  return (
    <section
      className={cn(
        "rounded-lg border border-white/[0.08] bg-[#15151c] p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}
