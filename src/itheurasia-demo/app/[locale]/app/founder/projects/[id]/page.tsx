"use client";
import { Attachments } from "@/components/attachments";
import { useIndustries } from "@/lib/industries";
import { useTranslations, useLocale } from "next-intl";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { ProjectWorkPlan } from "@/components/project-work-plan";
import { Tabs } from "@/components/ui/tabs";
import { Input, Label, Textarea, Select } from "@/components/ui/input";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { COUNTRIES, TRANSACTIONS, stageLabel } from "@/lib/data";
import { localizedText, formatMoney, pct, formatDate } from "@/lib/utils";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { canEdit, useDemoProjectStore, type RecordEntry } from "@/lib/demo-projects";
import {
  ArrowLeft,
  TrendingUp,
  Users,
  Calendar,
  FileText,
  Download,
  Settings,
  Target,
  Save,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

function ProjectWorkflow({ entry }: { entry: RecordEntry }) {
  const t = useTranslations();
  const { industryLabel } = useIndustries();
  const locale = useLocale();
  const { project, reviews } = entry;
  const statusKey = `founder.projects.status${project.status[0].toUpperCase()}${project.status.slice(1)}`;
  return (
    <div className="space-y-5">
      <Link href="/app/founder" className="inline-flex items-center gap-1 text-sm text-fg-muted">
        <ArrowLeft size={14} /> {t("founder.nav.projects")}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{project.name}</h1>
        <Badge tone={project.status === "active" ? "mint" : project.status === "rejected" ? "rose" : "amber"}>
          {t(statusKey)}
        </Badge>
        {canEdit(project.status) && <Link className="rounded-lg border border-white/15 p-2" href={`/app/founder/projects/new?project=${project.id}`}>
          {t("workflow.editProject")}
        </Link>}
      </div>
      <Card className="space-y-3 p-5">
        <p className="text-xs text-fg-muted">{industryLabel(project.industry)} · {project.country} · {stageLabel(project.stage, locale)}</p>
        <p>{project.shortDesc.en}</p>
        <p className="whitespace-pre-wrap text-sm text-fg-muted">{project.longDesc.en}</p>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt>{t("common.target")}</dt><dd>{formatMoney(project.targetAmount)}</dd></div>
          <div><dt>{t("common.minTicket")}</dt><dd>{formatMoney(project.minTicket)}</dd></div>
          <div><dt>{t("founder.wizard.equityOffered")}</dt><dd>{project.equityOffered}%</dd></div>
          <div><dt>{t("founder.wizard.roundCloseDate")}</dt><dd>{project.roundCloseDate ? formatDate(project.roundCloseDate, locale) : "—"}</dd></div>
        </dl>
        {project.status === "active" && <p className="text-sm text-mint">{t("workflow.visibleInCatalog")}</p>}
      </Card>
      {reviews.length > 0 && <Card className="p-5">
        <h2 className="mb-3 text-lg font-semibold">{t("admin.moderation.history")}</h2>
        <ul className="space-y-3">
          {[...reviews].reverse().map((review) => <li key={review.revision} className="border-t border-white/10 pt-3">
            <p>{t(`workflow.${review.decision}`)} · {t("workflow.revision", { version: review.revision })}</p>
            <p className="text-xs text-fg-muted">{review.by} · {formatDate(review.at, locale)}</p>
            {review.reason && <p className="mt-1 whitespace-pre-wrap text-sm">{review.reason}</p>}
          </li>)}
        </ul>
      </Card>}
    </div>
  );
}

export default function FounderProjectEdit() {
  const t = useTranslations();
  const { industries, industryLabel } = useIndustries();
  const locale = useLocale();
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const store = useDemoProjectStore();
  const entry = store.entries.find(({ project: p }) => p.id === params.id && p.founderId === user?.id);
  const project = entry?.project;
  const [tab, setTab] = useState("overview");

  if (store.loading) return <p role="status">{t("projectStore.loading")}</p>;
  if (store.error) return <p role="alert">{t("projectStore.error")}</p>;
  if (!entry || !project) {
    return (
      <div className="text-center py-16">
        <div className="text-fg-muted">{t("common.noData")}</div>
        <Link href="/app/founder" className="mt-3 inline-block">
          <Button variant="ghost" size="sm">← {t("founder.nav.projects")}</Button>
        </Link>
      </div>
    );
  }

  if (entry.revision > 0 || entry.reviews.length > 0 || canEdit(project.status)) {
    return <div className="space-y-5"><ProjectWorkflow entry={entry} /><ProjectWorkPlan projectId={project.id} published={project.status === "active"} /><Attachments projectId={project.id} readOnly /></div>;
  }

  const tabs = [
    { id: "overview", label: t("founder.edit.overview") },
    { id: "financials", label: t("founder.edit.financials") },
    { id: "investors", label: t("founder.edit.investors") },
    { id: "docs", label: t("founder.edit.docs") },
    { id: "settings", label: t("founder.edit.settings") },
  ];

  // Mock raising dynamics
  const raiseData = [
    { month: "Jul", value: 0 },
    { month: "Aug", value: project.raisedAmount * 0.15 },
    { month: "Sep", value: project.raisedAmount * 0.32 },
    { month: "Oct", value: project.raisedAmount * 0.55 },
    { month: "Nov", value: project.raisedAmount * 0.78 },
    { month: "Dec", value: project.raisedAmount },
  ];

  const projectInvestors = TRANSACTIONS.filter(
    (tx) => tx.projectId === project.id && tx.type === "investment"
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <Link href="/app/founder" className="inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ArrowLeft size={12} /> {t("founder.nav.projects")}
      </Link>

      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge tone={project.industry as any}>
              <IndustryIcon industry={project.industry} size={11} />
              {industryLabel(project.industry)}
            </Badge>
            <Badge tone={project.status === "active" ? "mint" : "amber"}>
              {t(`founder.projects.status${project.status.charAt(0).toUpperCase()}${project.status.slice(1)}`)}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
            {project.name}
          </h1>
        </div>
      </div>

      <ProjectWorkPlan projectId={project.id} published={project.status === "active"} /><Attachments projectId={project.id} readOnly />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "overview" && (
        <div className="grid lg:grid-cols-[1fr_320px] gap-4">
          <Card className="p-5 space-y-4">
            <div>
              <Label>{t("founder.wizard.name")}</Label>
              <Input defaultValue={project.name} />
            </div>
            <div>
              <Label>{t("founder.wizard.shortDesc")}</Label>
              <Textarea
                rows={2}
                defaultValue={localizedText(project.shortDesc, locale)}
              />
            </div>
            <div>
              <Label>{t("founder.wizard.longDesc")}</Label>
              <Textarea
                rows={5}
                defaultValue={localizedText(project.longDesc, locale)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("founder.wizard.industry")}</Label>
                <Select defaultValue={project.industry}>
                  {industries.filter(item => !item.archived || item.id === project.industry).map((i) => (
                    <option key={i.id} value={i.id}>{industryLabel(i.id)}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>{t("founder.wizard.country")}</Label>
                <Select defaultValue={project.country}>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="pt-4 border-t border-white/[0.06] flex justify-end">
              <Button variant="primary" size="md">
                <Save size={14} /> {t("common.save")}
              </Button>
            </div>
          </Card>

          <div className="space-y-3">
            <Card className="p-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Target className="text-fg-dim mb-1" size={14} />
                  <div className="text-xs text-fg-dim">{t("common.target")}</div>
                  <div className="text-sm font-mono mt-0.5">{formatMoney(project.targetAmount, { compact: true })}</div>
                </div>
                <div>
                  <TrendingUp className="text-mint mb-1" size={14} />
                  <div className="text-xs text-fg-dim">{t("common.raised")}</div>
                  <div className="text-sm font-mono mt-0.5 text-mint">{formatMoney(project.raisedAmount, { compact: true })}</div>
                </div>
                <div>
                  <Users className="text-fg-dim mb-1" size={14} />
                  <div className="text-xs text-fg-dim">{t("common.investors")}</div>
                  <div className="text-sm font-mono mt-0.5">{project.investorsCount}</div>
                </div>
                <div>
                  <Calendar className="text-fg-dim mb-1" size={14} />
                  <div className="text-xs text-fg-dim">{t("common.endDate")}</div>
                  <div className="text-sm font-mono mt-0.5">{formatDate(project.roundCloseDate, locale)}</div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/[0.06]">
                <Progress value={pct(project.raisedAmount, project.targetAmount)} />
                <div className="text-xs text-fg-muted mt-1.5 text-center">
                  {pct(project.raisedAmount, project.targetAmount)}% {t("common.raised").toLowerCase()}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === "financials" && (
        <Card className="p-5">
          <h3 className="text-sm font-medium mb-4">{t("founder.edit.raisedChart")}</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={raiseData}>
                <defs>
                  <linearGradient id="raise" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7cf5c4" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#7cf5c4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" stroke="#6b7390" fontSize={11} />
                <YAxis
                  stroke="#6b7390"
                  fontSize={11}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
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
                  stroke="#7cf5c4"
                  strokeWidth={2}
                  fill="url(#raise)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 pt-4 border-t border-white/[0.06] grid sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-white/[0.03]">
              <div className="text-xs text-fg-dim">{t("common.target")}</div>
              <div className="text-sm font-mono mt-0.5">{formatMoney(project.targetAmount)}</div>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.03]">
              <div className="text-xs text-fg-dim">{t("common.raised")}</div>
              <div className="text-sm font-mono mt-0.5 text-mint">{formatMoney(project.raisedAmount)}</div>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.03]">
              <div className="text-xs text-fg-dim">{t("founder.wizard.equityOffered")}</div>
              <div className="text-sm font-mono mt-0.5">{project.equityOffered}%</div>
            </div>
          </div>
        </Card>
      )}

      {tab === "investors" && (
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-white/[0.06]">
            <h3 className="text-sm font-medium">{t("founder.edit.investorsList")}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-fg-dim uppercase tracking-wide border-b border-white/[0.06]">
                  <th className="text-left font-medium px-4 py-3">{t("common.name")}</th>
                  <th className="text-right font-medium px-4 py-3">{t("common.amount")}</th>
                  <th className="text-left font-medium px-4 py-3">{t("common.date")}</th>
                  <th className="text-left font-medium px-4 py-3">{t("admin.transactions.escrow")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {projectInvestors.length > 0 ? projectInvestors.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar
                          src={`https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(tx.userName)}&backgroundColor=8fa8ff`}
                          alt={tx.userName}
                          size={28}
                        />
                        <span className="font-medium">{tx.userName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{formatMoney(tx.amount)}</td>
                    <td className="px-4 py-3 text-fg-muted">{formatDate(tx.date, locale)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={tx.escrow ? "indigo" : "mint"}>
                        {tx.escrow ? t("investor.deals.statusEscrow") : t("investor.deals.statusCompleted")}
                      </Badge>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-fg-muted">
                      {t("common.noData")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "docs" && (
        <Card className="p-5">
          <div className="space-y-2">
            {project.docs.map((doc, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <FileText size={16} className="text-indigo" />
                <div className="flex-1">
                  <div className="text-sm font-medium">{doc.name}</div>
                  <div className="text-xs text-fg-dim">{doc.size}</div>
                </div>
                <Download size={14} className="text-fg-dim hover:text-mint" />
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "settings" && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium mb-3">
            <Settings size={14} className="text-fg-muted" />
            {t("founder.edit.settings")}
          </div>
          <div className="p-3 rounded-lg bg-rose/5 border border-rose/15 text-xs text-fg-muted">
            Закрытие проекта на этой странице пока недоступно.
          </div>
        </Card>
      )}
    </div>
  );
}
