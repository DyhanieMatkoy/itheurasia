"use client";
import { useState, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

const errors = ["googleCancelled", "googleLinkRequired", "googleEmailMismatch", "googleAccountConflict", "googleRegistrationRequired", "googleEmailUnsupported", "googleProfileInvalid", "googleFailed"];
export function GoogleAuth({ registrationRole }: { registrationRole?: "investor" | "founder" }) {
  const { user, ready, googleEnabled } = useAuth();
  const t = useTranslations("auth"), locale = useLocale();
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("googleError");
    if (value) {
      setError(errors.includes(value) ? value : "googleFailed");
      const url = new URL(window.location.href); url.searchParams.delete("googleError");
      window.history.replaceState(null, "", url);
    }
  }, []);
  async function begin() {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/auth/google/start`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent: user ? "link" : registrationRole ? "register" : "login", role: registrationRole || "investor", locale }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      window.location.assign(data.url);
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setError([...errors, "googleUnavailable", "googleSignOutFirst"].includes(message) ? message : "googleFailed"); setBusy(false);
    }
  }
  return <div className="space-y-2">
    <Button type="button" variant="secondary" size="lg" className="w-full" disabled={!ready || !googleEnabled || busy || user?.role === "admin"} onClick={begin}>
      {t(user ? "googleLink" : registrationRole ? "googleRegister" : "google")}
    </Button>
    <p className="text-xs text-fg-dim">{t(googleEnabled ? user ? "googleLinkHelp" : "googleHelp" : "googleUnavailable")}</p>
    {error && <p role="alert" className="text-xs text-rose">{t(error)}</p>}
  </div>;
}
