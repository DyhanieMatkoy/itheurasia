import { useState } from "react";
import { Plus, SearchX } from "lucide-react";
import { categories, categoryLabel, formatPrice, supplierById, type CategoryId, type Product } from "../data/catalog";
import { cn } from "../utils/cn";
import { Flag } from "./Flags";

interface ProductsSectionProps {
  products: Product[];
  query: string;
  onAdd: (productId: string) => void;
  onClearFilters: () => void;
}

export function ProductsSection({ products, query, onAdd, onClearFilters }: ProductsSectionProps) {
  const [chip, setChip] = useState<CategoryId | "all">("all");
  const visible = products.filter((p) => chip === "all" || p.category === chip);

  return (
    <section id="products" className="scroll-mt-[52px] bg-white py-12">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[24px] font-bold text-ink">Popular Products</h2>
            <p className="mt-1 text-[14px] text-muted">Competitive quotes from verified Eurasian manufacturers</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setChip("all")} className={cn("rounded-full px-3 py-1 text-[12px] font-medium transition-colors", chip === "all" ? "bg-navy text-white" : "bg-surface text-ink hover:bg-line")}>
              All
            </button>
            {categories.map((c) => (
              <button key={c.id} onClick={() => setChip(c.id)} className={cn("rounded-full px-3 py-1 text-[12px] font-medium transition-colors", chip === c.id ? "bg-navy text-white" : "bg-surface text-ink hover:bg-line")}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="mt-8 flex flex-col items-center rounded-lg border border-dashed border-line py-14 text-center">
            <SearchX className="h-10 w-10 text-muted" strokeWidth={1.5} />
            <p className="mt-3 text-[15px] font-medium text-ink">No products match {query ? `“${query}”` : "this filter"}</p>
            <button onClick={onClearFilters} className="mt-3 text-[13px] font-medium text-brand hover:underline">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {visible.map((p) => {
              const s = supplierById(p.supplierId);
              return (
                <article key={p.id} className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-float">
                  <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                    <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute left-2 top-2 rounded bg-white/95 px-2 py-0.5 text-[11px] font-medium text-ink">{categoryLabel(p.category)}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-3">
                    <p className="text-[15px] font-semibold text-ink">
                      <span className="tabular">{formatPrice(p.price)}</span> <span className="text-[12px] font-normal text-muted">/ {p.unit}</span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink">{p.name}</p>
                    <p className="mt-1 text-[11px] text-muted">MOQ {p.moq}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
                        <Flag id={s?.flag ?? "de"} />
                        <span className="truncate">{s?.country}</span>
                      </span>
                      <button
                        onClick={() => onAdd(p.id)}
                        aria-label={`Add ${p.name} to inquiry list`}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-brand/40 bg-brand-light px-2 text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
