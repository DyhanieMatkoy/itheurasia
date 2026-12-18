import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { IndustryProvider } from "@/lib/industries";
import { setRequestLocale } from "next-intl/server";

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

  return (
    <NextIntlClientProvider locale={locale}>
      <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="flex flex-1 flex-col">
        <IndustryProvider>{children}</IndustryProvider>
      </div>
    </NextIntlClientProvider>
  );
}
