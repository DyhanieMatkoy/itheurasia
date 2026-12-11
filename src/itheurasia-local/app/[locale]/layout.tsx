import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { LanguageSwitcher } from "@/components/ui/language-switcher";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <NextIntlClientProvider locale={locale}>
      <header className="border-b border-rule bg-panel">
        <div className="page-width flex min-h-[72px] items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
            <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
            ITHEurasia
          </Link>
          <nav className="flex items-center gap-2.5 sm:gap-7">
            <Link href="/projects" className="text-sm font-semibold text-muted hover:text-pine">{t("nav.projects")}</Link>
            <LanguageSwitcher />
          </nav>
        </div>
      </header>
      {children}
      <footer className="mt-auto border-t border-rule">
        <div className="page-width flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted">
          <span>{t("brand.full")}</span>
          <a href="/itheurasia/operator" className="hover:underline">{t("pilot.operator")}</a>
        </div>
      </footer>
    </NextIntlClientProvider>
  );
}
