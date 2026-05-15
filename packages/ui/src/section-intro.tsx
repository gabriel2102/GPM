export function SectionIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="space-y-1.5">
      {eyebrow ? (
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          {eyebrow}
        </p>
      ) : null}
      <h3 className="text-lg font-medium text-white">{title}</h3>
      {description ? (
        <p className="max-w-3xl text-sm leading-relaxed text-zinc-400">
          {description}
        </p>
      ) : null}
    </div>
  );
}
