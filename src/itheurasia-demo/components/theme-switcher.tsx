"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const themes = ["original", "aqua-light", "aqua-dark", "spruce"] as const;
type Theme = (typeof themes)[number];
const key = "itheurasia-demo-theme";
const labels: Record<string, [string, string, string, string, string]> = {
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
  const pathname = usePathname();
  const locale = pathname?.split("/").find((part) => part in labels) ?? "ru";
  const text = labels[locale];

  useEffect(() => {
    const stored = document.documentElement.dataset.theme;
    if (themes.includes(stored as Theme)) setTheme(stored as Theme);
  }, []);

  function selectTheme(value: string) {
    if (!themes.includes(value as Theme)) return;
    const next = value as Theme;
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(key, next); } catch { /* The theme still works for this page. */ }
  }

  return (
    <label className="profile-setting">
      <span>{text[0]}</span>
      <select aria-label={text[0]} value={theme} onChange={(event) => selectTheme(event.target.value)}>
        {themes.map((value, index) => <option value={value} key={value}>{text[index + 1]}</option>)}
      </select>
    </label>
  );
}
