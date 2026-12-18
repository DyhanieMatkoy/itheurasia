"use client";
import * as React from "react";
import { useLocale } from "next-intl";
import { routing, useRouter, usePathname } from "@/i18n/routing";
import { Globe2, Check } from "lucide-react";
import { cn } from "@/lib/utils";

type UiLocale = (typeof routing.locales)[number];
const LOCALES: { code: UiLocale; label: string; short: string }[] = [
  { code: "ru", label: "Русский", short: "RU" },
  { code: "en", label: "English", short: "EN" },
  { code: "kk", label: "Қазақша", short: "KK" },
  { code: "zh", label: "中文", short: "ZH" },
  { code: "uz", label: "O‘zbekcha", short: "UZ" },
  { code: "tg", label: "Тоҷикӣ", short: "TG" },
  { code: "hy", label: "Հայերեն", short: "HY" },
  { code: "be", label: "Беларуская", short: "BE" },
  { code: "hi", label: "हिन्दी", short: "HI" },
  { code: "tk", label: "Türkmençe", short: "TK" },
  { code: "ar", label: "العربية", short: "AR" },
];

export function LanguageSwitcher({ compact = false, inProfile = false }: { compact?: boolean; inProfile?: boolean }) {
  const locale = useLocale() as UiLocale;
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const languageLabel = ({ ru: "Язык", en: "Language", kk: "Тіл", zh: "语言", uz: "Til", tg: "Забон", hy: "Լեզու", be: "Мова", hi: "भाषा", tk: "Dil", ar: "اللغة" } as const)[locale] ?? "Language";
  const current = LOCALES.find((l) => l.code === locale) ?? LOCALES[0];

  function change(code: typeof locale) {
    setOpen(false);
    router.replace(pathname + window.location.search + window.location.hash, { locale: code });
  }

  if (inProfile) return (
    <label className="profile-setting">
      <span>{languageLabel}</span>
      <select aria-label={languageLabel} value={locale} onChange={(event) => change(event.target.value as typeof locale)}>
        {LOCALES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>
    </label>
  );

  return (
    <div ref={ref} className="relative">
      <button
        aria-label={languageLabel}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] transition-all text-fg-muted hover:text-fg",
          compact ? "h-9 px-2.5 text-xs" : "h-9 px-3 text-sm"
        )}
      >
        <Globe2 size={compact ? 14 : 16} />
        <span className="font-medium">{current.short}</span>
      </button>
      {open && (
        <div className="absolute end-0 max-h-[75dvh] overflow-y-auto mt-2 w-44 rounded-xl glass-strong p-1.5 z-50 animate-fade-in">
          {LOCALES.map((l) => (
            <button
              key={l.code}
              onClick={() => change(l.code)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                l.code === locale
                  ? "bg-white/[0.08] text-fg"
                  : "text-fg-muted hover:bg-white/[0.04] hover:text-fg"
              )}
            >
              <span>{l.label}</span>
              {l.code === locale && <Check size={14} className="text-mint" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
