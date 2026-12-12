export function SpendBar({ spent, limit, label }: { spent: string; limit: string; label: string }) {
  const s = Number(spent);
  const l = Number(limit);
  const pct = l > 0 ? Math.min(100, Math.round((s / l) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={l}
        aria-valuenow={s}
        aria-valuetext={`${spent} of ${limit} spent`}
        className="h-3 w-full overflow-hidden rounded-sm border-[1.5px] border-ink bg-white"
      >
        <div className={`h-full ${pct >= 100 ? "bg-red" : "bg-ink"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
