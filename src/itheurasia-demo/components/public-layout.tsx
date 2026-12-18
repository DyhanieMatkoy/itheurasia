"use client";

import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LanguageSwitcher } from "@/components/ui/language-switcher";

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-bg/70 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-16 flex flex-wrap items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-mint to-indigo flex items-center justify-center text-[#0a0f1f] font-bold text-lg">
              Э
            </div>
            <div className="hidden md:block">
              <div className="text-sm font-semibold text-fg leading-tight">
                {t("brand.name")}
              </div>
              <div className="text-[10px] text-fg-dim leading-tight">
                {t("brand.tagline")}
              </div>
            </div>
          </Link>

          <nav className="order-last flex w-full items-center justify-center gap-1 pb-1 lg:order-none lg:w-auto lg:pb-0">
            {[
              { href: "/app/investor/catalog", label: t("nav.projects") },
              { href: "/how-it-works", label: t("landing.howTitle") },
            ].map((i) => (
              <Link
                key={i.label}
                href={i.href}
                className="px-3 py-2 rounded-lg text-sm text-fg-muted hover:text-fg hover:bg-white/[0.04] transition-colors"
              >
                {i.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher compact />
            {user ? (
              <Link href={`/app/${user.role}`}>
                <Button variant="primary" size="sm">
                  {t("nav.dashboard")}
                  <ArrowRight className="rtl:rotate-180" size={14} />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    {t("nav.login")}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    {t("nav.register")}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-auto border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-mint to-indigo flex items-center justify-center text-[#0a0f1f] font-bold">
                  Э
                </div>
                <div className="text-sm font-semibold">{t("brand.name")}</div>
              </div>
              <p className="text-xs text-fg-dim">{t("brand.tagline")}</p>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-fg-dim mb-3">
                {t("landing.footerAbout")}
              </div>
              <div className="space-y-1.5 text-sm">
                <Link href="/" className="block text-fg-muted hover:text-fg">{t("nav.home")}</Link>
                <Link href="/app/investor/catalog" className="block text-fg-muted hover:text-fg">{t("nav.projects")}</Link>
                <Link href="/how-it-works" className="block text-fg-muted hover:text-fg">{t("landing.howTitle")}</Link>
                <Link href="/register" className="block text-fg-muted hover:text-fg">{t("nav.forInvestors")}</Link>
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-fg-dim mb-3">
                {t("landing.footerLegal")}
              </div>
              <div className="space-y-1.5 text-sm text-fg-muted">
                <div>{t("landing.terms")}</div>
                <div>{t("landing.privacy")}</div>
                <div>{t("landing.risks")}</div>
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-fg-dim mb-3">
                {t("landing.footerContact")}
              </div>
              <div className="space-y-1.5 text-sm text-fg-muted">
                <div>hello@eurasia.io</div>
                <div dir="ltr" className="rtl:text-right">+7 800 200-00-00</div>
                <div>Astana · Moscow · Shanghai</div>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/[0.06] text-xs text-fg-dim text-center">
            © 2026 {t("brand.full")}. {t("landing.footerRights")}.
          </div>
        </div>
      </footer>
    </div>
  );
}
