"use client";

import { ThemeSwitcher } from "@/components/theme-switcher";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { ArrowRight, Globe2, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { PROJECTS } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { useIndustries } from "@/lib/industries";
import { localizedText } from "@/lib/utils";

export default function DesignPreview() {
  const t = useTranslations();
  const locale = useLocale();
  const { user } = useAuth();
  const { activeIndustries, industryLabel } = useIndustries();
  const projects = PROJECTS.filter((p) => p.status === "active").slice(0, 6);
  return (
    <main className="min-h-screen bg-[#f4f6f8] text-[#202b3b]">

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="text-2xl font-bold tracking-tight text-[#233e5d]">ITHEurasia<span className="text-[#e77a37]">.</span></Link>
          <nav className="flex flex-wrap items-center gap-5 text-sm font-medium">
            <ThemeSwitcher /><LanguageSwitcher compact />
            <Link href="/how-it-works" className="hover:text-[#d6682a]">{t("landing.howTitle")}</Link>
            <Link href="/app/investor/catalog" className="hover:text-[#d6682a]">{t("nav.projects")}</Link>
            <Link href={user ? `/app/${user.role}` : "/login"} className="rounded-md bg-[#ad4b16] px-4 py-2 text-white">{t(user ? "nav.dashboard" : "nav.login")}</Link>
          </nav>
        </div>
      </header>
      <section className="relative overflow-hidden bg-gradient-to-r from-[#171c26] via-[#343d4a] to-[#aab2bd] text-white">
        <Globe2 aria-hidden className="absolute -right-8 -top-20 h-[480px] w-[480px] text-white/[0.12] sm:right-[8%]" strokeWidth={0.45} />
        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:py-20">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[.2em] text-orange-300">ITHEurasia</p>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">{t("landing.heroTitle")}</h1>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/app/investor/catalog" className="inline-flex items-center gap-2 rounded-md bg-[#ad4b16] px-5 py-3 text-sm font-semibold text-white hover:bg-[#cc6225]">{t("landing.allProjects")} <ArrowRight size={17} /></Link>
            <Link href="/register?role=founder" className="eurasia-hero-secondary rounded-md border border-white/50 px-5 py-3 text-sm font-semibold hover:bg-white/10">{t("landing.ctaFounder")}</Link>
          </div>
        </div>
      </section>
      <div className="border-b border-slate-200 bg-white"><nav aria-label={t("common.industry")} className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-4">{activeIndustries.map(({ id }) => <Link key={id} href={{ pathname: "/app/investor/catalog", query: { industry: id } }} className="whitespace-nowrap rounded-full border border-slate-200 px-4 py-2 text-sm font-medium hover:border-orange-400 hover:text-orange-700">{industryLabel(id)}</Link>)}</nav></div>
      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#ad4b16]">ITHEurasia</p><h2 className="text-2xl font-bold">{t("nav.projects")}</h2></div><Link href="/app/investor/catalog" className="flex items-center gap-2 text-sm font-semibold text-[#ad4b16]"><Search size={16}/>{t("landing.allProjects")} <ArrowRight size={16}/></Link></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{projects.map((p) => <Link href={`/app/investor/projects/${p.id}`} key={p.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"><div className="h-40 bg-slate-200"><img src={p.cover} alt="" className="h-full w-full object-cover" /></div><div className="p-5"><span className="text-xs font-semibold uppercase tracking-wide text-[#ad4b16]">{industryLabel(p.industry)}</span><h3 className="mt-2 text-lg font-bold">{p.name}</h3><p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">{localizedText(p.shortDesc, locale)}</p></div></Link>)}</div>
      </section>
      <footer className="eurasia-footer bg-[#202b3b] px-5 py-8 text-center text-sm text-white/70">ITHEurasia · <Link href="/app/investor/catalog" className="underline">{t("landing.allProjects")}</Link></footer>
    </main>
  );
}


