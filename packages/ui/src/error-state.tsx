export function ErrorState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-red-400/20 bg-red-400/[0.04] px-6 py-6">
      <p className="text-[11px] font-medium uppercase tracking-wider text-red-300">
        Error
      </p>
      <h3 className="mt-2 text-base font-medium text-white">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-zinc-400">{description}</p>
    </div>
  );
}
