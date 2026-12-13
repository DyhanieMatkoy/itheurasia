"use client";
import { useIndustries } from "@/lib/industries";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth";
import {
  useMonetization,
  addRule,
  disableRule,
  type Rule,
  useServerCatalog,
} from "@/lib/demo-monetization";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
const style = "block w-full p-2 rounded bg-bg-2 border border-border-strong";
export function DemoPriceRules() {
  const { activeIndustries, industryLabel, error: industryError, loading: industryLoading } = useIndustries();
  const m = useTranslations("demoMonetization");
  const { user } = useAuth();
  const t = useTranslations();
  const data = useMonetization();
  const catalog = useServerCatalog();
  const projects = catalog.projects;
  const [scope, setScope] = useState<Rule["scope"]>("catalog");
  const [target, setTarget] = useState("");
  const [rubles, setRubles] = useState("");
  const [from, setFrom] = useState(new Date().toISOString().slice(0, 10));
  const [to, setTo] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user || busy) return;
    setBusy(true);
    try {
      const amount = Number(rubles.replace(",", "."));
      if (
        !/^\d+(?:[.,]\d{1,2})?$/.test(rubles) ||
        !Number.isSafeInteger(Math.round(amount * 100))
      )
        throw Error("invalid");
      await addRule(user, {
        scope,
        target: scope === "catalog" ? "*" : target,
        kopecks: Math.round(amount * 100),
        from,
        to,
      });
      setNotice(m("m031"));
    } catch (e) {
      setNotice(
        e instanceof Error && e.message === "overlap" ? m("m032") : e instanceof Error && e.message === "invalid" ? m("m033") : m("serverRuleError"),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className="p-5 space-y-4">
      <h2 className="font-medium">{m("m019")}</h2>
      <p className="text-xs text-fg-muted">{m("m020")}</p>
      {(data.error || catalog.error || industryError) && <p role="alert">{m("monetizationLoadError")}</p>}
      <form onSubmit={save} className="grid sm:grid-cols-2 gap-3">
        <label>
          {m("m021")}
          <select
            aria-label={m("m021")}
            className={style}
            value={scope}
            onChange={(e) => {
              setScope(e.target.value as Rule["scope"]);
              setTarget("");
            }}
          >
            <option value="catalog">{m("m022")}</option>
            <option value="section">{m("m023")}</option>
            <option value="lot">{m("m024")}</option>
          </select>
        </label>
        {scope !== "catalog" && (
          <label>
            {m("m025")}
            <select
              aria-label={m("m025")}
              className={style}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              required
            >
              <option value="">{m("m026")}</option>
              {scope === "section"
                ? activeIndustries.map((i) => (
                    <option key={i.id} value={i.id}>
                      {industryLabel(i.id)}
                    </option>
                  ))
                : projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
            </select>
          </label>
        )}
        <label>
          {m("m027")}
          <input
            aria-label={m("m027")}
            className={style}
            value={rubles}
            onChange={(e) => setRubles(e.target.value)}
            required
            inputMode="decimal"
          />
        </label>
        <label>
          {m("m028")}
          <input
            aria-label={m("m028")}
            className={style}
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            required
          />
        </label>
        <label>
          {m("m029")}
          <input
            aria-label={m("m029")}
            className={style}
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <div>
          <Button type="submit" disabled={busy || (scope === "section" && industryLoading)}>
            {m("m030")}
          </Button>
        </div>
      </form>
      <p role="status">{notice}</p>
      <div className="space-y-2">
        {data.rules.map((r) => (
          <div
            key={r.id}
            className="border border-white/10 rounded p-3 text-sm"
          >
            <p>
              #{r.version} · {m(r.scope === "catalog" ? "m022" : r.scope === "section" ? "m023" : "m024")} / {r.scope === "section" ? industryLabel(r.target) : r.target} ·{" "}
              {(r.kopecks / 100).toFixed(2)} ₽ · {r.from} — {r.to || m("m034")}
            </p>
            <p className="text-xs text-fg-muted">
              {r.active ? m("m035") : m("m036")} · {r.author} ·{" "}
              {new Date(r.createdAt).toLocaleString()}
              {r.disabledBy
                ? `${m("m038")} ${r.disabledBy}, ${new Date(r.disabledAt!).toLocaleString()}`
                : ""}
            </p>
            {r.active && (
              <Button
                size="sm"
                onClick={async () => {
                  try { if (user) await disableRule(user, r.id); } catch { setNotice(m("serverRuleError")); }
                }}
              >
                {m("m037")}{r.version}
              </Button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
