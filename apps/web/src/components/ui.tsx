import Link from "next/link";
import type { PropsWithChildren } from "react";

import { cn } from "@grupi/ui";

export {
  Surface,
  SectionIntro,
  MetricCard,
  StatusBadge,
  EmptyState,
  ErrorState,
} from "@grupi/ui";
export type { StatusBadgeTone } from "@grupi/ui";

export function ActionLink({
  href,
  variant = "secondary",
  children,
}: PropsWithChildren<{ href: string; variant?: "primary" | "secondary" }>) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition",
        variant === "primary"
          ? "bg-brand text-white hover:bg-brand-soft"
          : "border border-white/[0.12] bg-transparent text-zinc-200 hover:bg-white/[0.04] hover:text-white",
      )}
    >
      {children}
    </Link>
  );
}
