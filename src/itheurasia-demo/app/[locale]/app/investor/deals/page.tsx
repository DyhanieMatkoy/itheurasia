"use client";
import { useIndustries } from "@/lib/industries";
import { useTranslations, useLocale } from "next-intl";
import { useDemoDeals } from "@/lib/demo-deals";
import { useDemoProjects } from "@/lib/demo-projects";
import { Link } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { INVESTOR_DEALS, PROJECTS } from "@/lib/data";
import { formatMoney, formatDate } from "@/lib/utils";
import { Download, ArrowUpRight, FileText } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { DealStatus } from "@/lib/types";

export default function DealsPage() {
  const t = useTranslations();
  const { industryColor } = useIndustries();
  const locale = useLocale();
  const { user } = useAuth();
  const myDeals = useDemoDeals(user?.id);
  const projects = useDemoProjects(true).map(e => e.project);

  const statusTone: Record<DealStatus, "amber" | "indigo" | "mint" | "rose"> = {
    pending: "amber",
    escrow: "indigo",
    completed: "mint",
    rejected: "rose",
  };

  const total = myDeals.reduce((s, d) => s + d.amount, 0);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
            {t("investor.deals.title")}
          </h1>
          <p className="text-sm text-fg-muted mt-1">
            {myDeals.length} {t("investor.deals.title").toLowerCase()} · {formatMoney(total)}
          </p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-fg-dim uppercase tracking-wide border-b border-white/[0.06]">
                <th className="text-left font-medium px-4 py-3">{t("common.name")}</th>
                <th className="text-left font-medium px-4 py-3">{t("common.date")}</th>
                <th className="text-right font-medium px-4 py-3">{t("common.amount")}</th>
                <th className="text-left font-medium px-4 py-3">{t("common.status")}</th>
                <th className="text-right font-medium px-4 py-3">{t("common.documents")}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {myDeals.map((d) => {
                const p = projects.find((p) => p.id === d.projectId) ?? d.projectSnapshot;
                return (
                  <tr key={d.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            background: `${industryColor(p?.industry ?? "it")}22`,
                            color: industryColor(p?.industry ?? "it"),
                          }}
                        >
                          {p && <IndustryIcon industry={p.industry} size={14} />}
                        </div>
                        <div>
                          <div className="font-medium">{p?.name ?? d.projectName}</div>
                          <div className="text-xs text-fg-dim">{p?.country ?? "—"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-fg-muted">{formatDate(d.date, locale)}</td>
                    <td className="px-4 py-3 text-right font-mono">{formatMoney(d.amount)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone[d.status]}>
                        {t(`investor.deals.status${d.status.charAt(0).toUpperCase()}${d.status.slice(1)}`)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-fg-dim hover:text-mint inline-flex items-center gap-1 text-xs">
                        <FileText size={12} /> Term sheet
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center gap-2 justify-end">
                        <button className="text-fg-dim hover:text-fg">
                          <Download size={13} />
                        </button>
                        <Link href={`/app/investor/projects/${d.projectId}`}>
                          <ArrowUpRight size={14} className="text-fg-dim hover:text-fg" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
