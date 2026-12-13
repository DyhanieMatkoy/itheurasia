"use client";
import { useIndustries } from "@/lib/industries";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { ANALYTICS, PROJECTS } from "@/lib/data";
import { formatMoney } from "@/lib/utils";
import {
  TrendingUp,
  Layers,
  Users,
  Target,
  ArrowUpRight,
  BarChart3,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export default function AdminAnalytics() {
  const t = useTranslations();
  const { industryLabel, industryColor } = useIndustries();
  const locale = useLocale();

  const stats = [
    { label: t("admin.analytics.gmv"), value: formatMoney(ANALYTICS.gmv, { compact: true }), delta: "+18%", icon: TrendingUp, tone: "mint" },
    { label: t("admin.analytics.activeProjects"), value: String(ANALYTICS.activeProjects), delta: "+6", icon: Layers, tone: "indigo" },
    { label: t("admin.analytics.newUsers"), value: String(ANALYTICS.newUsers30d), delta: "+12%", icon: Users, tone: "amber" },
    { label: t("admin.analytics.conversion"), value: `${ANALYTICS.conversion}%`, delta: "+1.4pp", icon: Target, tone: "rose" },
  ];

  const topProjects = [...PROJECTS]
    .filter((p) => p.status === "active")
    .sort((a, b) => b.raisedAmount - a.raisedAmount)
    .slice(0, 5);

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
          {t("admin.analytics.title")}
        </h1>
        <p className="text-sm text-fg-muted mt-1">Platform-wide metrics · last 30 days</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <Card key={s.label} hover className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div
                className="h-9 w-9 rounded-lg flex items-center justify-center"
                style={{
                  background: `var(--color-${s.tone === "indigo" ? "indigo" : s.tone})22`,
                  color: `var(--color-${s.tone === "indigo" ? "indigo" : s.tone})`,
                }}
              >
                <s.icon size={16} />
              </div>
              <Badge tone={s.tone as any}>{s.delta}</Badge>
            </div>
            <div className="text-2xl font-bold font-mono">{s.value}</div>
            <div className="text-xs text-fg-dim mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4">
        {/* Growth chart */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-fg-muted" size={16} />
              <h2 className="text-sm font-medium">{t("admin.analytics.growthByMonth")}</h2>
            </div>
            <Badge tone="mint">+251% YoY</Badge>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ANALYTICS.growthByMonth}>
                <defs>
                  <linearGradient id="growth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8fa8ff" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#8fa8ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" stroke="#6b7390" fontSize={11} />
                <YAxis
                  stroke="#6b7390"
                  fontSize={11}
                  tickFormatter={(v) => `$${(v / 1_000_000).toFixed(1)}M`}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(20,28,46,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(v) => typeof v === "number" ? formatMoney(v) : ""}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#8fa8ff"
                  strokeWidth={2}
                  fill="url(#growth)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* By industry bar */}
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="text-fg-muted" size={16} />
            <h2 className="text-sm font-medium">{t("admin.analytics.byIndustry")}</h2>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ANALYTICS.byIndustry} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="#6b7390"
                  fontSize={11}
                  tickFormatter={(v) => `$${(v / 1_000_000).toFixed(0)}M`}
                />
                <YAxis
                  type="category"
                  dataKey="industry"
                  stroke="#6b7390"
                  fontSize={10}
                  tickFormatter={(v) => industryLabel(v)}
                  width={100}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(20,28,46,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(v) => typeof v === "number" ? formatMoney(v) : ""}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {ANALYTICS.byIndustry.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={industryColor(entry.industry as any)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Top projects */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium">{t("admin.analytics.topProjects")}</h2>
          <Link href="/app/admin/transactions">
            <button className="text-xs text-fg-muted hover:text-fg flex items-center gap-1">
              {t("admin.nav.transactions")} <ArrowUpRight size={12} />
            </button>
          </Link>
        </div>
        <div className="space-y-2">
          {topProjects.map((p, i) => (
            <Link
              key={p.id}
              href={`/app/investor/projects/${p.id}`}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/[0.04] transition-colors"
            >
              <div className="text-xs font-mono text-fg-dim w-5 text-center">
                {i + 1}
              </div>
              <div
                className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  background: `${industryColor(p.industry)}22`,
                  color: industryColor(p.industry),
                }}
              >
                <IndustryIcon industry={p.industry} size={15} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{p.name}</div>
                <div className="text-xs text-fg-dim">{p.country} · {p.investorsCount} investors</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-mono">{formatMoney(p.raisedAmount, { compact: true })}</div>
                <div className="text-[10px] text-fg-dim">
                  of {formatMoney(p.targetAmount, { compact: true })}
                </div>
              </div>
              <ArrowUpRight size={14} className="text-fg-dim hover:text-fg" />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
