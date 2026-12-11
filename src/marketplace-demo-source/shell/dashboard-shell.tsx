"use client";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { useAuth } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  MessageSquare,
  User,
  ShieldCheck,
  Users,
  Receipt,
  Database,
  Plus,
  LogOut,
  ChevronDown,
  Search,
  Bell,
  Menu,
  X,
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
};

export function DashboardShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const t = useTranslations();
  const { user, ready, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (ready && user && user.role !== role) {
      router.replace(`/app/${user.role}`);
    }
  }, [user, role, router, ready]);

  const navItems: Record<Role, NavItem[]> = {
    investor: [
      { href: "/app/investor", label: t("investor.nav.portfolio"), icon: LayoutDashboard },
      { href: "/app/investor/catalog", label: t("investor.nav.catalog"), icon: FolderKanban },
      { href: "/app/investor/deals", label: t("investor.nav.deals"), icon: Receipt },
      { href: "/app/investor/chat", label: t("investor.nav.chat"), icon: MessageSquare },
      { href: "/app/investor/profile", label: t("investor.nav.profile"), icon: User },
    ],
    founder: [
      { href: "/app/founder", label: t("founder.nav.projects"), icon: LayoutDashboard },
      { href: "/app/founder/projects/new", label: t("founder.nav.newProject"), icon: Plus },
    ],
    admin: [
      { href: "/app/admin", label: t("admin.nav.analytics"), icon: LayoutDashboard },
      { href: "/app/admin/moderation", label: t("admin.nav.moderation"), icon: ShieldCheck },
      { href: "/app/admin/users", label: t("admin.nav.users"), icon: Users },
      { href: "/app/admin/transactions", label: t("admin.nav.transactions"), icon: Receipt },
      { href: "/app/admin/content", label: t("admin.nav.content"), icon: Database },
    ],
  };

  const items = navItems[role];

  const roleAccent: Record<Role, string> = {
    investor: "text-mint",
    founder: "text-indigo",
    admin: "text-amber",
  };

  function isActive(href: string) {
    if (href === `/app/${role}`) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  }

  return (
    <div className="min-h-screen flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:sticky top-0 z-50 lg:z-auto h-screen w-64 shrink-0 border-r border-white/[0.06] bg-bg/80 backdrop-blur-xl flex flex-col transition-transform duration-300",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.06]">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-mint to-indigo flex items-center justify-center text-[#0a0f1f] font-bold">
              Э
            </div>
            <div className="text-sm font-semibold leading-tight">
              {t("brand.name")}
              <div className={cn("text-[10px] font-normal", roleAccent[role])}>
                {t(`roles.${role}`)}
              </div>
            </div>
          </Link>
          <button
            className="lg:hidden text-fg-muted"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all",
                  active
                    ? "bg-white/[0.08] text-fg border border-white/[0.1]"
                    : "text-fg-muted hover:text-fg hover:bg-white/[0.04] border border-transparent"
                )}
              >
                <item.icon
                  size={16}
                  className={active ? roleAccent[role] : ""}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.06]">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-fg-muted hover:text-fg hover:bg-white/[0.04] transition-all"
          >
            <LogOut size={16} />
            {t("nav.logout")}
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top header */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-bg/70 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden text-fg-muted"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="relative hidden md:block w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={14} />
              <input
                placeholder={t("common.search")}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-white/[0.04] border border-white/[0.06] text-sm outline-none focus:border-white/15 focus:bg-white/[0.06] transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <button className="relative h-9 w-9 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-fg-muted hover:text-fg hover:bg-white/[0.08] transition-all">
              <Bell size={15} />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-mint" />
            </button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 px-2 h-9 rounded-lg hover:bg-white/[0.04] transition-all"
              >
                <Avatar
                  src={user?.avatar}
                  alt={user?.name ?? "User"}
                  size={26}
                />
                <div className="hidden md:block text-xs leading-tight text-left">
                  <div className="font-medium text-fg">{user?.name}</div>
                  <div className={cn("text-[10px]", roleAccent[role])}>
                    {t(`roles.${role}`)}
                  </div>
                </div>
                <ChevronDown size={12} className="text-fg-dim" />
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-xl glass-strong p-1.5 z-50 animate-fade-in"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <div className="px-3 py-2.5 border-b border-white/[0.06] mb-1">
                    <div className="text-sm font-medium">{user?.name}</div>
                    <div className="text-xs text-fg-dim truncate">{user?.email}</div>
                  </div>
                  <Link
                    href={role === "investor" ? "/app/investor/profile" : "#"}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-fg-muted hover:text-fg hover:bg-white/[0.04] transition-colors"
                    onClick={() => setMenuOpen(false)}
                  >
                    <User size={14} /> {t("nav.profile")}
                  </Link>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-fg-muted hover:text-rose hover:bg-rose/5 transition-colors"
                  >
                    <LogOut size={14} /> {t("nav.logout")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
