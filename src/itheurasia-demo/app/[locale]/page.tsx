"use client";
import { useIndustries } from "@/lib/industries";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { PROJECTS } from "@/lib/data";
import { formatMoney } from "@/lib/utils";
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Layers,
  TrendingUp,
  Users,
  Building,
  Globe2,
  Handshake,
  ChevronRight,
} from "lucide-react";

export default function LandingPage() {
  const t = useTranslations();
  const { activeIndustries, industryLabel } = useIndustries();
  const { user } = useAuth();

  const stats = [
    { label: t("landing.statsProjects"), value: "248", icon: Layers },
    { label: t("landing.statsInvestors"), value: "1 940", icon: Users },
    { label: t("landing.statsCapital"), value: formatMoney(47800000, { compact: true }), icon: TrendingUp },
    { label: t("landing.statsCountries"), value: "12", icon: Globe2 },
  ];

  const steps = [
    { icon: ShieldCheck, title: t("landing.step1Title"), desc: t("landing.step1Desc") },
    { icon: Handshake, title: t("landing.step2Title"), desc: t("landing.step2Desc") },
    { icon: Building, title: t("landing.step3Title"), desc: t("landing.step3Desc") },
    { icon: TrendingUp, title: t("landing.step4Title"), desc: t("landing.step4Desc") },
  ];

  const featuredProjects = PROJECTS.filter((p) => p.status === "active").slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-bg/70 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-mint to-indigo flex items-center justify-center text-[#0a0f1f] font-bold text-lg">
              Э
            </div>
            <div className="hidden sm:block">
              <div className="text-sm font-semibold text-fg leading-tight">
                {t("brand.name")}
              </div>
              <div className="text-[10px] text-fg-dim leading-tight">
                {t("brand.tagline")}
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {[
              { href: "/", label: t("nav.home") },
              { href: "/app/investor/catalog", label: t("nav.projects") },
              { href: "#industries", label: t("landing.industriesTitle") },
              { href: "#how", label: t("landing.howTitle") },
            ].map((i) => (
              <Link
                key={i.label}
                href={i.href}
                className="px-3 py-2 rounded-lg text-sm text-fg-muted hover:text-fg hover:bg-white/[0.04] transition-colors"
              >
                {i.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            {user ? (
              <Link href={`/app/${user.role}`}>
                <Button variant="primary" size="sm">
                  {t("nav.dashboard")}
                  <ArrowRight size={14} />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    {t("nav.login")}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    {t("nav.register")}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 pt-20 pb-12 lg:pt-28">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
            <div className="animate-fade-in">
              <Badge tone="mint" className="mb-5">
                <Sparkles size={12} /> {t("landing.heroBadge")}
              </Badge>
              <h1 className="font-[family-name:var(--font-display)] text-5xl lg:text-6xl font-bold leading-[1.05] tracking-tight">
                <span className="gradient-text">{t("landing.heroTitle")}</span>
              </h1>
              <p className="mt-6 text-lg text-fg-muted max-w-xl leading-relaxed">
                {t("landing.heroSubtitle")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register?role=investor">
                  <Button variant="primary" size="lg">
                    {t("landing.ctaInvestor")} <ArrowRight size={16} />
                  </Button>
                </Link>
                <Link href="/register?role=founder">
                  <Button variant="secondary" size="lg">
                    {t("landing.ctaFounder")}
                  </Button>
                </Link>
              </div>

              {/* Stats */}
              <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {stats.map((s) => (
                  <Card key={s.label} className="p-4" hover>
                    <s.icon className="text-mint mb-2" size={18} />
                    <div className="text-2xl font-bold text-fg font-[family-name:var(--font-mono)]">
                      {s.value}
                    </div>
                    <div className="text-xs text-fg-dim mt-1">{s.label}</div>
                  </Card>
                ))}
              </div>
            </div>

            {/* Bento preview */}
            <div className="hidden lg:grid grid-cols-3 gap-3 auto-rows-[140px]">
              <Card className="col-span-2 row-span-2 p-6 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute inset-0 opacity-30 bg-gradient-to-br from-mint/30 to-indigo/10" />
                <div className="relative">
                  <Badge tone="indigo">
                    <Layers size={12} /> Featured
                  </Badge>
                  <div className="mt-4 text-xl font-semibold">{featuredProjects[0]?.name}</div>
                  <div className="text-sm text-fg-muted mt-1">
                    {featuredProjects[0]?.shortDesc.ru}
                  </div>
                </div>
                <div className="relative">
                  <div className="flex justify-between text-xs text-fg-muted mb-1.5">
                    <span>{t("common.raised")}</span>
                    <span className="text-fg font-mono">
                      {formatMoney(featuredProjects[0]?.raisedAmount ?? 0, { compact: true })}
                    </span>
                  </div>
                  <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-mint to-indigo"
                      style={{
                        width: `${Math.min(100, ((featuredProjects[0]?.raisedAmount ?? 0) / (featuredProjects[0]?.targetAmount ?? 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </Card>
              <Card className="p-4 flex flex-col justify-between">
                <Globe2 className="text-indigo" size={18} />
                <div>
                  <div className="text-xl font-bold font-mono">12</div>
                  <div className="text-[10px] text-fg-dim">стран ЕАЭС + Азия</div>
                </div>
              </Card>
              <Card className="p-4 flex flex-col justify-between">
                <ShieldCheck className="text-mint" size={18} />
                <div>
                  <div className="text-xl font-bold font-mono">KYC</div>
                  <div className="text-[10px] text-fg-dim">верификация</div>
                </div>
              </Card>
              <Card className="col-span-3 p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-fg-muted">Активные отрасли</div>
                  <div className="text-sm font-medium mt-0.5">9 направлений</div>
                </div>
                <div className="flex -space-x-2">
                  {activeIndustries.map((ind) => (
                    <div
                      key={ind.id}
                      className="h-7 w-7 rounded-full flex items-center justify-center border border-bg"
                      style={{ background: `${ind.color}22`, color: ind.color }}
                    >
                      <IndustryIcon industry={ind.id} size={13} />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Industries */}
      <section id="industries" className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="font-[family-name:var(--font-display)] text-3xl lg:text-4xl font-bold">
            {t("landing.industriesTitle")}
          </h2>
          <p className="mt-3 text-fg-muted">{t("landing.industriesSubtitle")}</p>
        </div>

        <div className="bento">
          {activeIndustries.map((ind, i) => (
            <Card
              key={ind.id}
              hover
              className={`p-5 col-span-12 sm:col-span-6 lg:col-span-4 min-h-[160px] flex flex-col justify-between cursor-pointer`}
            >
              <div>
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center mb-3"
                  style={{ background: `${ind.color}1f`, color: ind.color }}
                >
                  <IndustryIcon industry={ind.id} size={20} />
                </div>
                <div className="text-lg font-semibold">{industryLabel(ind.id)}</div>
                <p className="text-sm text-fg-muted mt-1.5 leading-relaxed">
                  {t.has(`industriesDesc.${ind.id}`) ? t(`industriesDesc.${ind.id}`) : null}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-fg-dim">
                <TrendingUp size={12} />
                <span>
                  {PROJECTS.filter((p) => p.industry === ind.id && p.status === "active").length}{" "}
                  {t("landing.statsProjects").toLowerCase()}
                </span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="font-[family-name:var(--font-display)] text-3xl lg:text-4xl font-bold">
            {t("landing.howTitle")}
          </h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((s, i) => (
            <Card key={i} className="p-6" hover>
              <div className="flex items-center justify-between mb-4">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-mint/20 to-indigo/20 flex items-center justify-center">
                  <s.icon className="text-mint" size={18} />
                </div>
                <span className="text-3xl font-bold text-white/[0.08] font-mono">
                  0{i + 1}
                </span>
              </div>
              <div className="font-semibold">{s.title}</div>
              <p className="text-sm text-fg-muted mt-1.5">{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured projects */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold">
              {t("nav.projects")}
            </h2>
            <p className="text-fg-muted mt-2 text-sm">{t("investor.catalog.subtitle")}</p>
          </div>
          <Link href="/app/investor/catalog">
            <Button variant="ghost" size="sm">
              {t("common.view")} <ChevronRight size={14} />
            </Button>
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {featuredProjects.map((p) => (
            <Link key={p.id} href={`/app/investor/projects/${p.id}`}>
              <Card hover className="overflow-hidden h-full">
                <div className="h-32 bg-white/[0.04] relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.cover} alt={p.name} className="w-full h-full object-cover opacity-60" />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg to-transparent" />
                  <div className="absolute top-3 left-3">
                    <Badge tone={p.industry as any}>
                      <IndustryIcon industry={p.industry} size={11} />
                      {industryLabel(p.industry)}
                    </Badge>
                  </div>
                </div>
                <div className="p-4">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-fg-muted mt-1 line-clamp-2">
                    {p.shortDesc.ru}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-fg-muted">
                      {t("common.raised")}:{" "}
                      <span className="text-fg font-mono">
                        {formatMoney(p.raisedAmount, { compact: true })}
                      </span>
                    </span>
                    <span className="text-fg-muted">
                      {p.investorsCount} {t("common.investors").toLowerCase()}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-mint to-indigo flex items-center justify-center text-[#0a0f1f] font-bold">
                  Э
                </div>
                <div className="text-sm font-semibold">{t("brand.name")}</div>
              </div>
              <p className="text-xs text-fg-dim">{t("brand.tagline")}</p>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-fg-dim mb-3">
                {t("landing.footerAbout")}
              </div>
              <div className="space-y-1.5 text-sm">
                <Link href="/" className="block text-fg-muted hover:text-fg">{t("nav.home")}</Link>
                <Link href="/app/investor/catalog" className="block text-fg-muted hover:text-fg">{t("nav.projects")}</Link>
                <Link href="/register" className="block text-fg-muted hover:text-fg">{t("nav.forInvestors")}</Link>
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-fg-dim mb-3">
                {t("landing.footerLegal")}
              </div>
              <div className="space-y-1.5 text-sm text-fg-muted">
                <div>Terms of Service</div>
                <div>Privacy Policy</div>
                <div>Risk disclosure</div>
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-fg-dim mb-3">
                {t("landing.footerContact")}
              </div>
              <div className="space-y-1.5 text-sm text-fg-muted">
                <div>hello@eurasia.io</div>
                <div>+7 800 200-00-00</div>
                <div>Astana · Moscow · Shanghai</div>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/[0.06] text-xs text-fg-dim text-center">
            © 2026 {t("brand.full")}. {t("landing.footerRights")}.
          </div>
        </div>
      </footer>
    </div>
  );
}
