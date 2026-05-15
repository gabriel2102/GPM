export function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-lg border border-white/[0.08] bg-[#15151c] px-5 py-5">
      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-3 text-2xl font-medium tabular-nums text-white">{value}</p>
      {detail ? (
        <p className="mt-1 text-xs text-zinc-500">{detail}</p>
      ) : null}
    </div>
  );
}
