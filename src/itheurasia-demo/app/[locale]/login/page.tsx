"use client";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { GoogleAuth } from "@/components/google-auth";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { ThemeSwitcher } from "@/components/theme-switcher";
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
} from "lucide-react";


export default function LoginPage() {
  const t = useTranslations();
  const { loginEmail, loginAs, protectedDemo } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function afterLogin(role: Role) {
    const params = new URLSearchParams(window.location.search);
    if (role === "investor" && params.get("catalog") === "1") {
      const industry = params.get("industry");
      router.replace({ pathname: "/app/investor/catalog", query: industry ? { industry } : {} });
      return;
    }
    router.push(`/app/${role}`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const r = await loginEmail(email, password);
      if (!r.ok) setError(r.error);
      else afterLogin(r.role);
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin(role: Role) {
    if (busy) return; setBusy(true); setError(null);
    try { const result = await loginAs(role); if (result.ok) afterLogin(result.role); else setError(result.error); }
    finally { setBusy(false); }
  }


  const demos: { role: Role; label: string; icon: typeof User }[] = [
    { role: "investor", label: t("auth.loginInvestor"), icon: User },
    { role: "founder", label: t("auth.loginFounder"), icon: Briefcase },
    { role: "admin", label: t("auth.loginAdmin"), icon: Settings },
  ];

  return (
    <AuthShell>
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6">
        {/* Left: Google + email form */}
        <Card className="min-w-0 p-4 sm:p-6">
          <h1 className="text-2xl font-bold mb-1.5 font-[family-name:var(--font-display)]">
            {t("auth.loginTitle")}
          </h1>
          <p className="text-sm text-fg-muted mb-6">{t("auth.loginSubtitle")}</p>

          <GoogleAuth />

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

        </Card>

        {/* Right: demo accounts */}
        <Card className="min-w-0 p-4 sm:p-6">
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
      <header className="px-4 sm:px-6 min-h-16 py-2 flex flex-wrap gap-2 items-center justify-between border-b border-white/[0.06]">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-mint to-indigo flex items-center justify-center text-[#0a0f1f] font-bold text-lg">
            Э
          </div>
          <div className="hidden sm:block text-sm font-semibold">{t("brand.name")}</div>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeSwitcher />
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
