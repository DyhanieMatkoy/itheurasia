"use client";
import { useIndustries } from "@/lib/industries";
import { DemoAccess } from "@/components/demo-access";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { IndustryIcon } from "@/components/ui/industry-icon";
import {
  STAGES,
  COUNTRIES,
  stageLabel,
} from "@/lib/data";
import { useSearchParams } from "next/navigation";
import { localizedText, formatMoney, pct } from "@/lib/utils";
import { Suspense, useMemo, useState } from "react";
import { useServerCatalog } from "@/lib/demo-monetization";
import {
  Search,
  SlidersHorizontal,
  ArrowRight,
  Users,
  Calendar,
  X,
} from "lucide-react";

export default function CatalogPage() { return <DemoAccess><Suspense fallback={null}><CatalogContent /></Suspense></DemoAccess>; }
function CatalogContent() {
  const t = useTranslations();
  const { industries, industryLabel } = useIndustries();
  const locale = useLocale();
  const serverCatalog = useServerCatalog();
  const entries = useMemo(() => serverCatalog.projects.map(project => ({project})), [serverCatalog.projects]);

  const [search, setSearch] = useState("");
  const industry = useSearchParams().get("industry") || "all";

  function setIndustry(value: string) {
    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("industry");
    else url.searchParams.set("industry", value);
    window.history.replaceState(null, "", url);
  }
  const [country, setCountry] = useState("all");
  const [stage, setStage] = useState("all");
  const [showFilters, setShowFilters] = useState(industry !== "all");

  const filtered = useMemo(() => {
    return entries.map(({ project }) => project).filter((p) => {
      if (p.status !== "active") return false;
      if (industry !== "all" && p.industry !== industry) return false;
      if (country !== "all" && p.country !== country) return false;
      if (stage !== "all" && p.stage !== stage) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !localizedText(p.shortDesc, locale).toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [entries, search, industry, country, stage, locale]);

  const hasFilters = industry !== "all" || country !== "all" || stage !== "all" || search;

  function reset() {
    setIndustry("all");
    setCountry("all");
    setStage("all");
    setSearch("");
  }

  if (serverCatalog.loading) return <p role="status">{t("demoMonetization.loadingData")}</p>;
  if (serverCatalog.error) return <p role="alert">{t("demoMonetization.monetizationLoadError")}</p>;
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
          {t("investor.catalog.title")}
        </h1>
        <p className="text-sm text-fg-muted mt-1">{t("investor.catalog.subtitle")}</p>
      </div>

      {/* Filter bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("common.search")}
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-white/[0.04] border border-white/[0.06] text-sm outline-none focus:border-mint/30 focus:bg-white/[0.06] transition-all"
            />
          </div>
          <Button
            variant="outline"
            size="md"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal size={14} />
            {t("common.filter")}
          </Button>
          {hasFilters && (
            <Button variant="ghost" size="md" onClick={reset}>
              <X size={14} /> {t("common.reset")}
            </Button>
          )}
          <div className="ml-auto text-xs text-fg-dim">
            {filtered.length} / {entries.filter(({ project }) => project.status === "active").length}
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-white/[0.06] grid sm:grid-cols-3 gap-3 animate-fade-in">
            <div>
              <label className="text-xs text-fg-dim mb-1.5 block">{t("common.industry")}</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full h-10 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 text-sm outline-none focus:border-mint/30"
              >
                <option value="all">{t("common.all")}</option>
                {industries.filter(item => !item.archived || entries.some(({project}) => project.industry === item.id)).map((i) => (
                  <option key={i.id} value={i.id}>{industryLabel(i.id)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-fg-dim mb-1.5 block">{t("common.country")}</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-10 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 text-sm outline-none focus:border-mint/30"
              >
                <option value="all">{t("common.all")}</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-fg-dim mb-1.5 block">{t("common.stage")}</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full h-10 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 text-sm outline-none focus:border-mint/30"
              >
                <option value="all">{t("common.all")}</option>
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>{stageLabel(s.id, locale)}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </Card>

      {/* Project grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <Link key={p.id} href={`/app/investor/projects/${p.id}`}>
            <Card hover className="overflow-hidden h-full flex flex-col">
              <div className="h-36 relative bg-white/[0.04]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.cover ? <img src={p.cover} alt="" className="w-full h-full object-cover opacity-50" /> :
                  <IndustryIcon industry={p.industry} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-fg-muted" size={38} />}
                <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent" />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <Badge tone={p.industry as any}>
                    <IndustryIcon industry={p.industry} size={11} />
                    {industryLabel(p.industry)}
                  </Badge>
                </div>
                <div className="absolute top-3 right-3">
                  <Badge tone="default">{stageLabel(p.stage, locale)}</Badge>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="font-semibold">{p.name}</div>
                <div className="text-xs text-fg-muted mt-1 line-clamp-2 flex-1">
                  {localizedText(p.shortDesc, locale)}
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-fg-muted flex items-center gap-1">
                    <Users size={11} /> {p.investorsCount}
                  </span>
                  <span className="text-fg-muted flex items-center gap-1">
                    <Calendar size={11} /> {p.country}
                  </span>
                </div>

                <div className="mt-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-fg-muted">
                      {formatMoney(p.raisedAmount, { compact: true })} / {formatMoney(p.targetAmount, { compact: true })}
                    </span>
                    <span className="text-mint font-mono">
                      {pct(p.raisedAmount, p.targetAmount)}%
                    </span>
                  </div>
                  <Progress value={pct(p.raisedAmount, p.targetAmount)} className="h-1.5" />
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-fg-dim">
                      {t("common.minTicket")}:{" "}
                      <span className="text-fg font-mono">{formatMoney(p.minTicket, { compact: true })}</span>
                    </span>
                    <span className="text-xs text-mint flex items-center gap-0.5">
                      {t("investor.catalog.openDetail")} <ArrowRight size={11} />
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card className="p-12 text-center">
          <div className="text-fg-muted">{t("common.noData")}</div>
          {hasFilters && (
            <Button variant="ghost" size="sm" className="mt-3" onClick={reset}>
              {t("common.reset")}
            </Button>
          )}
        </Card>
      )}
    </div>
  );
}
