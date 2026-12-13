"use client";
import { useIndustries } from "@/lib/industries";
import { DemoAccess } from "@/components/demo-access";
import { Familiarization } from "@/components/demo-familiarization";
import { useTranslations, useLocale } from "next-intl";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { Input, Label } from "@/components/ui/input";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { stageLabel } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { useDemoDeals, submitDemoDeal } from "@/lib/demo-deals";
import { useServerCatalog } from "@/lib/demo-monetization";
import { localizedText, formatMoney, pct, formatDate } from "@/lib/utils";
import { useState } from "react";
import {
  Users,
  MapPin,
  Calendar,
  Target,
  TrendingUp,
  Check,
  FileText,
  Download,
  AlertTriangle,
  ArrowLeft,
  Briefcase,
} from "lucide-react";

export default function ProjectDetailPage() { return <DemoAccess><ProjectDetailContent /></DemoAccess>; }
function ProjectDetailContent() {
  const t = useTranslations();
  const { industryLabel } = useIndustries();
  const locale = useLocale();
  const params = useParams<{ id: string }>();
  const catalog = useServerCatalog(params.id);
  const project = catalog.projects[0];

  const { user } = useAuth();
  const deals = useDemoDeals(user?.id);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("overview");
  const [amount, setAmount] = useState(50_000);

  if (catalog.loading) return <p role="status">{t("demoMonetization.loadingData")}</p>;
  if (catalog.error && catalog.error !== "notFound") return <p role="alert">{t("demoMonetization.monetizationLoadError")}</p>;
  if (!project) {
    return (
      <div className="text-center py-16">
        <div className="text-fg-muted">{t("common.noData")}</div>
        <Link href="/app/investor/catalog" className="mt-3 inline-block">
          <Button variant="ghost" size="sm">← {t("investor.catalog.title")}</Button>
        </Link>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: t("investor.project.overview") },
    { id: "financials", label: t("investor.project.financials") },
    { id: "milestones", label: t("investor.project.milestones") },
    { id: "team", label: t("investor.project.team") },
    { id: "docs", label: t("investor.project.docs") },
  ];

  const sharePct = ((amount / project.targetAmount) * project.equityOffered).toFixed(2);

  return (
    <div className="space-y-5 animate-fade-in">
      <Link href="/app/investor/catalog" className="inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg">
        <ArrowLeft size={12} /> {t("investor.catalog.title")}
      </Link>

      {/* Hero */}
      <Card className="overflow-hidden">
        <div className="h-48 relative bg-white/[0.04]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {project.cover && <img src={project.cover} alt="" className="w-full h-full object-cover opacity-40" />}
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge tone={project.industry as any}>
                <IndustryIcon industry={project.industry} size={11} />
                {industryLabel(project.industry)}
              </Badge>
              <Badge tone="default">{stageLabel(project.stage, locale)}</Badge>
              <Badge tone="default">
                <MapPin size={10} /> {project.country}
              </Badge>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold font-[family-name:var(--font-display)]">
              {project.name}
            </h1>
            <p className="text-sm text-fg-muted mt-1">
              {localizedText(project.shortDesc, locale)}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-[1fr_360px] gap-5">
        {/* Left: tabs + content */}
        <div className="space-y-4 min-w-0">
          <Tabs tabs={tabs} active={tab} onChange={setTab} />

          {tab === "overview" && (
            <Card className="p-5 space-y-4">
              <div>
                <h3 className="text-xs uppercase tracking-wide text-fg-dim mb-2">
                  {t("common.description")}
                </h3>
                <p className="text-sm leading-relaxed text-fg-muted">
                  {localizedText(project.longDesc, locale)}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.06]">
                <Stat
                  icon={Target}
                  label={t("common.target")}
                  value={formatMoney(project.targetAmount, { compact: true })}
                />
                <Stat
                  icon={TrendingUp}
                  label={t("common.raised")}
                  value={formatMoney(project.raisedAmount, { compact: true })}
                />
                <Stat
                  icon={Users}
                  label={t("common.investors")}
                  value={String(project.investorsCount)}
                />
                <Stat
                  icon={Calendar}
                  label={t("common.endDate")}
                  value={formatDate(project.roundCloseDate, locale)}
                />
              </div>

              <div className="pt-4 border-t border-white/[0.06]">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-fg-muted">{t("common.raised")} / {t("common.target")}</span>
                  <span className="text-mint font-mono">{pct(project.raisedAmount, project.targetAmount)}%</span>
                </div>
                <Progress value={pct(project.raisedAmount, project.targetAmount)} />
              </div>
            </Card>
          )}

          {tab === "financials" && (
            <Card className="p-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <FinRow label={t("common.target")} value={formatMoney(project.targetAmount)} />
                <FinRow label={t("common.raised")} value={formatMoney(project.raisedAmount)} />
                <FinRow label={t("common.minTicket")} value={formatMoney(project.minTicket)} />
                <FinRow label={t("founder.wizard.equityOffered")} value={`${project.equityOffered}%`} />
                <FinRow label={t("common.endDate")} value={formatDate(project.roundCloseDate, locale)} />
                <FinRow label={t("common.investors")} value={String(project.investorsCount)} />
              </div>
              <div className="pt-4 border-t border-white/[0.06] text-xs text-fg-dim">
                Pre-money: {formatMoney(project.targetAmount * (100 - project.equityOffered) / project.equityOffered, { compact: true })} · Post-money: {formatMoney(project.targetAmount * 100 / project.equityOffered, { compact: true })}
              </div>
            </Card>
          )}

          {tab === "milestones" && (
            <Card className="p-5">
              <div className="space-y-3">
                {project.milestones.map((m, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div
                      className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${
                        m.done
                          ? "bg-mint/15 border border-mint/30 text-mint"
                          : "bg-white/[0.04] border border-white/[0.08] text-fg-dim"
                      }`}
                    >
                      {m.done ? <Check size={13} /> : <span className="text-[10px] font-mono">{i + 1}</span>}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">
                        {localizedText(m.title, locale)}
                      </div>
                      <div className="text-xs text-fg-dim">{formatDate(m.date + "-01", locale)}</div>
                    </div>
                    {m.done && <Badge tone="mint">✓</Badge>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === "team" && (
            <Card className="p-5">
              <div className="space-y-3">
                {project.team.map((member, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                    <Avatar src={member.avatar} alt={member.name} size={42} />
                    <div className="flex-1">
                      <div className="text-sm font-medium">{member.name}</div>
                      <div className="text-xs text-fg-muted">{member.role}</div>
                    </div>
                    <Briefcase size={14} className="text-fg-dim" />
                  </div>
                ))}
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
        </div>

        {/* Right: investment card */}
        <div className="space-y-4">
          <Familiarization project={project} />
          <Card className="p-5 sticky top-20">
            <h3 className="text-sm font-medium mb-4">{t("investor.project.investmentCard")}</h3>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="p-2.5 rounded-lg bg-white/[0.03]">
                <div className="text-[10px] text-fg-dim">{t("common.target")}</div>
                <div className="text-sm font-mono mt-0.5">{formatMoney(project.targetAmount, { compact: true })}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/[0.03]">
                <div className="text-[10px] text-fg-dim">{t("founder.wizard.equityOffered")}</div>
                <div className="text-sm font-mono mt-0.5">{project.equityOffered}%</div>
              </div>
            </div>

            <Label>{t("investor.project.amountLabel")}</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
              min={project.minTicket}
            />
            <div className="text-xs text-fg-dim mt-1.5">
              {t("common.minTicket")}: {formatMoney(project.minTicket)}
            </div>

            <div className="mt-4 p-3 rounded-lg bg-mint/10 border border-mint/20">
              <div className="text-xs text-fg-dim">{t("investor.project.shareEstimate", { share: sharePct })}</div>
            </div>

            <Button variant="primary" size="lg" className="w-full mt-4" disabled={busy || deals.some(d => d.projectId === project.id)} onClick={async () => {
              if (!user || busy) return; setBusy(true); setNotice("");
              try { await submitDemoDeal(user, project, amount); setNotice("saved"); }
              catch (e) { setNotice(e instanceof Error && e.message === "amount" ? "amount" : "closed"); }
              finally { setBusy(false); }
            }}>
              {t("investor.project.confirmInvest")}
            </Button>

            <p className="mt-2 text-xs text-fg-muted" role="status">{t(`demoInvestment.${notice || (deals.some(d => d.projectId === project.id) ? "duplicate" : "notice")}`)}</p>
            <div className="mt-4 flex items-start gap-2 text-xs text-fg-dim">
              <AlertTriangle size={12} className="text-amber mt-0.5 shrink-0" />
              <span>{t("investor.project.riskWarning")}</span>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Avatar src={project.team[0]?.avatar} alt={project.founderName} size={32} />
              <div>
                <div className="text-xs text-fg-dim">Founder</div>
                <div className="text-sm font-medium">{project.founderName}</div>
              </div>
            </div>
            <Link href={`/app/investor/chat?project=${encodeURIComponent(project.id)}`}>
              <Button variant="outline" size="sm" className="w-full mt-2">
                {t("investor.chat.title")} →
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) {
  return (
    <div>
      <Icon className="text-fg-dim mb-1" size={14} />
      <div className="text-xs text-fg-dim">{label}</div>
      <div className="text-sm font-mono mt-0.5">{value}</div>
    </div>
  );
}

function FinRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between p-3 rounded-lg bg-white/[0.03]">
      <span className="text-sm text-fg-muted">{label}</span>
      <span className="text-sm font-mono">{value}</span>
    </div>
  );
}
