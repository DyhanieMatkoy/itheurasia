"use client";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { DEMO_USERS } from "@/lib/data";
import { Role } from "@/lib/types";
import { useState } from "react";
import {
  Mail,
  Lock,
  ArrowRight,
  ChevronLeft,
  User,
  Briefcase,
  Settings,
  Info,
} from "lucide-react";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
    </svg>
  );
}

export default function LoginPage() {
  const t = useTranslations();
  const { loginEmail, loginGoogle, loginAs, protectedDemo } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const r = await loginEmail(email, password);
      if (!r.ok) setError(r.error);
      else router.push(`/app/${r.role}`);
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin(role: Role) {
    if (busy) return; setBusy(true); setError(null);
    try { const result = await loginAs(role); if (result.ok) router.push(`/app/${result.role}`); else setError(result.error); }
    finally { setBusy(false); }
  }

  async function google() {
    if (busy) return; setBusy(true); setError(null);
    try { const result = await loginGoogle(); if (result.ok) router.push(`/app/${result.role}`); else setError(result.error); }
    finally { setBusy(false); }
  }

  const demos: { role: Role; label: string; icon: typeof User }[] = [
    { role: "investor", label: t("auth.loginInvestor"), icon: User },
    { role: "founder", label: t("auth.loginFounder"), icon: Briefcase },
    { role: "admin", label: t("auth.loginAdmin"), icon: Settings },
  ];

  return (
    <AuthShell>
      <div className="grid lg:grid-cols-[1fr_1fr] gap-6">
        {/* Left: Google + email form */}
        <Card className="p-6">
          <h1 className="text-2xl font-bold mb-1.5 font-[family-name:var(--font-display)]">
            {t("auth.loginTitle")}
          </h1>
          <p className="text-sm text-fg-muted mb-6">{t("auth.loginSubtitle")}</p>

          <Button variant="secondary" size="lg" className="w-full" onClick={google}>
            <GoogleIcon />
            {t("auth.google")}
          </Button>

          <div className="relative my-5">
            <div className="h-px bg-white/[0.08]" />
            <span className="absolute left-1/2 -translate-x-1/2 -top-2.5 px-3 text-xs text-fg-dim bg-bg">
              {t("auth.or")}
            </span>
          </div>

          <form method="post" onSubmit={submit} className="space-y-4">
            <div>
              <Label>{t("auth.email")}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={16} />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                  className="pl-9"
                />
              </div>
            </div>
            <div>
              <Label>{t("auth.password")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={16} />
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("auth.passwordPlaceholder")}
                  className="pl-9"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose bg-rose/10 border border-rose/25 rounded-lg p-2.5">
                {t(`auth.${error}`)}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
              {t("nav.login")} <ArrowRight size={16} />
            </Button>
          </form>

          <div className="mt-5 text-xs text-fg-dim flex items-start gap-2">
            <Info size={12} className="mt-0.5 shrink-0" />
            <span>{t("auth.googleMockNote")}</span>
          </div>
        </Card>

        {/* Right: demo accounts */}
        <Card className="p-6">
          <div className="text-sm font-medium text-fg-muted mb-1">
            {t("auth.demoAccounts")}
          </div>
          <p className="text-xs text-fg-dim mb-5">
            {t(protectedDemo ? "auth.protectedLoginHelp" : "auth.demoLoginHelp")}<br />{t("auth.demoAccountNote")}
          </p>

          <div className="space-y-3">
            {demos.filter((d) => !protectedDemo || d.role !== "admin").map((d) => {
              const u = DEMO_USERS.find((x) => x.role === d.role)!;
              return (
                <button
                  key={d.role}
                  onClick={() => demoLogin(d.role)}
                  className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.06] hover:border-white/15 transition-all text-left group"
                >
                  <img
                    src={u.avatar}
                    alt={u.name}
                    className="h-10 w-10 rounded-full bg-white/[0.05]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{u.name}</div>
                    <div className="text-xs text-fg-dim truncate">{u.email}</div>
                  </div>
                  <div className="text-xs px-2 py-0.5 rounded-full bg-mint/10 text-mint border border-mint/20">
                    {t(`roles.${d.role}`)}
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-fg-dim group-hover:text-mint transition-colors"
                  />
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="mt-6 text-center">
        <Link href="/register" className="text-sm text-fg-muted hover:text-fg">
          {t("auth.noAccount")} →
        </Link>
      </div>
    </AuthShell>
  );
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-6 h-16 flex items-center justify-between border-b border-white/[0.06]">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-mint to-indigo flex items-center justify-center text-[#0a0f1f] font-bold text-lg">
            Э
          </div>
          <div className="text-sm font-semibold">{t("brand.name")}</div>
        </Link>
        <div className="flex items-center gap-3">
          <LanguageSwitcher compact />
          <Link href="/" className="text-xs text-fg-muted hover:text-fg flex items-center gap-1">
            <ChevronLeft size={14} /> {t("nav.home")}
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-4xl animate-fade-in">{children}</div>
      </div>
    </div>
  );
}
