"use client";
import { useIndustries } from "@/lib/industries";
import { useTranslations, useLocale } from "next-intl";
import { useDemoDeals } from "@/lib/demo-deals";
import { useDemoProjects } from "@/lib/demo-projects";
import { Link } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { IndustryIcon } from "@/components/ui/industry-icon";
import {
  INVESTOR_DEALS,
  PROJECTS,
} from "@/lib/data";
import { formatMoney, pct } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import {
  TrendingUp,
  Wallet,
  Activity,
  Clock,
  ArrowUpRight,
  PieChart,
  History,
} from "lucide-react";
import {
  PieChart as RPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export default function InvestorPortfolio() {
  const t = useTranslations();
  const { industries, industryLabel, industryColor } = useIndustries();
  const locale = useLocale();
  const { user } = useAuth();

  const myDeals = useDemoDeals(user?.id);
  const projects = useDemoProjects(true).map(e => e.project);
  const totalInvested = myDeals.reduce((s, d) => s + d.amount, 0);
  const activeDeals = myDeals.filter((d) => d.status === "escrow" || d.status === "completed").length;
  const pendingKyc = 0;

  const byIndustry = industries.map((ind) => {
    const dealsInInd = myDeals.filter((d) => {
      const p = projects.find((p) => p.id === d.projectId) ?? d.projectSnapshot;
      return p?.industry === ind.id;
    });
    return {
      name: industryLabel(ind.id),
      value: dealsInInd.reduce((s, d) => s + d.amount, 0),
      color: ind.color,
    };
  }).filter((x) => x.value > 0);

  const stats = [
    {
      label: t("investor.portfolio.statInvested"),
      value: formatMoney(totalInvested, { compact: true }),
      delta: "+12.4%",
      icon: Wallet,
      tone: "mint" as const,
    },
    {
      label: t("investor.portfolio.statActive"),
      value: String(activeDeals),
      delta: "+2",
      icon: Activity,
      tone: "indigo" as const,
    },
    {
      label: t("investor.portfolio.statReturn"),
      value: "18.6%",
      delta: "+3.1%",
      icon: TrendingUp,
      tone: "amber" as const,
    },
    {
      label: t("investor.portfolio.statPending"),
      value: String(pendingKyc),
      delta: "0",
      icon: Clock,
      tone: "rose" as const,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
            {t("investor.portfolio.title")}
          </h1>
          <p className="text-sm text-fg-muted mt-1">
            {user?.name} · {user?.email}
          </p>
        </div>
        <Link href="/app/investor/catalog">
          <button className="h-9 px-3 rounded-lg text-sm bg-gradient-to-br from-mint to-indigo text-[#0a0f1f] font-medium hover:opacity-90 transition-opacity">
            {t("investor.catalog.title")} →
          </button>
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <Card key={s.label} hover className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center bg-${s.tone}/15`}
                style={{
                  background: `var(--color-${s.tone === "indigo" ? "indigo" : s.tone})22`,
                  color: `var(--color-${s.tone === "indigo" ? "indigo" : s.tone})`,
                }}
              >
                <s.icon size={16} />
              </div>
              <Badge tone={s.tone}>{s.delta}</Badge>
            </div>
            <div className="text-2xl font-bold font-mono">{s.value}</div>
            <div className="text-xs text-fg-dim mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-4">
        {/* By industry pie */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <PieChart className="text-fg-muted" size={16} />
              <h2 className="text-sm font-medium">{t("investor.portfolio.byIndustry")}</h2>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RPie>
                <Pie
                  data={byIndustry}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                >
                  {byIndustry.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.color}
                      stroke="rgba(0,0,0,0.3)"
                      strokeWidth={1}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "rgba(20,28,46,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                  formatter={(v) => typeof v === "number" ? formatMoney(v, { compact: true }) : ""}
                />
              </RPie>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {byIndustry.map((b) => (
              <div key={b.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ background: b.color }}
                  />
                  <span className="text-fg-muted">{b.name}</span>
                </div>
                <span className="text-fg font-mono">
                  {formatMoney(b.value, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent deals */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <History className="text-fg-muted" size={16} />
              <h2 className="text-sm font-medium">{t("investor.portfolio.recentDeals")}</h2>
            </div>
          </div>
          <div className="space-y-2.5">
            {myDeals.slice(0, 5).map((d) => {
              const p = projects.find((p) => p.id === d.projectId) ?? d.projectSnapshot;
              const toneMap = {
                pending: "amber",
                escrow: "indigo",
                completed: "mint",
                rejected: "rose",
              } as const;
              return (
                <Link
                  key={d.id}
                  href={`/app/investor/projects/${d.projectId}`}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/[0.04] transition-colors"
                >
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      background: `${industryColor(p?.industry ?? "it")}22`,
                      color: industryColor(p?.industry ?? "it"),
                    }}
                  >
                    {p && <IndustryIcon industry={p.industry} size={15} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{d.projectName}</div>
                    <div className="text-xs text-fg-dim">
                      {new Date(d.date).toLocaleDateString(locale === "zh" ? "zh-CN" : locale === "kk" ? "kk-KZ" : locale === "en" ? "en-US" : "ru-RU")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono">{formatMoney(d.amount, { compact: true })}</div>
                    <Badge tone={toneMap[d.status]} className="mt-0.5 text-[10px]">
                      {t(`investor.deals.status${d.status.charAt(0).toUpperCase()}${d.status.slice(1)}`)}
                    </Badge>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Holdings table */}
      <Card className="p-5">
        <h2 className="text-sm font-medium mb-4">{t("investor.portfolio.holdings")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-fg-dim uppercase tracking-wide">
                <th className="text-left font-medium px-3 py-2">{t("common.name")}</th>
                <th className="text-left font-medium px-3 py-2">{t("common.industry")}</th>
                <th className="text-right font-medium px-3 py-2">{t("common.amount")}</th>
                <th className="text-right font-medium px-3 py-2">{t("common.raised")}</th>
                <th className="text-left font-medium px-3 py-2">{t("common.status")}</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {myDeals.map((d) => {
                const p = projects.find((p) => p.id === d.projectId) ?? d.projectSnapshot;
                return (
                  <tr key={d.id} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-3">
                      <div className="font-medium">{p?.name ?? d.projectName}</div>
                      <div className="text-xs text-fg-dim">{p?.country ?? "—"}</div>
                    </td>
                    <td className="px-3 py-3">
                      {p ? <Badge tone={p.industry as any}>
                        <IndustryIcon industry={p.industry} size={10} />
                        {industryLabel(p.industry)}
                      </Badge> : "—"}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">{formatMoney(d.amount)}</td>
                    <td className="px-3 py-3 text-right">
                      {p ? <><div className="font-mono text-xs">{formatMoney(p.raisedAmount, { compact: true })} / {formatMoney(p.targetAmount, { compact: true })}</div>
                      <Progress value={pct(p.raisedAmount, p.targetAmount)} className="mt-1 h-1" /></> : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone="mint">{t(`investor.deals.status${d.status.charAt(0).toUpperCase()}${d.status.slice(1)}`)}</Badge>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Link href={`/app/investor/projects/${d.projectId}`}>
                        <ArrowUpRight size={14} className="text-fg-dim hover:text-fg" />
                      </Link>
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
