"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Check } from "lucide-react";

export function LeadForm({ projectId, endpoint }: { projectId: string; endpoint: string }) {
  const t = useTranslations("pilot");
  const inFlight = useRef(false);
  const previous = useRef<{ key: string; requestId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      const fields = {
        projectId, name: String(form.get("name")).trim(),
        contact: String(form.get("contact")).trim(), message: String(form.get("message")).trim(),
        consent: form.get("consent") === "on", invite: String(form.get("invite")).trim(),
      };
      const key = JSON.stringify([fields.name, fields.contact, fields.message]);
      if (previous.current?.key !== key) previous.current = { key, requestId: crypto.randomUUID() };
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, requestId: previous.current.requestId }),
        signal: AbortSignal.timeout(15_000),
      });
      const result = await response.json();
      if (response.ok && typeof result.id === "string") setReceipt(result.id);
      else if (result.error === "invite") setError(t("wrongInvite"));
      else if (response.status === 400) setError(t("invalid"));
      else if (response.status === 429) setError(t("tooMany"));
      else if (response.status === 404) setError(t("missing"));
      else setError(t("tryAgain"));
    } catch {
      setError(t("tryAgain"));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="border border-rule bg-panel p-5 sm:p-7" aria-labelledby="lead-heading">
      <h2 id="lead-heading" className="text-2xl font-semibold tracking-tight">{t("lead")}</h2>
      {receipt ? (
        <div className="mt-5 flex items-start gap-3 bg-leaf p-4 text-pine" role="status">
          <Check size={18} className="mt-0.5 shrink-0" aria-hidden />
          <div className="min-w-0">
            {t("saved")} <span className="mt-1 block break-all font-mono text-xs">{receipt}</span>
          </div>
        </div>
      ) : (
        <form className="mt-5 grid gap-4" method="post" action={endpoint} onSubmit={submit}>
          <label className="grid gap-1.5 text-sm font-medium">{t("name")}<input className="field" name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
          <label className="grid gap-1.5 text-sm font-medium">{t("contact")}<input className="field" name="contact" autoCapitalize="none" required maxLength={150} /></label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("message")}
            <textarea name="message" rows={3} maxLength={1000} className="field resize-y" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">{t("invite")}<input className="field" name="invite" type="password" autoComplete="off" required maxLength={100} /></label>
          <label className="flex items-start gap-2.5 text-sm leading-snug text-muted">
            <input name="consent" className="mt-0.5 size-4 shrink-0 accent-pine" type="checkbox" required />
            {t("consent")}
          </label>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <button type="submit" className="action justify-between" disabled={busy}>
            {busy ? t("sending") : t("send")} <ArrowRight size={17} aria-hidden />
          </button>
        </form>
      )}
    </section>
  );
}
