import { useState } from "react";
import { Globe, Heart, Menu, MessageSquare, ShoppingCart, User, X } from "lucide-react";
import { NAV_LINKS, type DrawerTab } from "../data/catalog";
import { cn } from "../utils/cn";

interface HeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  favoritesCount: number;
  inquiryCount: number;
  userName: string | null;
  onUser: () => void;
  onOpenDrawer: (tab: DrawerTab) => void;
}

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="tabular absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-navy">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function Header({ query, onQueryChange, onSearch, favoritesCount, inquiryCount, userName, onUser, onOpenDrawer }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-navy text-white">
      <div className="mx-auto flex h-[52px] w-full max-w-[1280px] items-center gap-5 px-4 sm:px-6">
        <a href="#eurasia" className="flex shrink-0 items-center gap-2.5">
          <Globe className="h-6 w-6 text-white" strokeWidth={1.7} />
          <span className="text-[17px] font-bold tracking-tight">Global B2B Marketplace</span>
        </a>

        <nav className="ml-3 hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-1.5 text-[14px] font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              onSearch();
            }}
            className="hidden h-9 w-[300px] items-center md:flex xl:w-[340px]"
          >
            <input
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search products, suppliers, or categories"
              aria-label="Search products, suppliers, or categories"
              className="h-full min-w-0 flex-1 rounded-l-md border-0 bg-white px-3 text-[14px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand"
            />
            <button
              type="submit"
              className="h-full shrink-0 rounded-r-md bg-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.98]"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-0.5">
            <button
              onClick={onUser}
              className="relative flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-white/10"
              aria-label={userName ? `Account: ${userName}` : "Sign in"}
              title={userName ? `Signed in as ${userName}` : "Sign in"}
            >
              {userName ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[12px] font-bold uppercase">
                  {userName.slice(0, 1)}
                </span>
              ) : (
                <User className="h-5 w-5" strokeWidth={1.8} />
              )}
            </button>
            <button
              onClick={() => onOpenDrawer("saved")}
              className="relative flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-white/10"
              aria-label="Saved suppliers"
              title="Saved suppliers"
            >
              <Heart className="h-5 w-5" strokeWidth={1.8} />
              <Badge count={favoritesCount} />
            </button>
            <button
              onClick={() => onOpenDrawer("messages")}
              className="relative hidden h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-white/10 sm:flex"
              aria-label="Messages"
              title="Messages"
            >
              <MessageSquare className="h-5 w-5" strokeWidth={1.8} />
            </button>
            <button
              onClick={() => onOpenDrawer("inquiry")}
              className="relative flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-white/10"
              aria-label="Inquiry list"
              title="Inquiry list"
            >
              <ShoppingCart className="h-5 w-5" strokeWidth={1.8} />
              <Badge count={inquiryCount} />
            </button>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="relative flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-white/10 lg:hidden"
              aria-label="Menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className={cn("border-t border-white/10 bg-navy lg:hidden", menuOpen ? "block" : "hidden")}>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            onSearch();
            setMenuOpen(false);
          }}
          className="flex h-10 px-4 pt-3 md:hidden"
        >
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search products, suppliers…"
            className="h-full min-w-0 flex-1 rounded-l-md border-0 bg-white px-3 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand"
          />
          <button type="submit" className="h-full shrink-0 rounded-r-md bg-brand px-4 text-[14px] font-semibold text-white">
            Search
          </button>
        </form>
        <nav className="flex flex-col px-2 py-2">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className="rounded-md px-3 py-2.5 text-[14px] font-medium text-white/90 hover:bg-white/10"
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
