"use client";
import { useTranslations, useLocale } from "next-intl";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TRANSACTIONS } from "@/lib/data";
import { formatMoney, formatDate } from "@/lib/utils";
import { Download, ArrowDownLeft, ArrowUpRight, Coins } from "lucide-react";

export default function TransactionsPage() {
  const t = useTranslations();
  const locale = useLocale();

  const total = TRANSACTIONS.reduce((s, tx) => s + tx.amount, 0);
  const inEscrow = TRANSACTIONS.filter((t) => t.escrow).reduce((s, t) => s + t.amount, 0);

  const typeMeta = {
    investment: { tone: "indigo" as const, icon: ArrowDownLeft, label: t("admin.transactions.typeInvestment") },
    refund: { tone: "rose" as const, icon: ArrowUpRight, label: t("admin.transactions.typeRefund") },
    payout: { tone: "mint" as const, icon: Coins, label: t("admin.transactions.typePayout") },
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
            {t("admin.transactions.title")}
          </h1>
          <p className="text-sm text-fg-muted mt-1">
            {TRANSACTIONS.length} transactions · {formatMoney(total)}
          </p>
        </div>
        <Button variant="outline" size="md">
          <Download size={14} /> {t("admin.transactions.export")}
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs text-fg-dim">{t("admin.transactions.title")}</div>
          <div className="text-xl font-bold font-mono mt-1">{formatMoney(total, { compact: true })}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-fg-dim">{t("admin.transactions.escrow")}</div>
          <div className="text-xl font-bold font-mono mt-1 text-indigo">{formatMoney(inEscrow, { compact: true })}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-fg-dim">{t("admin.transactions.typeInvestment")}</div>
          <div className="text-xl font-bold font-mono mt-1 text-mint">
            {TRANSACTIONS.filter((t) => t.type === "investment").length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-fg-dim">{t("admin.transactions.typePayout")}</div>
          <div className="text-xl font-bold font-mono mt-1 text-amber">
            {TRANSACTIONS.filter((t) => t.type === "payout").length}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-fg-dim uppercase tracking-wide border-b border-white/[0.06]">
                <th className="text-left font-medium px-4 py-3">ID</th>
                <th className="text-left font-medium px-4 py-3">{t("common.name")}</th>
                <th className="text-left font-medium px-4 py-3">{t("admin.transactions.type")}</th>
                <th className="text-right font-medium px-4 py-3">{t("common.amount")}</th>
                <th className="text-left font-medium px-4 py-3">{t("admin.transactions.escrow")}</th>
                <th className="text-left font-medium px-4 py-3">{t("common.date")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {TRANSACTIONS.map((tx) => {
                const meta = typeMeta[tx.type];
                return (
                  <tr key={tx.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs text-fg-dim">#{tx.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{tx.projectName}</div>
                      <div className="text-xs text-fg-dim">{tx.userName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={meta.tone}>
                        <meta.icon size={10} /> {meta.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{formatMoney(tx.amount)}</td>
                    <td className="px-4 py-3">
                      {tx.escrow ? (
                        <Badge tone="indigo">{t("investor.deals.statusEscrow")}</Badge>
                      ) : (
                        <Badge tone="mint">{t("investor.deals.statusCompleted")}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-fg-muted">{formatDate(tx.date, locale)}</td>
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
