import { Globe } from "lucide-react";
import { categories, regions } from "../data/catalog";

const COLUMNS = [
  {
    title: "Marketplace",
    links: ["Products", "Suppliers", "Industries", "Trade Shows"],
    hrefs: ["#products", "#suppliers", "#industries", "#trade-shows"],
  },
  { title: "Regions", links: regions.map((r) => r.label), hrefs: regions.map(() => "#suppliers") },
  { title: "Services", links: ["Request quotes", "Secure payments", "Logistics", "Supplier verification"], hrefs: ["#products", "#products", "#products", "#suppliers"] },
  { title: "Company", links: ["About Eurasia", "Careers", "Help center", "Contact"], hrefs: ["#eurasia", "#eurasia", "#eurasia", "#eurasia"] },
];

export function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Globe className="h-6 w-6" strokeWidth={1.7} />
            <span className="text-[17px] font-bold tracking-tight">Global B2B Marketplace</span>
          </div>
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-white/65">
            Connecting manufacturers, exporters and buyers across Europe and Asia with verified suppliers and secure trade services.
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <a key={c.id} href="#industries" className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-white/75 transition-colors hover:border-white/40 hover:text-white">
                {c.label}
              </a>
            ))}
          </div>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="text-[13px] font-semibold uppercase tracking-wide text-white/60">{col.title}</h4>
            <ul className="mt-3 space-y-2">
              {col.links.map((l, i) => (
                <li key={l}>
                  <a href={col.hrefs[i]} className="text-[13px] text-white/85 transition-colors hover:text-white">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[12px] text-white/55 sm:px-6">
          <span>© 2026 Eurasia Marketplace. All rights reserved.</span>
          <span className="flex gap-4">
            <a href="#eurasia" className="hover:text-white">Privacy</a>
            <a href="#eurasia" className="hover:text-white">Terms</a>
            <a href="#eurasia" className="hover:text-white">Cookies</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
