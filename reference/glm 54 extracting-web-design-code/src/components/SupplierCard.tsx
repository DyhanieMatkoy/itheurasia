import { BadgeCheck, Heart, Star } from "lucide-react";
import type { Supplier } from "../data/catalog";
import { cn } from "../utils/cn";
import { Flag } from "./Flags";

interface SupplierCardProps {
  supplier: Supplier;
  saved: boolean;
  onSave: (id: string) => void;
  onView: (id: string) => void;
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="relative inline-flex shrink-0" aria-label={`${rating} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} className="h-[14px] w-[14px] text-line" fill="currentColor" strokeWidth={0} />
      ))}
      <span className="absolute inset-0 flex overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} className="h-[14px] w-[14px] text-star" fill="currentColor" strokeWidth={0} />
        ))}
      </span>
    </span>
  );
}

export function SupplierCard({ supplier, saved, onSave, onView }: SupplierCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-float">
      <button onClick={() => onView(supplier.id)} className="relative block aspect-[2.15/1] overflow-hidden bg-surface" aria-label={`View ${supplier.company}`}>
        <img
          src={supplier.image}
          alt={supplier.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {supplier.verified && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-brand shadow-card">
            <BadgeCheck className="h-3.5 w-3.5" /> Verified
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="flex items-center gap-2 text-[17px] font-semibold leading-tight text-ink">
          <Flag id={supplier.flag} />
          {supplier.title}
        </h3>
        <div className="mt-2 flex items-center gap-1.5 text-[12px] text-muted">
          <Stars rating={supplier.rating} />
          <span className="tabular font-medium text-ink">{supplier.rating.toFixed(1)}</span>
          <span>({supplier.reviews.toLocaleString("en-US")} reviews)</span>
        </div>
        <p className="mt-1 truncate text-[12px] text-muted">
          {supplier.company} · {supplier.country}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={() => onView(supplier.id)}
            className="inline-flex h-9 items-center rounded-md bg-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.98]"
          >
            View Supplier
          </button>
          <button
            onClick={() => onSave(supplier.id)}
            aria-pressed={saved}
            aria-label={saved ? "Remove from saved" : "Save supplier"}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-md border transition-colors active:scale-95",
              saved ? "border-brand bg-brand-light text-brand" : "border-line text-muted hover:border-brand/50 hover:text-brand",
            )}
          >
            <Heart className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
    </article>
  );
}
