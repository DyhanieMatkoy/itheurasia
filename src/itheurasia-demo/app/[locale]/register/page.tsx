"use client";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { GoogleAuth } from "@/components/google-auth";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { AuthShell } from "../login/page";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { validateRegistration } from "@/lib/validation";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ChevronLeft,
  User as UserIcon,
  Briefcase,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";

export default function RegisterPage() {
  return <Suspense fallback={<AuthShell><div aria-busy="true" /></AuthShell>}><RegisterForm /></Suspense>;
}

function RegisterForm() {
  const t = useTranslations();
  const { register, protectedDemo, emailVerification } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const search = useSearchParams();
  const [role, setRole] = useState<"investor" | "founder">(search.get("role") === "founder" ? "founder" : "investor");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);

    // Pre-launch cleanup: validate against forbidden links, disposable
    // email domains, weak passwords, etc. BEFORE the personal account is
    // created. See lib/validation.ts for the rules and how to extend them.
    const v = validateRegistration({ name, email, password, confirm, role });
    if (!v.ok) {
      setError(v.error ?? "invalidCreds");
      return;
    }

    setBusy(true);
    try {
      const r = await register(name, email, password, confirm, role);
      if (!r.ok) setError(r.error ?? "accountExists");
      else router.push("/verify");
    } finally {
      setBusy(false);
    }
  }

  const roleOptions: { value: "investor" | "founder"; label: string; icon: typeof UserIcon; desc: string }[] = [
    {
      value: "investor",
      label: t("roles.investor"),
      icon: UserIcon,
      desc: t("landing.ctaInvestor"),
    },
    {
      value: "founder",
      label: t("roles.founder"),
      icon: Briefcase,
      desc: t("landing.ctaFounder"),
    },
  ];

  return (
    <AuthShell>
      <Card className="p-6 max-w-xl mx-auto">
        <h1 className="text-2xl font-bold mb-1.5 font-[family-name:var(--font-display)]">
          {t("auth.registerTitle")}
        </h1>
        <p className="text-sm text-fg-muted mb-6">{t("auth.registerSubtitle")}</p>

        <div className="mb-5">
          <Label>{t("auth.role")}</Label>
          <div className="grid grid-cols-2 gap-2">
            {roleOptions.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={role === r.value}
                onClick={() => setRole(r.value)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  role === r.value
                    ? "bg-mint/10 border-mint/40 text-fg"
                    : "bg-white/[0.03] border-white/[0.08] text-fg-muted hover:bg-white/[0.06]"
                }`}
              >
                <r.icon
                  size={16}
                  className={role === r.value ? "text-mint" : "text-fg-muted"}
                />
                <div className="text-sm font-medium mt-1.5">{r.label}</div>
                <div className="text-[10px] text-fg-dim mt-0.5">{r.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5"><GoogleAuth registrationRole={role} /></div>

        <form method="post" onSubmit={submit} className="space-y-4">
          <div>
            <Label>{t("auth.name")}</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={16} />
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("auth.namePlaceholder")}
                className="pl-9"
              />
            </div>
          </div>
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
          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <Label>{t("auth.confirmPassword")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={16} />
                <Input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder={t("auth.confirmPlaceholder")}
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="text-xs text-rose bg-rose/10 border border-rose/25 rounded-lg p-2.5 flex items-start gap-2">
              <ShieldAlert size={14} className="text-rose mt-0.5 shrink-0" />
              <span>{t(`auth.${error}`)}</span>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
            {t("nav.register")} <ArrowRight size={16} />
          </Button>
        </form>

        <div className="mt-5 p-3 rounded-lg bg-mint/5 border border-mint/15">
          <div className="flex items-center gap-2 text-xs font-medium text-mint mb-1">
            <ShieldCheck size={13} />
            {t("auth.preLaunchChecklist")}
          </div>
          <ul className="text-[11px] text-fg-dim space-y-0.5 ml-5 list-disc">
            <li>Disposable email domains blocked (mailinator, tempmail, 10minutemail, …)</li>
            <li>Role-based emails (info@, admin@, support@) rejected</li>
            <li>No URLs / links allowed in name field</li>
            <li>Prohibited content filter (gambling, phishing, banned terms)</li>
            <li>Password: ≥ 8 chars, letters + digits, not trivial</li>
          </ul>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-fg-dim">
          <ShieldCheck size={14} className="text-mint" />
          <span>{t(emailVerification ? "auth.emailVerifyHint" : protectedDemo ? "auth.protectedVerifyCode" : "auth.demoVerifyCode")}</span>
        </div>
      </Card>

      <div className="mt-6 text-center">
        <Link href="/login" className="text-sm text-fg-muted hover:text-fg">
          {t("auth.haveAccount")} →
        </Link>
      </div>
    </AuthShell>
  );
}
