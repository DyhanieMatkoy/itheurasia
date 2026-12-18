"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { workCatalog } from "@/lib/work-catalog";

type Line = {id:string;name:string;city:string;workType:string;quantity:number;unit:string;closed:boolean;
  resources:{type:string;name:string;quantity:number;unit:string;cost:number}[]};
type Attached = {id:string;title:string;kind:string;number:string;date:string;lines:Line[]};
export function formatDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map(formatDetail).filter(Boolean).join("; ");
  if (detail && typeof detail === "object") {
    const row = detail as {field?: unknown; message?: unknown; msg?: unknown};
    const message = typeof row.message === "string" ? row.message : typeof row.msg === "string" ? row.msg : "";
    return typeof row.field === "string" && message ? `${row.field}: ${message}` : message;
  }
  return "";
}
const workTypes = ["finishing","electrical","plumbing","structural","other"];

export function ProjectWorkPlan({projectId, published}:{projectId:string;published:boolean}) {
  const t = useTranslations("workCatalog");
  const industry = useTranslations("industryManagement");
  const [loaded,setLoaded] = useState<{projectId:string; documents:Attached[]}>();
  const documents = loaded?.projectId === projectId ? loaded.documents : undefined;
  const [loadError,setLoadError] = useState(false);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [revision,setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({projectId});
    fetch(`${workCatalog}?${params}`,{cache:"no-store",signal:controller.signal})
      .then(response => {if (!response.ok) throw new Error(); return response.json();})
      .then(data => {if (!controller.signal.aborted) {setLoaded({projectId, documents:data.documents}); setLoadError(false);}})
      .catch(() => {if (!controller.signal.aborted) setLoadError(true);});
    return () => controller.abort();
  }, [projectId,revision]);

  async function save(change:object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(workCatalog,{method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({projectId,...change})});
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        const detail = formatDetail(result.detail);
        setError(detail || (response.status === 413 ? "tooLarge" : "error"));
        return false;
      }
      setRevision(value => value + 1);
      return true;
    } catch {setError("error");return false;}
    finally {setBusy(false);}
  }

  async function attach(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = fields.get("work");
    if (await save({action:"attach",document:{title:name,kind:"estimate",date:new Date().toISOString().slice(0,10),
      lines:[{line_number:1,name,work_type:fields.get("type"),city:fields.get("city"),unit:fields.get("unit"),quantity:fields.get("quantity")}]}})) form.reset();
  }

  return <section className="space-y-4 rounded-lg border border-white/15 p-4">
    <h2 className="text-lg font-semibold">{t("plan")}</h2>
    <p className="text-sm text-fg-muted">{t(published ? "publicHint" : "draftHint")}</p>
    <form className="grid gap-3 md:grid-cols-2" onSubmit={attach}>
      <label className="grid gap-1">{t("workName")}<input className="rounded border p-2" name="work" required maxLength={200}/></label>
      <label className="grid gap-1">{t("city")}<input className="rounded border p-2" name="city" required maxLength={120}/></label>
      <label className="grid gap-1">{t("workType")}<select className="rounded border bg-bg p-2" name="type">
        {workTypes.map(type=><option key={type} value={type}>{t(`types.${type}`)}</option>)}
      </select></label>
      <label className="grid gap-1">{t("unit")}<input className="rounded border p-2" name="unit" required maxLength={32}/></label>
      <label className="grid gap-1">{t("quantity")}<input className="rounded border p-2" name="quantity" type="number" min="0.001" step="0.001" required/></label>
      <button className="rounded border px-3 py-2 self-end" disabled={busy}>{t("addWork")}</button>
    </form>
    <label className="grid gap-1 text-sm">{t("import")}
      <input type="file" accept=".json,application/json" disabled={busy} onChange={async event => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;
        if (file.size > 248000) {setError("tooLarge");return;}
        try {await save({action:"attach",document:JSON.parse(await file.text())});}
        catch {setError("invalidJson");}
      }}/>
    </label>
    {error && <p className="text-rose" role="alert">{["error","tooLarge","invalidJson"].includes(error) ? t(error) : error}</p>}
    {loadError && <p role="alert">{t("error")} <button type="button" className="underline" onClick={() => {setLoadError(false); setRevision(value => value + 1);}}>{industry("retry")}</button></p>}
    {!documents && !loadError && <p>{t("loading")}</p>}
    {documents?.map(document => <article key={document.id} className="border-t border-white/15 pt-3">
      <h3 className="font-semibold">{document.title}</h3>
      <p className="text-sm text-fg-muted">{t(document.kind)} · {document.number} {document.date}</p>
      {document.lines.map(line => <div key={line.id} className="grid gap-1 py-2">
        <p>{line.name} · {line.city} · {line.quantity} {line.unit}</p>
        <div className="flex items-center gap-2 text-sm">
          <span>{t(line.closed ? "closed" : "open")}</span>
          <button type="button" className="underline" disabled={busy} onClick={() => void save({action:"status",workId:line.id,closed:!line.closed})}>{t(line.closed ? "reopen" : "close")}</button>
        </div>
        {!!line.resources.length && <ul aria-label={t("resources")} className="text-sm text-fg-muted">
          {line.resources.map((resource,index) => <li key={index}>{resource.name} · {resource.quantity} {resource.unit}</li>)}
        </ul>}
      </div>)}
    </article>)}
  </section>;
}
