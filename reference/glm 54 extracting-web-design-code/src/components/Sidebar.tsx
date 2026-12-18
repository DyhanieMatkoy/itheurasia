import { ShieldCheck, Truck, CreditCard } from "lucide-react";
import { regions, suppliers, trending, type CategoryId, type RegionId } from "../data/catalog";
import { cn } from "../utils/cn";

interface SidebarProps {
  region: RegionId | "all";
  onRegion: (region: RegionId | "all") => void;
  onCategory: (category: CategoryId) => void;
}

const WHY = [
  { icon: ShieldCheck, title: "Verified suppliers", text: "Every supplier is audited on-site each year." },
  { icon: CreditCard, title: "Secure payments", text: "Escrow until the goods are inspected." },
  { icon: Truck, title: "Eurasia logistics", text: "Rail, road and sea freight across 48 countries." },
];

export function Sidebar({ region, onRegion, onCategory }: SidebarProps) {
  return (
    <aside className="space-y-5">
      <section className="rounded-lg border border-line bg-white p-5 shadow-card">
        <h3 className="text-[17px] font-semibold text-ink">Explore Eurasia</h3>
        <ul className="mt-2 space-y-0.5">
          <li>
            <button
              onClick={() => onRegion("all")}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[14px] transition-colors",
                region === "all" ? "bg-brand-light font-medium text-brand" : "text-ink hover:bg-surface",
              )}
            >
              All regions
              <span className="tabular text-[12px] text-muted">{suppliers.length}</span>
            </button>
          </li>
          {regions.map((r) => {
            const count = suppliers.filter((s) => s.region === r.id).length;
            const active = region === r.id;
            return (
              <li key={r.id}>
                <button
                  onClick={() => onRegion(r.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[14px] transition-colors",
                    active ? "bg-brand-light font-medium text-brand" : "text-ink hover:bg-surface",
                  )}
                >
                  {r.label}
                  <span className="tabular text-[12px] text-muted">{count}</span>
                </button>
                {active && <p className="px-2.5 pb-1.5 pt-0.5 text-[12px] leading-snug text-muted">{r.blurb}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-lg border border-line bg-white p-5 shadow-card">
        <h3 className="text-[17px] font-semibold text-ink">Trending Categories</h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {trending.map((t) => (
            <button
              key={t.label}
              onClick={() => onCategory(t.category)}
              className="group relative aspect-[2/1] overflow-hidden rounded-md bg-surface"
            >
              <img src={t.image} alt={t.label} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 pb-1.5 pt-5 text-left text-[11px] font-medium leading-tight text-white">
                {t.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5 shadow-card">
        <h3 className="text-[17px] font-semibold text-ink">Why source in Eurasia</h3>
        <ul className="mt-3 space-y-3">
          {WHY.map((w) => (
            <li key={w.title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-light text-brand">
                <w.icon className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink">{w.title}</p>
                <p className="text-[12px] leading-snug text-muted">{w.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
