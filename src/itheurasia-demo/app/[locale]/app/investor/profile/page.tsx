"use client";
import { Attachments } from "@/components/attachments";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth";
import { COUNTRIES } from "@/lib/data";
import { useState } from "react";
import {
  Check,
  User,
  FileText,
  Building,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, key: "step1", icon: User },
  { id: 2, key: "step2", icon: FileText },
  { id: 3, key: "step3", icon: Building },
  { id: 4, key: "step4", icon: ShieldCheck },
];

export default function ProfilePage() {
  const t = useTranslations();
  const { user } = useAuth();
  const [step, setStep] = useState(1);

  const progressPct = ((step - 1) / 4) * 100;

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
          {t("investor.kyc.title")}
        </h1>
        <p className="text-sm text-fg-muted mt-1">{user?.email}</p>
      </div>

      {/* KYC status banner */}
      <Card className="p-4 flex items-center gap-3">
        <Avatar src={user?.avatar} alt={user?.name ?? "User"} size={48} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium">{user?.name}</div>
          <div className="text-xs text-fg-dim flex items-center gap-1.5 mt-0.5">
            {t("attachments.status")}
          </div>
        </div>
        <Badge tone="mint">
          <ShieldCheck size={11} /> KYC
        </Badge>
      </Card>

      {/* Stepper */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium">{t("investor.kyc.progress")}</span>
          <span className="text-xs text-fg-muted font-mono">{Math.round(progressPct)}%</span>
        </div>
        <Progress value={progressPct} className="mb-5" />

        <div className="flex items-center justify-between mb-6">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center flex-1 last:flex-none">
              <button
                onClick={() => setStep(s.id)}

                className={cn(
                  "flex items-center gap-2 group disabled:cursor-default",
                )}
              >
                <div
                  className={cn(
                    "h-9 w-9 rounded-full flex items-center justify-center text-sm font-mono transition-all shrink-0",
                    step > s.id
                      ? "bg-mint/15 border border-mint/30 text-mint"
                      : step === s.id
                      ? "bg-indigo/15 border border-indigo/30 text-indigo"
                      : "bg-white/[0.04] border border-white/[0.08] text-fg-dim"
                  )}
                >
                  {step > s.id ? <Check size={14} /> : s.id}
                </div>
                <div className="hidden md:block text-xs">
                  <div className={cn(
                    "font-medium",
                    step === s.id ? "text-fg" : "text-fg-muted"
                  )}>
                    {t(`investor.kyc.${s.key}`)}
                  </div>
                </div>
              </button>
              {i < STEPS.length - 1 && (
                <div className={cn(
                  "flex-1 h-px mx-2 transition-colors",
                  step > s.id ? "bg-mint/40" : "bg-white/[0.08]"
                )} />
              )}
            </div>
          ))}
        </div>

        {/* Step content */}
        {step === 1 && (
          <div className="grid sm:grid-cols-2 gap-3 animate-fade-in">
            <p className="sm:col-span-2 text-sm text-fg-muted">{t("attachments.demoFields")}</p>
            <div>
              <Label>{t("investor.kyc.firstName")}</Label>
              <Input />
            </div>
            <div>
              <Label>{t("investor.kyc.lastName")}</Label>
              <Input />
            </div>
            <div>
              <Label>{t("investor.kyc.dob")}</Label>
              <Input type="date"  />
            </div>
            <div>
              <Label>{t("investor.kyc.country")}</Label>
              <Select defaultValue="">
                <option value="">—</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>{t("investor.kyc.taxId")}</Label>
              <Input />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3 animate-fade-in">
            <Label>{t("investor.kyc.passport")}</Label>
            <Attachments />
          </div>
        )}

        {step === 3 && (
          <div className="grid sm:grid-cols-2 gap-3 animate-fade-in">
            <p className="sm:col-span-2 text-sm text-fg-muted">{t("attachments.demoFields")}</p>
            <div className="sm:col-span-2">
              <Label>{t("investor.kyc.bankName")}</Label>
              <Input />
            </div>
            <div>
              <Label>{t("investor.kyc.bankAccount")}</Label>
              <Input />
            </div>
            <div>
              <Label>{t("investor.kyc.bankSwift")}</Label>
              <Input />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3 animate-fade-in">
            <div className="p-4 rounded-xl bg-mint/5 border border-mint/15 flex items-start gap-3">
              <ShieldCheck size={20} className="text-mint shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-medium">{t("attachments.status")}</div>
                <p className="text-xs text-fg-muted mt-1">
                  {t("attachments.notice")}
                </p>
              </div>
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
            {step < 4 ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
              >
                {t("common.continue")} →
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                onClick={() => setStep(2)}
              >
                {t("attachments.documents")}
              </Button>
            )}
          </div>
      </Card>
    </div>
  );
}
