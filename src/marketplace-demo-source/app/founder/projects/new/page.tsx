"use client";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, Select } from "@/components/ui/input";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { INDUSTRIES, COUNTRIES } from "@/lib/data";
import { useState } from "react";
import { Check, ArrowLeft, ArrowRight, Upload, CheckCircle2 } from "lucide-react";
import { Industry } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, key: "step1" },
  { id: 2, key: "step2" },
  { id: 3, key: "step3" },
  { id: 4, key: "step4" },
  { id: 5, key: "step5" },
];

export default function NewProjectWizard() {
  const t = useTranslations();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [industry, setIndustry] = useState<Industry>("culture");
  const [country, setCountry] = useState("Kazakhstan");
  const [name, setName] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [longDesc, setLongDesc] = useState("");
  const [targetAmount, setTargetAmount] = useState(500_000);
  const [minTicket, setMinTicket] = useState(10_000);
  const [equity, setEquity] = useState(10);
  const [closeDate, setCloseDate] = useState("2026-06-30");

  const progressPct = ((step - 1) / 5) * 100;

  function submit() {
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto py-16 text-center animate-fade-in">
        <div className="h-16 w-16 rounded-full bg-mint/15 border border-mint/30 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="text-mint" size={32} />
        </div>
        <h1 className="text-xl font-bold mb-2">{t("founder.wizard.success")}</h1>
        <p className="text-sm text-fg-muted mb-6">
          Project "{name || "Untitled"}" submitted for moderation. Admin will review within 48 hours.
        </p>
        <div className="flex gap-2 justify-center">
          <Link href="/app/founder">
            <Button variant="primary" size="md">
              {t("founder.nav.projects")} →
            </Button>
          </Link>
          <Button variant="ghost" size="md" onClick={() => { setSubmitted(false); setStep(1); }}>
            {t("founder.wizard.title")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <Link href="/app/founder" className="inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg mb-3">
        <ArrowLeft size={12} /> {t("founder.nav.projects")}
      </Link>

      <h1 className="text-2xl font-bold font-[family-name:var(--font-display)] mb-1">
        {t("founder.wizard.title")}
      </h1>
      <p className="text-sm text-fg-muted mb-5">Step {step} of {STEPS.length}</p>

      {/* Progress steps */}
      <div className="flex items-center justify-between mb-6">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center flex-1 last:flex-none">
            <div
              className={cn(
                "h-8 w-8 rounded-full flex items-center justify-center text-xs font-mono shrink-0 transition-all",
                step > s.id
                  ? "bg-mint/15 border border-mint/30 text-mint"
                  : step === s.id
                  ? "bg-indigo/15 border border-indigo/30 text-indigo"
                  : "bg-white/[0.04] border border-white/[0.08] text-fg-dim"
              )}
            >
              {step > s.id ? <Check size={12} /> : s.id}
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn(
                "flex-1 h-px mx-2 transition-colors",
                step > s.id ? "bg-mint/40" : "bg-white/[0.08]"
              )} />
            )}
          </div>
        ))}
      </div>

      <Card className="p-5">
        {step === 1 && (
          <div className="space-y-4 animate-fade-in">
            <div>
              <Label>{t("founder.wizard.name")}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name" />
            </div>
            <div>
              <Label>{t("founder.wizard.industry")}</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {INDUSTRIES.map((ind) => (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => setIndustry(ind.id)}
                    className={cn(
                      "p-2.5 rounded-lg border text-left text-xs transition-all flex items-center gap-2",
                      industry === ind.id
                        ? "bg-white/[0.08] border-white/15 text-fg"
                        : "bg-white/[0.03] border-white/[0.06] text-fg-muted hover:bg-white/[0.05]"
                    )}
                  >
                    <IndustryIcon industry={ind.id} size={13} />
                    <span className="truncate">{t(`industries.${ind.id}`)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>{t("founder.wizard.country")}</Label>
              <Select value={country} onChange={(e) => setCountry(e.target.value)}>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>{t("founder.wizard.shortDesc")}</Label>
              <Textarea
                rows={2}
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="One-sentence description"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-fade-in">
            <div>
              <Label>{t("founder.wizard.longDesc")}</Label>
              <Textarea
                rows={6}
                value={longDesc}
                onChange={(e) => setLongDesc(e.target.value)}
                placeholder="Detailed pitch — problem, solution, market, business model, traction"
              />
            </div>
            <div>
              <Label>{t("founder.wizard.pitchDeck")}</Label>
              <Input defaultValue="https://example.com/deck.pdf" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-2 gap-3 animate-fade-in">
            <div className="col-span-2">
              <Label>{t("founder.wizard.targetAmount")}</Label>
              <Input
                type="number"
                value={targetAmount}
                onChange={(e) => setTargetAmount(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>{t("founder.wizard.minTicket")}</Label>
              <Input
                type="number"
                value={minTicket}
                onChange={(e) => setMinTicket(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>{t("founder.wizard.equityOffered")}</Label>
              <Input
                type="number"
                value={equity}
                onChange={(e) => setEquity(Number(e.target.value))}
              />
            </div>
            <div className="col-span-2">
              <Label>{t("founder.wizard.roundCloseDate")}</Label>
              <Input
                type="date"
                value={closeDate}
                onChange={(e) => setCloseDate(e.target.value)}
              />
            </div>
            <div className="col-span-2 p-3 rounded-lg bg-indigo/5 border border-indigo/15 text-xs text-fg-muted">
              Pre-money: ${((targetAmount * (100 - equity)) / equity / 1000).toFixed(0)}K · Post-money: ${((targetAmount * 100 / equity) / 1000).toFixed(0)}K
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3 animate-fade-in">
            <Label>{t("founder.wizard.uploadDocs")}</Label>
            <div className="border-2 border-dashed border-white/[0.1] rounded-xl p-8 text-center hover:border-mint/30 transition-colors cursor-pointer">
              <Upload className="mx-auto text-fg-muted mb-2" size={24} />
              <div className="text-sm text-fg-muted">Drag & drop files or click to upload</div>
              <div className="text-xs text-fg-dim mt-1">PDF, DOCX, XLSX · max 25MB</div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3 animate-fade-in">
            <h3 className="text-sm font-medium mb-2">{t("founder.wizard.reviewAndPublish")}</h3>
            <div className="space-y-2 text-sm">
              <ReviewRow label={t("founder.wizard.name")} value={name || "—"} />
              <ReviewRow label={t("founder.wizard.industry")} value={t(`industries.${industry}`)} />
              <ReviewRow label={t("founder.wizard.country")} value={country} />
              <ReviewRow label={t("founder.wizard.targetAmount")} value={`$${targetAmount.toLocaleString()}`} />
              <ReviewRow label={t("founder.wizard.minTicket")} value={`$${minTicket.toLocaleString()}`} />
              <ReviewRow label={t("founder.wizard.equityOffered")} value={`${equity}%`} />
              <ReviewRow label={t("founder.wizard.roundCloseDate")} value={closeDate} />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-white/[0.06] flex justify-between">
          <Button
            variant="ghost"
            size="md"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
          >
            ← {t("common.back")}
          </Button>
          {step < 5 ? (
            <Button
              variant="primary"
              size="md"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
            >
              {t("common.continue")} →
            </Button>
          ) : (
            <Button variant="primary" size="md" onClick={submit}>
              {t("founder.wizard.submit")} →
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between p-2.5 rounded-lg bg-white/[0.03]">
      <span className="text-fg-muted">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
