"use client";

import DesignPreview from "./design-preview/page";
import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { PublicLayout } from "@/components/public-layout";
import { PhotoCarousel } from "@/components/photo-carousel";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { PROJECTS } from "@/lib/data";
import { useIndustries } from "@/lib/industries";
import { localizedText, formatMoney } from "@/lib/utils";

export default function LandingPage() {
  const locale = useLocale();
  const t = useTranslations();
  const { activeIndustries, industryLabel } = useIndustries();
  const featuredProjects = PROJECTS.filter((p) => p.status === "active").slice(0, 3);

  return (
    <>
    <div className="eurasia-home"><DesignPreview /></div>
    <div className="standard-home"><PublicLayout>
      <section className="relative isolate overflow-hidden bg-[#09172a] text-white">
        <PhotoCarousel />
        <div className="max-w-7xl mx-auto px-6 py-10 sm:py-14 lg:py-16">
          <h1 className="max-w-[17em] text-balance [overflow-wrap:anywhere] font-[family-name:var(--font-display)] text-[clamp(1.75rem,4vw,3.5rem)] font-bold leading-[1.14]">
            {t("landing.heroTitle")}
          </h1>
          <div className="mt-7 flex flex-wrap gap-3 text-sm sm:text-base font-semibold">
            <Link href="/register?role=investor" className="inline-flex items-center gap-3 rounded-xl px-5 py-3 bg-[#7cf5c4] text-[#09172a] hover:bg-[#a8ffdb]">
              {t("landing.ctaInvestor")} <ArrowRight className="rtl:rotate-180" size={17} />
            </Link>
            <Link href="/register?role=founder" className="rounded-xl border border-[#ffffff80] bg-black/25 px-5 py-3 hover:bg-black/50">
              {t("landing.ctaFounder")}
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6">
        <nav id="industries" aria-label={t("common.industry")} className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 border-b border-border py-5 sm:py-6">
          {activeIndustries.map(({ id }) => (
            <Link
              key={id}
              href={{ pathname: "/app/investor/catalog", query: { industry: id } }}
              className="w-fit max-w-full py-2 text-sm sm:text-base font-medium [overflow-wrap:anywhere] hover:text-mint hover:underline underline-offset-4 focus-visible:text-mint"
            >
              {industryLabel(id)}
            </Link>
          ))}
        </nav>
      </div>

      <section className="max-w-7xl mx-auto px-6 pt-7 pb-14">
        <div className="flex flex-wrap gap-3 items-center justify-between mb-5">
          <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold">
            {t("nav.projects")}
          </h2>
          <Link href="/app/investor/catalog" className="inline-flex items-center gap-2 text-sm text-mint hover:underline">
            {t("landing.allProjects")} <ArrowRight className="rtl:rotate-180" size={16} />
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {featuredProjects.map((p) => (
            <Link key={p.id} href={`/app/investor/projects/${p.id}`}>
              <Card hover className="overflow-hidden h-full">
                <div className="h-32 bg-white/[0.04] relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.cover} alt={p.name} className="w-full h-full object-cover opacity-60" />
                  <div className="absolute inset-0 bg-linear-to-t from-bg to-transparent" />
                  <div className="absolute top-3 start-3">
                    <Badge tone={p.industry as any}>
                      <IndustryIcon industry={p.industry} size={11} />
                      {industryLabel(p.industry)}
                    </Badge>
                  </div>
                </div>
                <div className="p-4">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-fg-muted mt-1 line-clamp-2">
                    {localizedText(p.shortDesc, locale)}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-fg-muted">
                      {t("common.raised")}:{" "}
                      <span className="text-fg font-mono">
                        {formatMoney(p.raisedAmount, { compact: true })}
                      </span>
                    </span>
                    <span className="text-fg-muted">
                      {p.investorsCount} {t("common.investors").toLowerCase()}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout></div>
    </>
  );
}
