import { useEffect } from "react";
import { BadgeCheck, Building2, Clock, Heart, Package, Send, Users, X } from "lucide-react";
import { categoryLabel, regionLabel, type Supplier } from "../data/catalog";
import { cn } from "../utils/cn";
import { Flag } from "./Flags";
import { Stars } from "./SupplierCard";

interface SupplierModalProps {
  supplier: Supplier | null;
  saved: boolean;
  onSave: (id: string) => void;
  onQuote: (id: string) => void;
  onClose: () => void;
}

export function SupplierModal({ supplier, saved, onSave, onQuote, onClose }: SupplierModalProps) {
  useEffect(() => {
    if (!supplier) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [supplier, onClose]);

  if (!supplier) return null;

  const facts = [
    { icon: Building2, label: "Founded", value: String(supplier.founded) },
    { icon: Users, label: "Employees", value: supplier.employees },
    { icon: Package, label: "Minimum order", value: supplier.moq },
    { icon: Clock, label: "Response time", value: supplier.responseTime },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={supplier.company}>
      <div className="absolute inset-0 bg-navy/60 animate-overlay" onClick={onClose} />
      <div className="dialog-panel relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-float sm:rounded-2xl">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-card transition-colors hover:bg-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative h-44 shrink-0 sm:h-52">
          <img src={supplier.image} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-navy/10 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-white">
                <Flag id={supplier.flag} className="h-4 w-6" />
                <h2 className="text-[22px] font-bold leading-tight">{supplier.title}</h2>
              </div>
              <p className="mt-1 text-[13px] text-white/85">
                {supplier.company} · {supplier.country} · {regionLabel(supplier.region)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-md bg-white/95 px-2.5 py-1 text-[12px] text-ink">
              <Stars rating={supplier.rating} />
              <span className="tabular font-semibold">{supplier.rating.toFixed(1)}</span>
              <span className="text-muted">({supplier.reviews.toLocaleString("en-US")})</span>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {supplier.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2.5 py-1 text-[12px] font-semibold text-brand">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified supplier
              </span>
            )}
            <span className="rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-ink">{categoryLabel(supplier.category)}</span>
            <span className="rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-ink">{supplier.country}</span>
          </div>

          <p className="mt-4 text-[15px] leading-relaxed text-ink">{supplier.description}</p>
          <p className="mt-2 text-[13px] text-muted">{supplier.tagline}</p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-lg border border-line bg-surface p-3">
                <f.icon className="h-4 w-4 text-brand" strokeWidth={1.9} />
                <p className="mt-2 text-[11px] uppercase tracking-wide text-muted">{f.label}</p>
                <p className="tabular text-[14px] font-semibold text-ink">{f.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-muted">Main products</h4>
              <ul className="mt-2 space-y-1.5">
                {supplier.products.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-[14px] text-ink">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-muted">Certifications</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {supplier.certifications.map((c) => (
                  <span key={c} className="rounded-md border border-line bg-white px-2.5 py-1 text-[12px] font-medium text-ink">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-line bg-white px-5 py-3 sm:px-6">
          <button
            onClick={() => onQuote(supplier.id)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-brand text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.98]"
          >
            <Send className="h-4 w-4" /> Request Quote
          </button>
          <button
            onClick={() => onSave(supplier.id)}
            aria-pressed={saved}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-md border px-4 text-[14px] font-medium transition-colors active:scale-[0.98]",
              saved ? "border-brand bg-brand-light text-brand" : "border-line text-ink hover:border-brand/50 hover:text-brand",
            )}
          >
            <Heart className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
