import { stats } from "../data/catalog";

export function StatsStrip() {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 rounded-lg border border-line bg-white px-6 py-4 shadow-card">
      {stats.map((s) => (
        <div key={s.label} className="flex items-baseline gap-2">
          <span className="tabular text-[22px] font-bold text-brand">{s.value}</span>
          <span className="text-[12px] text-muted">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
