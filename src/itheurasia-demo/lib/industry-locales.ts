export const INDUSTRY_LOCALES = ["ru", "en", "kk", "zh", "uz", "tg", "hy", "be"] as const;
export type IndustryLocale = (typeof INDUSTRY_LOCALES)[number];
