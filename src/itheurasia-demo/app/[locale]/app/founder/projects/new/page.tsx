"use client";
import { Attachments } from "@/components/attachments";
import { useIndustries } from "@/lib/industries";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, Select } from "@/components/ui/input";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { COUNTRIES, STAGES, stageLabel } from "@/lib/data";
import { Suspense, useEffect, useState } from "react";
import { validateProjectFields, type ProjectTextField, type ProjectTextIssue } from "@/lib/validation";
import { useSearchParams } from "next/navigation";
import { Check, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Industry, ProjectStage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { canEdit, saveDemoProject, useDemoProjectStore, type RecordEntry } from "@/lib/demo-projects";
import { useLocale } from "next-intl";

const STEPS = [
  { id: 1, key: "step1" },
  { id: 2, key: "step2" },
  { id: 3, key: "step3" },
  { id: 4, key: "step4" },
  { id: 5, key: "step5" },
];

export default function NewProjectWizard() {
  return <Suspense fallback={null}><ProjectWizardRoute /></Suspense>;
}

function ProjectWizardRoute() {
  const search = useSearchParams();
  const id = search.get("project");
  const { user } = useAuth();
  const store = useDemoProjectStore();
  const entries = store.entries;
  const t = useTranslations();
  const entry = entries.find(({ project }) => project.id === id && project.founderId === user?.id);
  if (store.loading) return <p role="status">{t("projectStore.loading")}</p>;
  if (store.error) return <p role="alert">{t("projectStore.error")}</p>;
  if (id && (!entry || !canEdit(entry.project.status))) {
    return <p role="status">{t("common.noData")} <Link href="/app/founder">{t("founder.nav.projects")}</Link></p>;
  }
  return <ProjectWizard key={id ?? "new"} initial={entry} initialStep={search.get("step") === "4" ? 4 : 1} />;
}

function ProjectWizard({ initial, initialStep }: { initial?: RecordEntry; initialStep: number }) {
  const { industries, industryLabel, error: industryError, loading: industryLoading } = useIndustries();
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const project = initial?.project;
  const [revision] = useState(initial?.revision ?? null);
  const [step, setStep] = useState(initialStep);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [selectedIndustry, setIndustry] = useState<Industry>(project?.industry ?? "");
  const options = industries.filter(item => !item.archived || item.id === project?.industry);
  const industry = options.some(item => item.id === selectedIndustry) ? selectedIndustry : options[0]?.id ?? "";
  const [country, setCountry] = useState(project?.country ?? "Kazakhstan");
  const [stage, setStage] = useState<ProjectStage>(project?.stage ?? "idea");
  const [name, setName] = useState(project?.name ?? "");
  const [shortDesc, setShortDesc] = useState(project?.shortDesc.en ?? "");
  const [longDesc, setLongDesc] = useState(project?.longDesc.en ?? "");
  const [deck, setDeck] = useState(project?.pitchDeckUrl ?? "");
  const [targetAmount, setTargetAmount] = useState(project?.targetAmount ?? 500_000);
  const [minTicket, setMinTicket] = useState(project?.minTicket ?? 10_000);
  const [equity, setEquity] = useState(project?.equityOffered ?? 10);
  const [closeDate, setCloseDate] = useState(project?.roundCloseDate ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showTextErrors, setShowTextErrors] = useState(false);
  const [focusField, setFocusField] = useState<ProjectTextField | null>(null);
  const issues = showTextErrors ? validateProjectFields({name, shortDesc, longDesc, pitchDeckUrl: deck}) : [];
  const fields: Record<ProjectTextField, { id: string; step: number; label: string; min?: number; max?: number }> = {
    name: { id: "project-name", step: 1, label: t("founder.wizard.name"), min: 3, max: 120 },
    shortDesc: { id: "project-short", step: 1, label: t("founder.wizard.shortDesc"), min: 10, max: 200 },
    longDesc: { id: "project-long", step: 2, label: t("founder.wizard.longDesc"), min: 50, max: 5000 },
    pitchDeckUrl: { id: "project-deck", step: 2, label: t("founder.wizard.pitchDeck") },
  };
  function issueMessage(issue: ProjectTextIssue) {
    const field = fields[issue.field];
    return t(`projectValidation.${issue.error}`, { min: field.min ?? 0, max: field.max ?? 0 });
  }
  function issueFor(field: ProjectTextField) { return issues.find(issue => issue.field === field); }
  function goToField(field: ProjectTextField) { setStep(fields[field].step); setFocusField(field); }
  useEffect(() => {
    if (!focusField) return;
    const id = fields[focusField].id;
    const frame = requestAnimationFrame(() => { document.getElementById(id)?.focus(); setFocusField(null); });
    return () => cancelAnimationFrame(frame);
  }, [focusField, step]);

  async function save(submit: boolean) {
    if (!user || busy || industryLoading || industryError || !industry) return;
    setError("");
    if (submit) {
      setShowTextErrors(true);
      if (validateProjectFields({name, shortDesc, longDesc, pitchDeckUrl: deck}).length) return;
    } else setShowTextErrors(false);
    setBusy(true);
    try {
      const id = project?.id ?? crypto.randomUUID();
      await saveDemoProject(user, id, revision, {
        name, industry, country, stage, shortDesc, longDesc, pitchDeckUrl: deck,
        targetAmount, minTicket, equityOffered: equity, roundCloseDate: closeDate,
      }, submit);
      if (!submit && !project && step === 4) router.push(`/app/founder/projects/new?project=${id}&step=4`);
      else if (submit && !project) setSubmitted(id);
      else router.push(`/app/founder/projects/${id}`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      const errors = ["conflict", "invalidName", "invalidText", "invalidAmounts", "invalidEquity", "invalidDate"];
      if (message === "invalidText") setShowTextErrors(true);
      setError(errors.includes(message) ? message : "saveError");
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto py-16 text-center animate-fade-in">
        <div className="h-16 w-16 rounded-full bg-mint/15 border border-mint/30 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="text-mint" size={32} />
        </div>
        <h1 className="text-xl font-bold mb-2">{t("founder.wizard.success")}</h1>
        <p className="text-sm text-fg-muted mb-6">
          {t("workflow.submitted", { name })}
        </p>
        <div className="flex gap-2 justify-center">
          <Link href={`/app/founder/projects/${submitted}`}>
            <Button variant="primary" size="md">
              {t("workflow.openProject")} →
            </Button>
          </Link>
          <Link href="/app/founder">{t("founder.nav.projects")}</Link>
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
      <p className="text-sm text-fg-muted mb-5">{t(`founder.wizard.step${step}`)} · {step}/{STEPS.length}</p>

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
              <Label htmlFor="project-name">{t("founder.wizard.name")}</Label>
              <Input id="project-name" aria-invalid={Boolean(issueFor("name"))} aria-describedby={issueFor("name") ? "project-name-error" : undefined} value={name} onChange={(e) => setName(e.target.value)} />
              {issueFor("name") && <p id="project-name-error" className="text-sm text-rose">{issueMessage(issueFor("name")!)}</p>}
            </div>
            <div>
              <Label htmlFor="project-stage">{t("common.stage")}</Label>
              <Select id="project-stage" value={stage} onChange={(e) => setStage(e.target.value as ProjectStage)}>
                {STAGES.map(({ id }) => <option key={id} value={id}>{stageLabel(id, locale)}</option>)}
              </Select>
            </div>
            <div>
              <Label>{t("founder.wizard.industry")}</Label>
              {industryError && <p role="alert">{t("industryManagement.unavailable")}</p>}
              {!industryLoading && !industryError && !options.length && <p role="alert">{t("industryManagement.noIndustries")}</p>}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {options.map((ind) => (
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
                    <span className="truncate">{industryLabel(ind.id)}</span>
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
              <Label htmlFor="project-short">{t("founder.wizard.shortDesc")}</Label>
              <Textarea
                id="project-short"
                aria-invalid={Boolean(issueFor("shortDesc"))}
                aria-describedby={issueFor("shortDesc") ? "project-short-error" : undefined}
                rows={2}
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="One-sentence description"
              />
              {issueFor("shortDesc") && <p id="project-short-error" className="text-sm text-rose">{issueMessage(issueFor("shortDesc")!)}</p>}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-fade-in">
            <div>
              <Label htmlFor="project-long">{t("founder.wizard.longDesc")}</Label>
              <Textarea
                id="project-long"
                aria-invalid={Boolean(issueFor("longDesc"))}
                aria-describedby={issueFor("longDesc") ? "project-long-error" : undefined}
                rows={6}
                value={longDesc}
                onChange={(e) => setLongDesc(e.target.value)}
                placeholder="Detailed pitch — problem, solution, market, business model, traction"
              />
              {issueFor("longDesc") && <p id="project-long-error" className="text-sm text-rose">{issueMessage(issueFor("longDesc")!)}</p>}
            </div>
            <div>
              <Label htmlFor="project-deck">{t("founder.wizard.pitchDeck")}</Label>
              <Input id="project-deck" type="url" aria-invalid={Boolean(issueFor("pitchDeckUrl"))} aria-describedby={issueFor("pitchDeckUrl") ? "project-deck-error" : undefined} value={deck} onChange={(e) => setDeck(e.target.value)} />
              {issueFor("pitchDeckUrl") && <p id="project-deck-error" className="text-sm text-rose">{issueMessage(issueFor("pitchDeckUrl")!)}</p>}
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
              <Label htmlFor="project-close">{t("founder.wizard.roundCloseDate")}</Label>
              <Input
                id="project-close"
                type="date"
                value={closeDate}
                onChange={(e) => setCloseDate(e.target.value)}
              />
            </div>
            {equity > 0 && <div className="col-span-2 p-3 rounded-lg bg-indigo/5 border border-indigo/15 text-xs text-fg-muted">
              Pre-money: ${((targetAmount * (100 - equity)) / equity / 1000).toFixed(0)}K · Post-money: ${((targetAmount * 100 / equity) / 1000).toFixed(0)}K
            </div>}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3 animate-fade-in">
            <Label>{t("founder.wizard.uploadDocs")}</Label>
            {project ? <Attachments projectId={project.id} /> : <p className="text-sm text-fg-muted">{t("attachments.saveFirst")}</p>}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3 animate-fade-in">
            <h3 className="text-sm font-medium mb-2">{t("founder.wizard.reviewAndPublish")}</h3>
            <div className="space-y-2 text-sm">
              <ReviewRow label={t("founder.wizard.name")} value={name || "—"} />
              <ReviewRow label={t("founder.wizard.industry")} value={industryLabel(industry)} />
              <ReviewRow label={t("founder.wizard.country")} value={country} />
              <ReviewRow label={t("common.stage")} value={stageLabel(stage, locale)} />
              <ReviewRow label={t("founder.wizard.targetAmount")} value={`$${targetAmount.toLocaleString()}`} />
              <ReviewRow label={t("founder.wizard.minTicket")} value={`$${minTicket.toLocaleString()}`} />
              <ReviewRow label={t("founder.wizard.equityOffered")} value={`${equity}%`} />
              <ReviewRow label={t("founder.wizard.roundCloseDate")} value={closeDate} />
            </div>
          </div>
        )}

        {/* Footer */}
        {issues.length > 0 && <div role="alert" className="mt-4 text-sm text-rose">
          <p>{t("projectValidation.summary")}</p>
          <ul className="list-disc pl-5 space-y-1">
            {issues.map(issue => <li key={issue.field}><a href={`#${fields[issue.field].id}`} className="underline" onClick={event => {event.preventDefault(); goToField(issue.field);}}>{fields[issue.field].label}: {issueMessage(issue)}</a></li>)}
          </ul>
        </div>}
        {error && error !== "invalidText" && <p role="alert" className="mt-4 text-sm text-rose">{t(`workflow.${error}`)}</p>}
        <div className="mt-5 pt-4 border-t border-white/[0.06] flex flex-wrap gap-2 justify-between">
          <Button
            variant="ghost"
            size="md"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
          >
            ← {t("common.back")}
          </Button>
          <Button variant="outline" size="md" onClick={() => void save(false)} disabled={busy || industryLoading || industryError || !industry}>
            {t("workflow.saveDraft")}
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
            <Button variant="primary" size="md" onClick={() => void save(true)} disabled={busy || industryLoading || industryError || !industry}>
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
