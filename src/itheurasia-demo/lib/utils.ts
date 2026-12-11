import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(
  n: number,
  opts: { compact?: boolean; currency?: string } = {}
) {
  const { compact = false, currency = "$" } = opts;
  if (compact) {
    if (n >= 1_000_000_000) return `${currency}${(n / 1_000_000_000).toFixed(1)}B`;
    if (n >= 1_000_000) return `${currency}${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${currency}${(n / 1_000).toFixed(1)}K`;
  }
  return `${currency}${n.toLocaleString("en-US")}`;
}

export function pct(part: number, whole: number) {
  if (!whole) return 0;
  return Math.min(100, Math.round((part / whole) * 100));
}

export function formatDate(iso: string, locale: string = "ru") {
  const d = new Date(iso);
  const locMap: Record<string, string> = {
    ru: "ru-RU",
    en: "en-US",
    kk: "kk-KZ",
    zh: "zh-CN",
  };
  return d.toLocaleDateString(locMap[locale] || "ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Resolve localized content and fall back to English for an unknown locale. */
export function localizedText(value: Record<Locale, string>, locale: string) {
  switch (locale) {
    case "ru": case "en": case "kk": case "zh": return value[locale] ?? value.en;
    default: return value.en;
  }
}
