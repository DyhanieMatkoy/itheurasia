import { useEffect } from "react";
import { CheckCircle2, Heart, Inbox, MessageSquare, ShoppingCart, Trash2, X } from "lucide-react";
import { formatPrice, messages, productById, supplierById, type DrawerTab } from "../data/catalog";
import { cn } from "../utils/cn";
import { Flag } from "./Flags";

export interface InquiryItem {
  type: "product" | "supplier";
  id: string;
}

interface DrawerProps {
  open: boolean;
  tab: DrawerTab;
  items: InquiryItem[];
  favorites: string[];
  submitted: boolean;
  onTab: (tab: DrawerTab) => void;
  onRemove: (item: InquiryItem) => void;
  onRemoveFavorite: (id: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

const TABS: { id: DrawerTab; label: string; icon: typeof ShoppingCart }[] = [
  { id: "inquiry", label: "Inquiry list", icon: ShoppingCart },
  { id: "saved", label: "Saved", icon: Heart },
  { id: "messages", label: "Messages", icon: MessageSquare },
];

export function Drawer({ open, tab, items, favorites, submitted, onTab, onRemove, onRemoveFavorite, onSubmit, onClose }: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const inquiryProducts = items.filter((i) => i.type === "product");
  const inquirySuppliers = items.filter((i) => i.type === "supplier");

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Inquiry list">
      <div className="absolute inset-0 bg-navy/50 animate-overlay" onClick={onClose} />
      <aside className="drawer-panel absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-float">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-[18px] font-semibold text-ink">{tab === "inquiry" ? "Inquiry list" : tab === "saved" ? "Saved suppliers" : "Messages"}</h2>
          <button onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-line px-3 py-2">
          {TABS.map((t) => {
            const count = t.id === "inquiry" ? items.length : t.id === "saved" ? favorites.length : 0;
            return (
              <button
                key={t.id}
                onClick={() => onTab(t.id)}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                  tab === t.id ? "bg-brand-light text-brand" : "text-muted hover:bg-surface hover:text-ink",
                )}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
                {count > 0 && <span className="tabular rounded-full bg-brand px-1.5 text-[10px] font-semibold text-white">{count}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab === "inquiry" && submitted && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <CheckCircle2 className="h-14 w-14 text-brand" strokeWidth={1.5} />
              <h3 className="mt-4 text-[18px] font-semibold text-ink">Inquiry submitted</h3>
              <p className="mt-1 max-w-xs text-[13px] text-muted">
                Your request was sent to {items.length} {items.length === 1 ? "supplier" : "suppliers"}. Expect the first quotes within 24 hours.
              </p>
              <button onClick={onClose} className="mt-5 h-10 rounded-md bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-dark">
                Continue browsing
              </button>
            </div>
          )}

          {tab === "inquiry" && !submitted && (
            <>
              {items.length === 0 ? (
                <EmptyState icon={<ShoppingCart className="h-10 w-10" />} title="Your inquiry list is empty" text="Add products or request quotes from suppliers to collect them here." />
              ) : (
                <ul className="space-y-3">
                  {inquiryProducts.map((i) => {
                    const p = productById(i.id);
                    if (!p) return null;
                    const s = supplierById(p.supplierId);
                    return (
                      <li key={i.id} className="flex gap-3 rounded-lg border border-line p-3">
                        <img src={p.image} alt="" className="h-14 w-20 shrink-0 rounded-md object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-medium text-ink">{p.name}</p>
                          <p className="mt-0.5 text-[12px] text-muted">
                            {s?.company} · MOQ {p.moq}
                          </p>
                          <p className="tabular mt-1 text-[14px] font-semibold text-brand">
                            {formatPrice(p.price)} <span className="text-[12px] font-normal text-muted">/ {p.unit}</span>
                          </p>
                        </div>
                        <button onClick={() => onRemove(i)} aria-label="Remove" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                  {inquirySuppliers.map((i) => {
                    const s = supplierById(i.id);
                    if (!s) return null;
                    return (
                      <li key={i.id} className="flex gap-3 rounded-lg border border-line p-3">
                        <img src={s.image} alt="" className="h-14 w-20 shrink-0 rounded-md object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate text-[14px] font-medium text-ink">
                            <Flag id={s.flag} /> {s.company}
                          </p>
                          <p className="mt-0.5 text-[12px] text-muted">Quote request · {s.country}</p>
                          <p className="mt-1 text-[12px] text-muted">Response time {s.responseTime}</p>
                        </div>
                        <button onClick={() => onRemove(i)} aria-label="Remove" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {tab === "saved" && (
            <>
              {favorites.length === 0 ? (
                <EmptyState icon={<Heart className="h-10 w-10" />} title="No saved suppliers yet" text="Tap the heart on any supplier card to keep it here." />
              ) : (
                <ul className="space-y-3">
                  {favorites.map((id) => {
                    const s = supplierById(id);
                    if (!s) return null;
                    return (
                      <li key={id} className="flex gap-3 rounded-lg border border-line p-3">
                        <img src={s.image} alt="" className="h-14 w-20 shrink-0 rounded-md object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-medium text-ink">{s.title}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
                            <Flag id={s.flag} /> {s.company} · {s.country}
                          </p>
                        </div>
                        <button onClick={() => onRemoveFavorite(id)} aria-label="Unsave" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-brand hover:bg-brand-light">
                          <Heart className="h-4 w-4" fill="currentColor" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {tab === "messages" && (
            <ul className="space-y-2">
              {messages.map((m) => (
                <li key={m.id} className="flex gap-3 rounded-lg border border-line p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-[13px] font-bold text-brand">{m.initials}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[14px] font-medium text-ink">{m.from}</p>
                      <span className="shrink-0 text-[11px] text-muted">{m.time}</span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{m.snippet}</p>
                  </div>
                  {m.unread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
                </li>
              ))}
            </ul>
          )}
        </div>

        {tab === "inquiry" && !submitted && items.length > 0 && (
          <div className="border-t border-line px-5 py-4">
            <button onClick={onSubmit} className="h-10 w-full rounded-md bg-brand text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.99]">
              Submit inquiry ({items.length} {items.length === 1 ? "item" : "items"})
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center py-10 text-center">
      <span className="text-line">
        {icon}
        <Inbox className="hidden" />
      </span>
      <h3 className="mt-4 text-[16px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-xs text-[13px] text-muted">{text}</p>
    </div>
  );
}
