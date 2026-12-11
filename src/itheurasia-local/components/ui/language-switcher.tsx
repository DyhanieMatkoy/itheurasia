"use client";

import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Globe2 } from "lucide-react";
import { routing, usePathname, useRouter } from "@/i18n/routing";

const names = { ru: "Русский", en: "English", kk: "Қазақша", zh: "中文" };

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("pilot");
  const router = useRouter();
  const pathname = usePathname();
  return (
    <label className="relative flex h-9 items-center rounded-sm border border-field text-pine hover:bg-leaf">
      <Globe2 size={14} className="pointer-events-none absolute left-2.5" aria-hidden />
      <select
        className="h-full appearance-none rounded-sm bg-transparent pr-7 pl-8 text-xs font-semibold"
        aria-label={t("language")}
        value={locale}
        onChange={(event) => router.replace(pathname, { locale: event.currentTarget.value })}
      >
        {routing.locales.map((code) => <option key={code} value={code} lang={code}>{names[code]}</option>)}
      </select>
      <ChevronDown size={12} className="pointer-events-none absolute right-2" aria-hidden />
    </label>
  );
}
