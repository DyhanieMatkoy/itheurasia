"use client";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AuthShell } from "../login/page";
import { useEffect, useRef, useState } from "react";
import { Mail, ShieldCheck, RefreshCw, Check } from "lucide-react";

export default function VerifyPage() {
  const t = useTranslations();
  const { pendingEmail, verifyCode, clearPendingRegistration, ready, protectedDemo, emailVerification, resendCode } = useAuth();
  const router = useRouter();

  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(60);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (secs <= 0) return;
    const t = setInterval(() => setSecs((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [secs]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  function setDigit(i: number, val: string) {
    if (!/^\d?$/.test(val)) return;
    setError(null);
    const next = [...digits];
    next[i] = val;
    setDigits(next);
    if (val && i < 5) inputs.current[i + 1]?.focus();
  }

  function onKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  }

  function onPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const txt = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (txt.length) {
      const arr = Array(6).fill("");
      for (let i = 0; i < txt.length; i++) arr[i] = txt[i];
      setDigits(arr);
      inputs.current[Math.min(txt.length, 5)]?.focus();
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const code = digits.join("");
    const r = await verifyCode(code);
    setBusy(false);
    if (!r.ok) {
      setError(r.error ?? "invalidCode");
      return;
    }
    setSuccess(true);
    setTimeout(() => router.push(`/app/${r.role}`), 800);
  }

  async function resend() {
    if (secs > 0 || busy) return;
    setBusy(true);
    const failure = await resendCode();
    setBusy(false);
    if (failure) { setError(failure); return; }
    setSecs(60);
    setDigits(Array(6).fill(""));
    setError(null);
    inputs.current[0]?.focus();
  }

  const email = pendingEmail ?? "your@email.com";

  return (
    <AuthShell>
      <Card className="p-4 sm:p-8 max-w-md mx-auto text-center">
        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-mint/20 to-indigo/20 flex items-center justify-center mx-auto mb-5">
          <Mail className="text-mint" size={24} />
        </div>

        <h1 className="text-2xl font-bold mb-1.5 font-[family-name:var(--font-display)]">
          {t("auth.verifyTitle")}
        </h1>
        <p className="text-sm text-fg-muted mb-6 [overflow-wrap:anywhere]">
          {t(emailVerification ? "auth.emailVerifyMessage" : "auth.demoVerifyMessage", {email})}
        </p>

        {ready && !pendingEmail && !success ? (
          <Link href="/register" className="text-sm text-mint underline">{t("auth.demoStartRegistration")}</Link>
        ) : success ? (
          <div className="py-8 animate-fade-in">
            <div className="h-16 w-16 rounded-full bg-mint/15 border border-mint/30 flex items-center justify-center mx-auto mb-4">
              <Check className="text-mint" size={28} />
            </div>
            <div className="text-sm text-fg-muted">{t("auth.demoVerifySuccess")}</div>
          </div>
        ) : (
          <form method="post" onSubmit={submit} className="space-y-5">
            <div className="flex gap-1 sm:gap-2 justify-center" onPaste={onPaste}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { inputs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  className="h-14 w-full min-w-0 max-w-12 rounded-xl bg-white/[0.04] border border-white/10 text-center text-2xl font-mono text-fg outline-none focus:border-mint/40 focus:bg-white/[0.06] focus:ring-2 focus:ring-mint/15 transition-all"
                />
              ))}
            </div>

            {error && (
              <div className="text-xs text-rose bg-rose/10 border border-rose/25 rounded-lg p-2.5">
                {t(`auth.${error}`)}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={!ready || busy}>
              {t("auth.verifyBtn")}
            </Button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-white/[0.06]">
          <button
            onClick={resend}
            disabled={secs > 0 || busy || !pendingEmail}
            className="text-xs text-fg-muted hover:text-fg disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw size={12} />
            {secs > 0 ? t("auth.resendIn", { sec: secs }) : t("auth.resend")}
          </button>
        </div>

        {!emailVerification && <div className="mt-4 flex items-center justify-center gap-2 text-xs text-fg-dim">
          <ShieldCheck size={12} className="text-mint" />
          <span>{t(protectedDemo ? "auth.protectedVerifyCode" : "auth.demoVerifyCode")}</span>
        </div>}
      </Card>

      <div className="mt-6 text-center">
        <button
          onClick={async () => {
            await clearPendingRegistration();
            router.push("/login");
          }}
          className="text-sm text-fg-muted hover:text-fg"
        >
          {t("auth.backToLogin")} →
        </button>
      </div>
    </AuthShell>
  );
}
