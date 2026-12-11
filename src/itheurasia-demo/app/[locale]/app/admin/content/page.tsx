"use client";
import { DemoPriceRules } from "@/components/demo-price-rules";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { INDUSTRIES, STAGES } from "@/lib/data";
import { useState } from "react";
import { Plus, Pencil, Trash2, Check } from "lucide-react";

const LOCALES = [
  { code: "ru", label: "Русский", completion: 100 },
  { code: "en", label: "English", completion: 100 },
  { code: "kk", label: "Қазақша", completion: 92 },
  { code: "zh", label: "中文", completion: 88 },
];

const FEES = [
  { name: "Investment commission", value: "3.5%", desc: "Per deal from investor side" },
  { name: "Listing fee", value: "$500", desc: "One-time per project" },
  { name: "Success fee", value: "2%", desc: "On completed round" },
  { name: "Payout fee", value: "1%", desc: "Per dividend payout" },
];

export default function ContentPage() {
  const t = useTranslations();
  const [tab, setTab] = useState("industries");

  const tabs = [
    { id: "industries", label: t("admin.content.industries") },
    { id: "stages", label: t("admin.content.stages") },
    { id: "fees", label: t("admin.content.fees") },
    { id: "localizations", label: t("admin.content.localizations") },
    { id: "demo-prices", label: t("demoMonetization.m089") },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
          {t("admin.content.title")}
        </h1>
        <p className="text-sm text-fg-muted mt-1">Manage platform dictionaries and content</p>
      </div>

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "demo-prices" && <DemoPriceRules />}
      {tab === "industries" && (
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
            <h3 className="text-sm font-medium">{t("admin.content.industries")}</h3>
            <Button variant="primary" size="sm">
              <Plus size={12} /> Add
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-fg-dim uppercase tracking-wide border-b border-white/[0.06]">
                  <th className="text-left font-medium px-4 py-3">{t("common.name")}</th>
                  <th className="text-left font-medium px-4 py-3">Color</th>
                  <th className="text-right font-medium px-4 py-3">{t("admin.users.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {INDUSTRIES.map((ind) => (
                  <tr key={ind.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="h-8 w-8 rounded-lg flex items-center justify-center"
                          style={{ background: `${ind.color}22`, color: ind.color }}
                        >
                          <IndustryIcon industry={ind.id} size={14} />
                        </div>
                        <div>
                          <div className="font-medium">{t(`industries.${ind.id}`)}</div>
                          <div className="text-xs text-fg-dim">{ind.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-4 w-4 rounded"
                          style={{ background: ind.color }}
                        />
                        <span className="text-xs font-mono text-fg-muted">{ind.color}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="h-7 w-7 rounded-md hover:bg-white/[0.06] flex items-center justify-center text-fg-dim hover:text-fg">
                          <Pencil size={12} />
                        </button>
                        <button className="h-7 w-7 rounded-md hover:bg-rose/10 flex items-center justify-center text-fg-dim hover:text-rose">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "stages" && (
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
            <h3 className="text-sm font-medium">{t("admin.content.stages")}</h3>
            <Button variant="primary" size="sm">
              <Plus size={12} /> Add
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-fg-dim uppercase tracking-wide border-b border-white/[0.06]">
                  <th className="text-left font-medium px-4 py-3">ID</th>
                  <th className="text-left font-medium px-4 py-3">RU</th>
                  <th className="text-left font-medium px-4 py-3">EN</th>
                  <th className="text-left font-medium px-4 py-3">KK</th>
                  <th className="text-left font-medium px-4 py-3">ZH</th>
                  <th className="text-right font-medium px-4 py-3">{t("admin.users.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {STAGES.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs">{s.id}</td>
                    <td className="px-4 py-3">{s.ru}</td>
                    <td className="px-4 py-3">{s.en}</td>
                    <td className="px-4 py-3">{s.kk}</td>
                    <td className="px-4 py-3">{s.zh}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="h-7 w-7 rounded-md hover:bg-white/[0.06] flex items-center justify-center text-fg-dim hover:text-fg">
                          <Pencil size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "fees" && (
        <Card className="p-5">
          <div className="space-y-3">
            {FEES.map((fee, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-4 rounded-lg bg-white/[0.03] border border-white/[0.06]"
              >
                <div>
                  <div className="text-sm font-medium">{fee.name}</div>
                  <div className="text-xs text-fg-dim mt-0.5">{fee.desc}</div>
                </div>
                <div className="flex items-center gap-3">
                  <Input defaultValue={fee.value} className="w-24 text-right" />
                  <Button variant="ghost" size="sm">
                    <Check size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "localizations" && (
        <Card className="p-5">
          <div className="space-y-3">
            {LOCALES.map((l) => (
              <div
                key={l.code}
                className="flex items-center justify-between p-4 rounded-lg bg-white/[0.03] border border-white/[0.06]"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-sm font-mono uppercase">
                    {l.code}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{l.label}</div>
                    <div className="text-xs text-fg-dim">{l.completion}% completed</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 w-48">
                  <div className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full ${l.completion === 100 ? "bg-mint" : l.completion > 90 ? "bg-indigo" : "bg-amber"}`}
                      style={{ width: `${l.completion}%` }}
                    />
                  </div>
                  <Badge tone={l.completion === 100 ? "mint" : l.completion > 90 ? "indigo" : "amber"}>
                    {l.completion}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
