"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
type Attachment = {id:string; filename:string; size:number};
export function Attachments({projectId, readOnly = false}:{projectId?:string; readOnly?:boolean}) {
  return <ScopedAttachments key={projectId ?? "profile"} projectId={projectId} readOnly={readOnly}/>;
}
function ScopedAttachments({projectId, readOnly}:{projectId?:string; readOnly:boolean}) {
  const t = useTranslations("attachments");
  const [files,setFiles] = useState<Attachment[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const active = useRef(false);
  const base = `${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/attachments`;
  const query = projectId ? `projectId=${encodeURIComponent(projectId)}&` : "";
  const refresh = useCallback(async (signal?:AbortSignal) => {
    const response = await fetch(`${base}?${query}`, {cache:"no-store",signal});
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (active.current) {setFiles(data.files);setError("");setLoading(false);}
  },[base,query]);
  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    refresh(controller.signal).catch(() => {if (active.current && !controller.signal.aborted) {setError("listError");setLoading(false);}});
    return () => {active.current = false;controller.abort();};
  },[refresh]);
  async function reload() {
    try {await refresh();} catch {if (active.current) setError("listError");}
  }
  return <div className="space-y-3">
    {!readOnly && <label className="block text-sm">{t("choose")}
      <input className="block mt-2" type="file" accept="application/pdf,image/jpeg,image/png" disabled={busy} onChange={async event => {
        const input = event.currentTarget; const file = input.files?.[0]; input.value = ""; if (!file) return;
        setBusy(true); setError("");
        try { const form = new FormData(); form.set("file",file); const response = await fetch(`${base}?${query}`,{method:"POST",body:form}); if (!response.ok) throw new Error(); }
        catch {if (active.current) {setError("uploadError");setBusy(false);} return;}
        await reload(); if (active.current) setBusy(false);
      }}/>
    </label>}
    {error && <p role="alert" className="text-rose">{t(error)} <button type="button" className="underline" onClick={() => void reload()}>{t("retry")}</button></p>}
    {loading ? <p role="status">{t("loading")}</p> : files.length === 0 && !error ? <p>{t("empty")}</p> : null}
    <ul className="space-y-2">{files.map(file => <li key={file.id} className="flex gap-3 items-center text-sm">
      <a className="underline" href={`${base}?${query}id=${encodeURIComponent(file.id)}`}>{file.filename}</a><span>{Math.ceil(file.size / 1024)} KB</span>
      {!readOnly && <button type="button" className="underline" disabled={busy} onClick={async () => {setBusy(true);setError("");try {const response = await fetch(`${base}?${query}id=${encodeURIComponent(file.id)}`,{method:"DELETE"});if (!response.ok) throw new Error();} catch {if (active.current) {setError("deleteError");setBusy(false);}return;} await reload();if (active.current) setBusy(false);}}>{t("delete")}</button>}
    </li>)}</ul>
  </div>;
}
