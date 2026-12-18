"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { INDUSTRIES } from "./data";
import type { IndustryLocale } from "./industry-locales";

export type CatalogIndustry = {
  id: string;
  names: Record<IndustryLocale, string>;
  color: string;
  icon: string;
  archived: boolean;
  revision: number;
};

const endpoint = `${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/industries`;
const preview = INDUSTRIES.map(industry => ({...industry, names: {} as CatalogIndustry["names"], archived:false, revision:0}));
const Context = createContext({
  industries: preview, loading: true, error: false, refresh: () => {},
});

export function IndustryProvider({children}: {children: ReactNode}) {
  const [industries, setIndustries] = useState<CatalogIndustry[]>(preview);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(value => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, {cache:"no-store", signal:controller.signal}).then(async response => {
      if (!response.ok) throw Error("load");
      const data = await response.json() as {industries: CatalogIndustry[]};
      if (!controller.signal.aborted) {
        setIndustries(data.industries);
        setError(false);
      }
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [version]);

  useEffect(() => {
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  return <Context.Provider value={{industries, error, loading, refresh}}>{children}</Context.Provider>;
}

export function useIndustries() {
  const state = useContext(Context);
  const locale = useLocale();
  const t = useTranslations("industries");
  const find = (id: string) => state.industries.find(industry => industry.id === id);
  return {
    ...state,
    activeIndustries: state.industries.filter(industry => !industry.archived),
    industryLabel: (id: string) => {
      const item = find(id);
      return item?.names[locale as IndustryLocale] || (t.has(id) ? t(id) : item?.names.en || item?.names.ru || id);
    },
    industryColor: (id: string) => find(id)?.color ?? "#888888",
    industryIcon: (id: string) => find(id)?.icon ?? "FolderKanban",
  };
}

export async function changeIndustry(payload: object) {
  const response = await fetch(endpoint, {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload), cache:"no-store",
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "unavailable");
}
