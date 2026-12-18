"use client";
import { useIndustries } from "@/lib/industries";
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { stageLabel } from "@/lib/data";
import { deleteDemoProject, useDemoProjectStore } from "@/lib/demo-projects";
import { useAuth } from "@/lib/auth";
import { formatMoney, pct, formatDate } from "@/lib/utils";
import {
  Plus,
  FolderKanban,
  TrendingUp,
  Users,
  Wallet,
  ArrowRight,
  Calendar,
  Settings,
  ChevronRight,
} from "lucide-react";
import { ProjectStatus } from "@/lib/types";

export default function FounderProjects() {
  const t = useTranslations();
  const { industryLabel } = useIndustries();
  const locale = useLocale();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [legacyProjects, setLegacyProjects] = useState(false);
  useEffect(() => {
    try { const data = JSON.parse(localStorage.getItem("itheurasia-demo-projects-v1") || "{}"); setLegacyProjects(Object.keys(data).length > 0); }
    catch { setLegacyProjects(false); }
  }, []);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const store = useDemoProjectStore();
  const entries = store.entries.filter(({ project }) => project.founderId === user?.id);
  const myProjects = entries.map(({ project }) => project);
  const filtered = entries.filter(({ project }) => project.name.toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale)));
  async function remove(id: string, revision: number) {
    if (!user || busy) return;
    setBusy(true);
    setError("");
    try { await deleteDemoProject(user, id, revision); setPendingDelete(null); }
    catch { setError(t("projectListActions.error")); }
    finally { setBusy(false); }
  }

  const totalRaised = myProjects.reduce((s, p) => s + p.raisedAmount, 0);
  const totalInvestors = myProjects.reduce((s, p) => s + p.investorsCount, 0);
  const avgCheck = totalInvestors > 0 ? totalRaised / totalInvestors : 0;

  const statusTone: Record<ProjectStatus, "default" | "amber" | "indigo" | "mint" | "rose"> = {
    draft: "default",
    review: "amber",
    active: "mint",
    closed: "indigo",
    changes: "amber",
    rejected: "rose",
  };

  const stats = [
    { label: t("founder.projects.statProjects"), value: String(myProjects.length), icon: FolderKanban, tone: "indigo" },
    { label: t("founder.projects.statRaised"), value: formatMoney(totalRaised, { compact: true }), icon: Wallet, tone: "mint" },
    { label: t("founder.projects.statInvestors"), value: String(totalInvestors), icon: Users, tone: "amber" },
    { label: t("founder.projects.statAvgCheck"), value: formatMoney(avgCheck, { compact: true }), icon: TrendingUp, tone: "rose" },
  ];

  if (store.loading) return <p role="status">{t("projectStore.loading")}</p>;
  if (store.error) return <p role="alert">{t("projectStore.error")}</p>;
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
            {t("founder.projects.title")}
          </h1>
          <p className="text-sm text-fg-muted mt-1">{user?.name}</p>
        </div>
        <Link href="/app/founder/projects/new">
          <Button variant="primary" size="md">
            <Plus size={14} /> {t("founder.projects.createNew")}
          </Button>
        </Link>
      </div>

      {legacyProjects && <p className="text-sm text-fg-muted">{t("projectStore.legacyNotice")}</p>}

      {/* Stats */}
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
            </div>
            <div className="text-2xl font-bold font-mono">{s.value}</div>
            <div className="text-xs text-fg-dim mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      <label className="block max-w-md text-sm text-fg-muted">
        <span className="sr-only">{t("projectListActions.search")}</span>
        <input aria-label={t("projectListActions.search")} placeholder={t("projectListActions.search")} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-white/[0.04] border border-white/[0.08] text-fg" />
      </label>
      {error && <p role="alert" className="text-rose">{error}</p>}
      {myProjects.length > 0 && filtered.length === 0 && <p role="status">{t("projectListActions.noResults")}</p>}
      {/* Project cards */}
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 gap-4">
        {filtered.map(({project: p, revision}) => (
          <div key={p.id}>
          <Link href={`/app/founder/projects/${p.id}`}>
            <Card hover className="overflow-hidden h-full">
              <div className="flex flex-col sm:flex-row">
                <div className="w-full sm:w-32 h-24 sm:h-32 shrink-0 relative bg-white/[0.04]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.cover ? <img src={p.cover} alt="" className="w-full h-full object-cover opacity-50" /> :
                    <IndustryIcon industry={p.industry} className="absolute left-5 top-6 text-fg-muted" size={30} />}
                  <div className="absolute inset-0 bg-gradient-to-r from-bg to-transparent" />
                </div>
                <div className="flex-1 p-4 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    <Badge tone={p.industry as any}>
                      <IndustryIcon industry={p.industry} size={10} />
                      {industryLabel(p.industry)}
                    </Badge>
                    <Badge tone={statusTone[p.status]}>
                      {t(`founder.projects.status${p.status.charAt(0).toUpperCase()}${p.status.slice(1)}`)}
                    </Badge>
                  </div>
                  <div className="font-semibold truncate">{p.name}</div>
                  <div className="text-xs text-fg-dim mt-1 flex items-center gap-2">
                    <Calendar size={10} />
                      {p.roundCloseDate ? formatDate(p.roundCloseDate, locale) : "—"}
                    <span>·</span>
                    <span>{stageLabel(p.stage, locale)}</span>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-fg-muted">
                        {formatMoney(p.raisedAmount, { compact: true })} / {formatMoney(p.targetAmount, { compact: true })}
                      </span>
                      <span className="text-mint font-mono">{pct(p.raisedAmount, p.targetAmount)}%</span>
                    </div>
                    <Progress value={pct(p.raisedAmount, p.targetAmount)} className="h-1.5" />
                  </div>
                </div>
              </div>
              <div className="px-4 py-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                <span className="text-fg-dim flex items-center gap-1.5">
                  <Users size={11} /> {p.investorsCount} {t("common.investors").toLowerCase()}
                </span>
                <span className="text-fg-muted flex items-center gap-1">
                  {t("common.edit")} <ChevronRight size={11} />
                </span>
              </div>
            </Card>
          </Link>
          {pendingDelete === p.id ? <div className="p-3 space-y-2 border border-rose/20 rounded-lg" role="group" aria-label={t("projectListActions.confirm", {name: p.name})}>
            <p className="text-sm">{t("projectListActions.confirm", {name: p.name})}</p>
            <div className="flex gap-2"><Button variant="danger" size="sm" disabled={busy} onClick={() => remove(p.id, revision)}>{t("projectListActions.confirmDelete")}</Button><Button size="sm" disabled={busy} onClick={() => setPendingDelete(null)}>{t("projectListActions.cancel")}</Button></div>
          </div> : <Button variant="ghost" size="sm" aria-label={`${t("projectListActions.delete")}: ${p.name}`} onClick={() => {setError(""); setPendingDelete(p.id);}}>{t("projectListActions.delete")}</Button>}
          </div>
        ))}
      </div>

      {myProjects.length === 0 && (
        <Card className="p-12 text-center">
          <FolderKanban className="mx-auto text-fg-dim mb-3" size={32} />
          <div className="text-fg-muted mb-4">{t("common.noData")}</div>
          <Link href="/app/founder/projects/new">
            <Button variant="primary" size="md">
              <Plus size={14} /> {t("founder.projects.createNew")}
            </Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
