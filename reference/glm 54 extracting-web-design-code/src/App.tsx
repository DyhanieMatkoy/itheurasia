import { useCallback, useEffect, useMemo, useState } from "react";
import {
  categoryLabel,
  products as allProducts,
  regionLabel,
  supplierById,
  suppliers as allSuppliers,
  type CategoryId,
  type RegionId,
  type TradeShow,
} from "./data/catalog";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { CategoryBar } from "./components/CategoryBar";
import { SupplierCard } from "./components/SupplierCard";
import { Sidebar } from "./components/Sidebar";
import { SupplierModal } from "./components/SupplierModal";
import { Drawer, type InquiryItem } from "./components/Drawer";
import { ProductsSection } from "./components/ProductsSection";
import { TradeShows } from "./components/TradeShows";
import { StatsStrip } from "./components/StatsStrip";
import { Footer } from "./components/Footer";
import { Toast, type ToastMessage } from "./components/Toast";
import { AccountModal } from "./components/AccountModal";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { SearchX } from "lucide-react";

/* ---------- Persistence ---------- */
function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore quota errors */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- Page ---------- */
function MarketplacePage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [region, setRegion] = useState<RegionId | "all">("europe");
  const [favorites, setFavorites] = useStoredState<string[]>("eurasia:favorites", []);
  const [inquiries, setInquiries] = useStoredState<InquiryItem[]>("eurasia:inquiries", []);
  const [userName, setUserName] = useStoredState<string | null>("eurasia:user", null);

  const [drawer, setDrawer] = useState<{ open: boolean; tab: "inquiry" | "saved" | "messages" }>({ open: false, tab: "inquiry" });
  const [submitted, setSubmitted] = useState(false);
  const [activeSupplier, setActiveSupplier] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* Lock scroll while overlays are open */
  const overlayOpen = drawer.open || activeSupplier !== null || accountOpen;
  useEffect(() => {
    document.body.style.overflow = overlayOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [overlayOpen]);

  /* ---------- Filtering ---------- */
  const q = query.trim().toLowerCase();
  const match = (hay: string[]) => q === "" || hay.some((h) => h.toLowerCase().includes(q));

  const filteredSuppliers = useMemo(
    () =>
      allSuppliers
        .filter((s) => (region === "all" || s.region === region) && (category === "all" || s.category === category))
        .filter((s) => match([s.title, s.company, s.country, s.tagline, categoryLabel(s.category), regionLabel(s.region)]))
        .sort((a, b) => Number(!!b.featured) - Number(!!a.featured)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [region, category, q],
  );
  const filteredProducts = useMemo(
    () => allProducts.filter((p) => (category === "all" || p.category === category)).filter((p) => match([p.name, p.moq, supplierById(p.supplierId)?.country ?? ""])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [category, q],
  );

  const hasFilters = q !== "" || category !== "all" || region !== "all";
  let heading = "Featured Eurasian Suppliers";
  let subheading = "Hand-picked manufacturers and exporters across Europe and Asia";
  if (q) {
    heading = `Results for “${query.trim()}”`;
    subheading = `${filteredSuppliers.length} supplier${filteredSuppliers.length === 1 ? "" : "s"} and ${filteredProducts.length} product${filteredProducts.length === 1 ? "" : "s"} match your search`;
  } else if (category !== "all") {
    heading = `${categoryLabel(category)} Suppliers`;
    subheading = `${filteredSuppliers.length} supplier${filteredSuppliers.length === 1 ? "" : "s"} in ${regionLabel(region)}`;
  } else if (region !== "all") {
    heading = `${regionLabel(region)} Suppliers`;
    subheading = `${filteredSuppliers.length} verified supplier${filteredSuppliers.length === 1 ? "" : "s"} in ${regionLabel(region)}`;
  }

  /* ---------- Handlers ---------- */
  const selectCategory = (c: CategoryId | "all") => {
    setCategory(c);
    scrollTo("suppliers");
  };
  const selectRegion = (r: RegionId | "all") => setRegion(r);
  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setRegion("all");
  };
  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(id);
      showToast(exists ? "Removed from saved suppliers" : "Supplier saved");
      return exists ? prev.filter((f) => f !== id) : [...prev, id];
    });
  };
  const addInquiry = (item: InquiryItem, label: string) => {
    setInquiries((prev) => {
      const exists = prev.some((i) => i.type === item.type && i.id === item.id);
      showToast(exists ? `${label} is already in your inquiry list` : `${label} added to inquiry list`);
      return exists ? prev : [...prev, item];
    });
  };
  const openDrawer = (tab: "inquiry" | "saved" | "messages") => {
    setSubmitted(false);
    setDrawer({ open: true, tab });
  };
  const closeDrawer = () => {
    setDrawer((d) => ({ ...d, open: false }));
    if (submitted) {
      setInquiries([]);
      setSubmitted(false);
    }
  };

  const active = activeSupplier ? (supplierById(activeSupplier) ?? null) : null;

  return (
    <div className="min-h-screen bg-surface">
      <Header
        query={query}
        onQueryChange={setQuery}
        onSearch={() => scrollTo("suppliers")}
        favoritesCount={favorites.length}
        inquiryCount={inquiries.length}
        userName={userName}
        onUser={() => setAccountOpen(true)}
        onOpenDrawer={openDrawer}
      />

      <Hero onExplore={() => scrollTo("suppliers")} />
      <CategoryBar active={category} onSelect={selectCategory} />

      <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_264px]">
          <section id="suppliers" className="scroll-mt-[52px] min-w-0">
            <div className="text-center">
              <h2 className="text-[24px] font-bold text-ink">{heading}</h2>
              <p className="mt-1 text-[14px] text-muted">{subheading}</p>
            </div>

            {filteredSuppliers.length === 0 ? (
              <div className="mt-6 flex flex-col items-center rounded-lg border border-dashed border-line bg-white py-16 text-center">
                <SearchX className="h-10 w-10 text-muted" strokeWidth={1.5} />
                <p className="mt-3 text-[16px] font-medium text-ink">No suppliers found</p>
                <p className="mt-1 text-[13px] text-muted">Try another region, industry or search term.</p>
                <button onClick={clearFilters} className="mt-4 h-9 rounded-md bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark">
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredSuppliers.map((s) => (
                  <SupplierCard key={s.id} supplier={s} saved={favorites.includes(s.id)} onSave={toggleFavorite} onView={setActiveSupplier} />
                ))}
              </div>
            )}

            {hasFilters && filteredSuppliers.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[12px] text-muted">
                <span>Filters:</span>
                {q && (
                  <button onClick={() => setQuery("")} className="rounded-full bg-brand-light px-2.5 py-0.5 font-medium text-brand hover:bg-brand hover:text-white">
                    “{query.trim()}” ✕
                  </button>
                )}
                {category !== "all" && (
                  <button onClick={() => setCategory("all")} className="rounded-full bg-brand-light px-2.5 py-0.5 font-medium text-brand hover:bg-brand hover:text-white">
                    {categoryLabel(category)} ✕
                  </button>
                )}
                {region !== "all" && (
                  <button onClick={() => setRegion("all")} className="rounded-full bg-brand-light px-2.5 py-0.5 font-medium text-brand hover:bg-brand hover:text-white">
                    {regionLabel(region)} ✕
                  </button>
                )}
                <button onClick={clearFilters} className="ml-1 font-medium text-ink underline-offset-2 hover:underline">
                  Clear all
                </button>
              </div>
            )}

            <StatsStrip />
          </section>

          <Sidebar region={region} onRegion={selectRegion} onCategory={(c) => selectCategory(c)} />
        </div>
      </main>

      <ProductsSection products={filteredProducts} query={query} onAdd={(id) => addInquiry({ type: "product", id }, allProducts.find((p) => p.id === id)?.name ?? "Product")} onClearFilters={clearFilters} />

      <TradeShows onRegister={(t: TradeShow) => showToast(`Ticket request for ${t.name} received — details sent to your email`)} />

      <Footer />

      <SupplierModal
        supplier={active}
        saved={active ? favorites.includes(active.id) : false}
        onSave={toggleFavorite}
        onQuote={(id) => addInquiry({ type: "supplier", id }, supplierById(id)?.company ?? "Supplier")}
        onClose={() => setActiveSupplier(null)}
      />

      <Drawer
        open={drawer.open}
        tab={drawer.tab}
        items={inquiries}
        favorites={favorites}
        submitted={submitted}
        onTab={(tab) => setDrawer({ open: true, tab })}
        onRemove={(item) => setInquiries((prev) => prev.filter((i) => !(i.type === item.type && i.id === item.id)))}
        onRemoveFavorite={(id) => setFavorites((prev) => prev.filter((f) => f !== id))}
        onSubmit={() => setSubmitted(true)}
        onClose={closeDrawer}
      />

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onSignIn={(name) => {
          setUserName(name);
          setAccountOpen(false);
          showToast(`Welcome, ${name}`);
        }}
      />

      <Toast toast={toast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarketplacePage />
    </ErrorBoundary>
  );
}
