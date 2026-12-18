"use client";

import { useTranslations } from "next-intl";
import { Building, Handshake, ShieldCheck, TrendingUp } from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { Link } from "@/i18n/routing";

export default function HowItWorksPage() {
  const t = useTranslations();
  const steps = [
    { icon: ShieldCheck, title: t("landing.step1Title"), desc: t("landing.step1Desc") },
    { icon: Handshake, title: t("landing.step2Title"), desc: t("landing.step2Desc") },
    { icon: Building, title: t("landing.step3Title"), desc: t("landing.step3Desc") },
    { icon: TrendingUp, title: t("landing.step4Title"), desc: t("landing.step4Desc") },
  ];

  return (
    <PublicLayout>
      <section className="max-w-3xl mx-auto px-6 py-10 md:py-16 [overflow-wrap:anywhere]">
        <Link href="/" className="text-sm text-mint hover:underline">{t("nav.home")}</Link>
        <h1 className="mt-4 mb-8 text-3xl md:text-5xl font-bold">{t("landing.howTitle")}</h1>
        <ol className="divide-y divide-border border-y border-border">
          {steps.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="flex items-start gap-5 py-6">
              <Icon size={24} className="mt-1 shrink-0 text-mint" aria-hidden />
              <div>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="mt-1 text-fg-muted">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </PublicLayout>
  );
}
