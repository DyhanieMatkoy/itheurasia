"use client";
import { useTranslations, useLocale } from "next-intl";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { Tabs } from "@/components/ui/tabs";
import { moderationQueue, moderationHistory, stageLabel } from "@/lib/data";
import { formatMoney, formatDate } from "@/lib/utils";
import { useState } from "react";
import {
  Check,
  X,
  MessageSquareWarning,
  CheckCircle2,
  Clock,
  History,
  MapPin,
} from "lucide-react";

export default function ModerationPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [tab, setTab] = useState("queue");
  const [commentFor, setCommentFor] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Record<string, "approved" | "rejected" | "changes">>({});

  const queue = moderationQueue();
  const history = moderationHistory();

  const tabs = [
    { id: "queue", label: `${t("admin.moderation.queue")} (${queue.length})` },
    { id: "history", label: t("admin.moderation.history") },
  ];

  function decide(id: string, kind: "approved" | "rejected" | "changes") {
    setDecisions((d) => ({ ...d, [id]: kind }));
    setCommentFor(null);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
          {t("admin.moderation.title")}
        </h1>
        <p className="text-sm text-fg-muted mt-1">Review projects submitted by founders</p>
      </div>

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "queue" && (
        <div className="space-y-3">
          {queue.length === 0 && (
            <Card className="p-12 text-center">
              <CheckCircle2 className="mx-auto text-mint mb-3" size={32} />
              <div className="text-fg-muted">{t("admin.moderation.noQueue")}</div>
            </Card>
          )}

          {queue.map((p) => {
            const decision = decisions[p.id];
            return (
              <Card key={p.id} className="overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="w-full md:w-48 h-32 md:h-auto shrink-0 bg-white/[0.04] relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.cover} alt={p.name} className="w-full h-full object-cover opacity-50" />
                    <div className="absolute inset-0 bg-gradient-to-r from-bg/80 to-transparent" />
                  </div>
                  <div className="flex-1 p-4 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge tone={p.industry as any}>
                        <IndustryIcon industry={p.industry} size={11} />
                        {t(`industries.${p.industry}`)}
                      </Badge>
                      <Badge tone="default">{stageLabel(p.stage, locale)}</Badge>
                      <Badge tone="default">
                        <MapPin size={10} /> {p.country}
                      </Badge>
                      <Badge tone="amber">
                        <Clock size={10} /> {formatDate(p.submittedAt, locale)}
                      </Badge>
                    </div>
                    <div className="font-semibold">{p.name}</div>
                    <p className="text-xs text-fg-muted mt-1 line-clamp-2">
                      {p.shortDesc[locale as any] ?? p.shortDesc.en}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-fg-dim">
                      <span>{t("common.target")}: <span className="text-fg font-mono">{formatMoney(p.targetAmount, { compact: true })}</span></span>
                      <span>·</span>
                      <span>{t("founder.wizard.equityOffered")}: <span className="text-fg font-mono">{p.equityOffered}%</span></span>
                    </div>
                  </div>

                  <div className="p-4 border-t md:border-t-0 md:border-l border-white/[0.06] flex md:flex-col gap-2 justify-between md:w-44 shrink-0">
                    {decision ? (
                      <div className="text-xs text-center py-3 w-full">
                        {decision === "approved" && (
                          <div className="flex flex-col items-center gap-1 text-mint">
                            <Check size={20} />
                            Approved
                          </div>
                        )}
                        {decision === "rejected" && (
                          <div className="flex flex-col items-center gap-1 text-rose">
                            <X size={20} />
                            Rejected
                          </div>
                        )}
                        {decision === "changes" && (
                          <div className="flex flex-col items-center gap-1 text-amber">
                            <MessageSquareWarning size={20} />
                            Changes requested
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          className="flex-1 md:w-full"
                          onClick={() => decide(p.id, "approved")}
                        >
                          <Check size={12} /> {t("admin.moderation.approve")}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 md:w-full"
                          onClick={() => setCommentFor(p.id === commentFor ? null : p.id)}
                        >
                          <MessageSquareWarning size={12} /> {t("admin.moderation.requestChanges")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex-1 md:w-full text-rose hover:bg-rose/5 hover:text-rose"
                          onClick={() => decide(p.id, "rejected")}
                        >
                          <X size={12} /> {t("admin.moderation.reject")}
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {commentFor === p.id && (
                  <div className="p-4 border-t border-white/[0.06] bg-white/[0.02] animate-fade-in">
                    <label className="text-xs text-fg-muted mb-1.5 block">
                      {t("admin.moderation.commentLabel")}
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Describe what needs to be changed…"
                      className="w-full rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 py-2 text-sm outline-none focus:border-amber/30 resize-none"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setCommentFor(null)}>
                        {t("common.cancel")}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => decide(p.id, "changes")}>
                        {t("admin.moderation.requestChanges")}
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "history" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-fg-dim uppercase tracking-wide border-b border-white/[0.06]">
                  <th className="text-left font-medium px-4 py-3">{t("common.name")}</th>
                  <th className="text-left font-medium px-4 py-3">{t("common.industry")}</th>
                  <th className="text-left font-medium px-4 py-3">{t("common.date")}</th>
                  <th className="text-left font-medium px-4 py-3">{t("common.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {history.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-fg-dim">{p.founderName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={p.industry as any}>
                        <IndustryIcon industry={p.industry} size={10} />
                        {t(`industries.${p.industry}`)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-fg-muted">{formatDate(p.submittedAt, locale)}</td>
                    <td className="px-4 py-3">
                      <Badge tone="mint">
                        <Check size={10} /> {t("founder.projects.statusActive")}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
