"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Palette } from "lucide-react";
import { usePathname } from "next/navigation";

const themes = ["original", "aqua-light", "aqua-dark", "spruce", "eurasia"] as const;
type Theme = (typeof themes)[number];
const key = "itheurasia-demo-theme";
const labels: Record<string, string[]> = {
  ru: ["Цветовая тема", "Исходная", "Бирюза · светлая", "Бирюза · тёмная", "Ель"],
  en: ["Colour theme", "Original", "Aqua · light", "Aqua · dark", "Spruce"],
  kk: ["Түс тақырыбы", "Бастапқы", "Көгілдір · ашық", "Көгілдір · күңгірт", "Шырша"],
  zh: ["配色主题", "原始", "青绿 · 浅色", "青绿 · 深色", "云杉"],
  uz: ["Rang mavzusi", "Asl", "Havorang · och", "Havorang · to‘q", "Archa"],
  tg: ["Мавзӯи ранг", "Аслӣ", "Фирӯзӣ · равшан", "Фирӯзӣ · торик", "Арча"],
  hy: ["Գունային թեմա", "Սկզբնական", "Փիրուզագույն · բաց", "Փիրուզագույն · մուգ", "Եղևնի"],
  hi: ["रंग थीम", "मूल", "फ़िरोज़ी · हल्का", "फ़िरोज़ी · गहरा", "स्प्रूस"],
  tk: ["Reňk temasy", "Asyl", "Mawy · açyk", "Mawy · goýy", "Arça"],
  ar: ["سمة الألوان", "الأصلية", "فيروزي فاتح", "فيروزي داكن", "التنوب"],
  be: ["Колеравая тэма", "Зыходная", "Бірузовая · светлая", "Бірузовая · цёмная", "Елка"],
};

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>("original");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const locale = pathname?.split("/").find((part) => part in labels) ?? "ru";
  const text = labels[locale];

  useEffect(() => {
    const stored = document.documentElement.dataset.theme;
    if (themes.includes(stored as Theme)) setTheme(stored as Theme);
  }, []);

  useEffect(() => {
    const sync = () => { const stored = document.documentElement.dataset.theme; if (themes.includes(stored as Theme)) setTheme(stored as Theme); };
    window.addEventListener("itheurasia-theme-change", sync);
    return () => window.removeEventListener("itheurasia-theme-change", sync);
  }, []);

  useEffect(() => {
    function closeOutside(event: MouseEvent) { if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false); }
    function closeOnEscape(event: KeyboardEvent) { if (event.key === "Escape") setOpen(false); }
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("mousedown", closeOutside); document.removeEventListener("keydown", closeOnEscape); };
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const fitMenu = () => {
      const menu = menuRef.current;
      if (!menu) return;
      menu.style.transform = "";
      const bounds = menu.getBoundingClientRect();
      const shift = Math.max(8 - bounds.left, Math.min(0, window.innerWidth - 8 - bounds.right));
      menu.style.transform = `translateX(${shift}px)`;
    };
    fitMenu();
    window.addEventListener("resize", fitMenu);
    return () => window.removeEventListener("resize", fitMenu);
  }, [open]);

  function selectTheme(value: string) {
    if (!themes.includes(value as Theme)) return;
    const next = value as Theme;
    setTheme(next);
    setOpen(false);
    document.documentElement.dataset.theme = next;
    window.dispatchEvent(new Event("itheurasia-theme-change"));
    try { localStorage.setItem(key, next); } catch { /* The theme still works for this page. */ }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={text[0]}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-xs text-fg-muted transition-all hover:bg-white/[0.08] hover:text-fg"
      >
        <Palette size={14} aria-hidden="true" />
        <span className="font-medium">{text[themes.indexOf(theme) + 1] ?? "Eurasia"}</span>
      </button>
      {open && (
        <div ref={menuRef} className="absolute end-0 z-50 mt-2 max-h-[75dvh] w-44 max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl glass-strong p-1.5">
          {themes.map((value, index) => (
            <button
              type="button"
              key={value}
              onClick={() => selectTheme(value)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${value === theme ? "bg-white/[0.08] text-fg" : "text-fg-muted hover:bg-white/[0.04] hover:text-fg"}`}
            >
              <span>{text[index + 1] ?? "Eurasia"}</span>
              {value === theme && <Check size={14} className="text-mint" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
