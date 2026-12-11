"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { DashboardShell } from "@/components/shell/dashboard-shell";
import { useAuth } from "@/lib/auth";
import { workCatalog } from "@/lib/work-catalog";

type Facet = {value:string; label?:string; count:number};
type Search = {projects:{id:string;name:string;works:{id:string;name:string;city:string;workType:string;quantity:number;unit:string}[]}[]; cities:Facet[]; workTypes:Facet[]};

export default function WorksPage() {
  const t = useTranslations("workCatalog");
  const {user, enableContractor} = useAuth();
  const [city,setCity] = useState("");
  const [workType,setWorkType] = useState("");
  const [data,setData] = useState<Search>();
  const [error,setError] = useState(false);
  const [busy,setBusy] = useState(false);
  const contractor = user?.contractor;

  useEffect(() => {
    if (!contractor) return;
    const controller = new AbortController();
    const params = new URLSearchParams({city,workType});
    fetch(`${workCatalog}?${params}`, {cache:"no-store",signal:controller.signal})
      .then(response => {if (!response.ok) throw new Error(); return response.json();})
      .then(result => {setData(result);setError(false);})
      .catch(() => {if (!controller.signal.aborted) setError(true);});
    return () => controller.abort();
  }, [contractor,city,workType]);

  if (!user) return null;
  const cities = data?.cities || [];
  const types = data?.workTypes || [];
  return (
    <DashboardShell role={user.role}>
      <h1 className="text-2xl font-bold mb-5">{t("title")}</h1>
      {!contractor ? <>
        <p className="mb-4">{t("roleHint")}</p>
        <button className="rounded border px-3 py-2" disabled={busy} onClick={async () => {
          setBusy(true);
          setError(!await enableContractor());
          setBusy(false);
        }}>{t("enable")}</button>
      </> : <div className="grid gap-5 md:grid-cols-[15rem_1fr]">
        <aside className="rounded-lg border border-white/15 p-4 grid content-start gap-4">
          <label className="grid gap-1">{t("city")}
            <select className="rounded border bg-bg p-2" value={city} onChange={event => setCity(event.target.value)}>
              <option value="">{t("allCities")}</option>
              {city && !cities.some(item => item.value === city) && <option value={city}>{city} (0)</option>}
              {cities.map(item => <option key={item.value} value={item.value}>{item.label} ({item.count})</option>)}
            </select>
          </label>
          <label className="grid gap-1">{t("workType")}
            <select className="rounded border bg-bg p-2" value={workType} onChange={event => setWorkType(event.target.value)}>
              <option value="">{t("allTypes")}</option>
              {workType && !types.some(item => item.value === workType) && <option value={workType}>{t(`types.${workType}`)} (0)</option>}
              {types.map(item => <option key={item.value} value={item.value}>{t(`types.${item.value}`)} ({item.count})</option>)}
            </select>
          </label>
          <button className="rounded border px-3 py-2" onClick={() => {setCity("");setWorkType("");}}>{t("reset")}</button>
        </aside>
        <section aria-live="polite" className="space-y-3">
          {!data && !error && <p>{t("loading")}</p>}
          {data?.projects.length === 0 && !error && <p>{t("empty")}</p>}
          {data?.projects.map(project => <article key={project.id} className="rounded-lg border border-white/15 p-4">
            <h2 className="text-lg font-semibold">{project.name}</h2>
            <ul className="mt-2 space-y-2">
              {project.works.map(work => <li key={work.id}>
                <div>{work.name}</div>
                <div className="text-sm text-fg-muted">{work.city} · {t(`types.${work.workType}`)} · {work.quantity} {work.unit}</div>
              </li>)}
            </ul>
          </article>)}
        </section>
      </div>}
      {error && <p className="mt-3 text-rose" role="alert">{t("error")}</p>}
    </DashboardShell>
  );
}
