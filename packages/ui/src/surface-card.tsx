import type { PropsWithChildren, ReactNode } from "react";

interface SurfaceCardProps extends PropsWithChildren {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
}

export function SurfaceCard({
  eyebrow,
  title,
  description,
  children,
}: SurfaceCardProps) {
  return (
    <section className="rounded-lg border border-white/[0.08] bg-[#15151c] p-6">
      <div className="space-y-1.5">
        {eyebrow ? (
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-lg font-medium text-white">{title}</h2>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
            {description}
          </p>
        ) : null}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}
