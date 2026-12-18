"use client";
import { Attachments } from "@/components/attachments";

import { useIndustries } from "@/lib/industries";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/input";
import { moderationHistory, stageLabel } from "@/lib/data";
import { formatMoney, formatDate } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { reviewDemoProject, useDemoProjectStore, type Decision, type RecordEntry } from "@/lib/demo-projects";

export default function ModerationPage() {
  const t = useTranslations();
  const { industryLabel } = useIndustries();
  const locale = useLocale();
  const { user } = useAuth();
  const store = useDemoProjectStore();
  const entries = store.entries;
  const [tab, setTab] = useState("queue");
  const [editing, setEditing] = useState<{ id: string; decision: "changes" | "rejected" } | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState("");

  const queue = entries.filter(({ project }) => project.status === "review");
  const history = entries.flatMap(({ project, reviews }) => reviews.map((review) => ({
    ...review, id: project.id, founder: project.founderName,
  }))).sort((a, b) => b.at.localeCompare(a.at));

  async function decide(entry: RecordEntry, decision: Decision) {
    if (!user || busy) return;
    setBusy(true);
    setError("");
    setUpdated("");
    try {
      await reviewDemoProject(user, entry.project.id, entry.revision, decision, decision === "approved" ? "" : reason);
      setUpdated(t(`workflow.${decision}`));
      setEditing(null);
      setReason("");
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : "";
      setError(["reasonRequired", "conflict"].includes(message) ? message : "saveError");
    } finally {
      setBusy(false);
    }
  }

  function edit(id: string, decision: "changes" | "rejected") {
    setEditing({ id, decision });
    setReason("");
    setError("");
  }

  if (store.loading) return <p role="status">{t("projectStore.loading")}</p>;
  if (store.error) return <p role="alert">{t("projectStore.error")}</p>;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("admin.moderation.title")}</h1>
      <Tabs active={tab} onChange={(value) => { setTab(value); setError(""); setEditing(null); }} tabs={[
        { id: "queue", label: `${t("admin.moderation.queue")} (${queue.length})` },
        { id: "history", label: t("admin.moderation.history") },
      ]} />
      {updated && <p role="status" className="text-mint">{updated}</p>}
      {error && <p role="alert" className="text-rose">{t(`workflow.${error}`)}</p>}
      {tab === "queue" && (
        <div className="space-y-3">
          {!queue.length && <Card className="p-8 text-fg-muted">{t("admin.moderation.noQueue")}</Card>}
          {queue.map((entry) => {
            const { project: p, revision } = entry;
            const selected = editing?.id === p.id ? editing.decision : null;
            return (
              <article key={p.id} className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="mr-auto text-lg font-semibold">{p.name}</h2>
                  <Badge>{industryLabel(p.industry)}</Badge>
                  <Badge>{stageLabel(p.stage, locale)}</Badge>
                  <Badge>{t("workflow.revision", { version: revision })}</Badge>
                </div>
                <p className="text-sm text-fg-muted">{p.founderName} · {p.country} · {formatDate(p.submittedAt, locale)}</p>
                <p className="text-sm">{p.shortDesc.en}</p>
                <details>
                  <summary className="cursor-pointer text-sm text-mint">{t("workflow.reviewDetails")}</summary>
                  <p className="my-2 whitespace-pre-wrap text-sm text-fg-muted">{p.longDesc.en}</p>
                  {p.pitchDeckUrl && /^https:\/\//.test(p.pitchDeckUrl) && <a className="text-sm text-mint underline" href={p.pitchDeckUrl} target="_blank" rel="noreferrer">{t("founder.wizard.pitchDeck")}</a>}
                  <Attachments projectId={p.id} readOnly />
                  <p className="mt-2 text-sm">{t("common.target")} {formatMoney(p.targetAmount)} · {t("common.minTicket")} {formatMoney(p.minTicket)} · {p.equityOffered}%</p>
                </details>
                {selected ? (
                  <form onSubmit={(event) => { event.preventDefault(); void decide(entry, selected); }} className="space-y-2">
                    <label className="block text-sm" htmlFor={`reason-${p.id}`}>{t("admin.moderation.commentLabel")}</label>
                    <Textarea id={`reason-${p.id}`} value={reason} onChange={(event) => setReason(event.target.value)} required maxLength={1000} />
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" disabled={busy}>{t(selected === "changes" ? "admin.moderation.requestChanges" : "admin.moderation.reject")}</Button>
                      <Button type="button" variant="ghost" onClick={() => setEditing(null)}>{t("common.cancel")}</Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} variant="primary" onClick={() => void decide(entry, "approved")}>{t("workflow.approveAndPublish")}</Button>
                    <Button disabled={busy} variant="outline" onClick={() => edit(p.id, "changes")}>{t("admin.moderation.requestChanges")}</Button>
                    <Button disabled={busy} variant="ghost" onClick={() => edit(p.id, "rejected")}>{t("admin.moderation.reject")}</Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      {tab === "history" && (
        <div className="space-y-3">
          {history.map((event) => <article key={`${event.id}:${event.revision}`} className="rounded-xl border border-white/10 p-4">
            <h2 className="font-semibold">{event.projectName}</h2>
            <p className="text-sm">{t(`workflow.${event.decision}`)} · {t("workflow.revision", { version: event.revision })}</p>
            <p className="text-xs text-fg-muted">{event.founder} · {event.by} · {formatDate(event.at, locale)}</p>
            {event.reason && <p className="mt-2 whitespace-pre-wrap text-sm">{event.reason}</p>}
          </article>)}
          {moderationHistory().map((p) => <Card key={p.id} className="p-4">
            <p className="font-semibold">{p.name}</p>
            <p className="text-xs text-fg-muted">{p.founderName} · {formatDate(p.submittedAt, locale)}</p>
          </Card>)}
        </div>
      )}
    </div>
  );
}
