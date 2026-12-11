"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  useMonetization,
  hasAccess,
} from "@/lib/demo-monetization";
import { listServerRequests, mutateServerRequest, type ServiceRequest } from "@/lib/request-api";
import { useServerCatalog } from "@/lib/demo-monetization";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
const style = "block w-full p-2 rounded bg-bg-2 border border-border-strong";
export function DemoRequests() {
  const m = useTranslations("demoMonetization");
  const translated: Record<string, string> = {
  "Материалы": "m047",
  "Экспертиза": "m050",
  "Юридическая проверка": "m051",
  "Другое исследование": "m052",
  "Подана": "m078",
  "На рассмотрении": "m079",
  "Нужно уточнение": "m080",
  "Выполнена": "m081",
  "Закрыта без выполнения": "m082"
};
  const show = (value: string) => translated[value] ? m(translated[value]) : value;
  const { user } = useAuth();
  const data = useMonetization();
  const catalog = useServerCatalog();
  const projects = catalog.projects.map(project => ({project}));
  const [project, setProject] = useState("");
  const [kind, setKind] = useState<ServiceRequest["kind"]>("materials");
  const [service, setService] = useState("Материалы");
  const [text, setText] = useState("");
  const [city, setCity] = useState("");
  const [plot, setPlot] = useState("");
  const [samplePrice, setSamplePrice] = useState("");
  const [grade, setGrade] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState("");
  const [reply, setReply] = useState("");
  const [gradeEdit, setGradeEdit] = useState("");
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<ServiceRequest[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const operation = useRef<{signature:string; key:string} | null>(null);
  async function refresh() {
    const actorId = user?.id ?? null;
    setLoading(true);
    try { setList(await listServerRequests()); setLoadedFor(actorId); setLoadError(false); }
    catch { setLoadError(true); throw Error("load"); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    let alive = true;
    const actorId = user?.id ?? null;
    setLoading(true); setLoadError(false); setList([]); setLoadedFor(null);
    listServerRequests().then(items => { if (alive) { setList(items); setLoadedFor(actorId); } })
      .catch(() => { if (alive) setLoadError(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [user?.id]);
  async function perform(body: Record<string, string>) {
    const signature = JSON.stringify(body);
    if (!operation.current || operation.current.signature !== signature) operation.current = {signature, key:crypto.randomUUID()};
    const result = await mutateServerRequest({...body, operationKey:operation.current.key});
    await refresh();
    operation.current = null;
    return result;
  }
  useEffect(() => {
    setProject(
      new URLSearchParams(window.location.search).get("project") || "",
    );
  }, []);
  const visibleList = loadedFor === user?.id ? list : [];
  const active = visibleList.find((r) => r.id === selected);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || busy) return;
    const selectedProject = projects.find(entry => entry.project.id === project)?.project;
    if (!selectedProject) { setNotice(m("m061")); return; }
    setBusy(true); setNotice("");
    try {
      const r = await perform({action:"create",projectId:project,projectName:selectedProject.name,kind,service,text,city,plot,samplePrice,grade});
      setSelected(r.id); setText(""); setNotice(m("m060"));
    } catch { setNotice(m("serverSaveError")); }
    finally { setBusy(false); }
  }
  async function send() {
    if (!user || !active || !reply.trim() || busy) return;
    setBusy(true); setNotice("");
    try { await perform({action:"reply",id:active.id,text:reply}); setReply(""); }
    catch { setNotice(m("serverSaveError")); }
    finally { setBusy(false); }
  }
  async function change(action:"grade"|"status", value:string) {
    if (!user || !active || busy) return;
    setBusy(true); setNotice("");
    try { await perform(action === "grade" ? {action,id:active.id,grade:value} : {action,id:active.id,status:value});
      setNotice(action === "grade" ? m("m075") : m("serverStatusSaved")); }
    catch { setNotice(m("serverSaveError")); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">
        {user?.role === "admin" ? m("m039") : m("m040")}
      </h1>
      <p className="text-xs text-fg-muted">{m("serverNotice")}</p>
      {user?.role === "investor" && (
        <Card className="p-4 space-y-3">
          <h2 className="font-medium">{m("m042")}</h2>
          {data.loading ? <p>{m("serverLoading")}</p> : data.error ? <p role="alert">{m("serverLoadError")}</p> : !hasAccess(data, user) ? (
            <p>{m("m043")}</p>
          ) : (
            <form onSubmit={submit} className="grid sm:grid-cols-2 gap-3">
              <label>
                {m("m044")}
                <select
                  className={style}
                  aria-label={m("m044")}
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  required
                >
                  <option value="">{m("m045")}</option>
                  {projects.map(({ project: p }) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {m("m046")}
                <select
                  className={style}
                  aria-label={m("m046")}
                  value={kind}
                  onChange={(e) => {
                    const k = e.target.value as ServiceRequest["kind"];
                    setKind(k);
                    setService(k === "materials" ? "Материалы" : "Экспертиза");
                  }}
                >
                  <option value="materials">{m("m047")}</option>
                  <option value="research">{m("m048")}</option>
                </select>
              </label>
              <label>
                {m("m049")}
                <select
                  className={style}
                  aria-label={m("m049")}
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                >
                  {kind === "materials" ? (
                    <option value="Материалы">{m("m047")}</option>
                  ) : (
                    <>
                      <option value="Экспертиза">{m("m050")}</option>
                      <option value="Юридическая проверка">{m("m051")}</option>
                      <option value="Другое исследование">{m("m052")}</option>
                    </>
                  )}
                </select>
              </label>
              <label>
                {m("m053")}
                <input
                  className={style}
                  aria-label={m("m053")}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </label>
              <label>
                {m("m054")}
                <input
                  className={style}
                  aria-label={m("m054")}
                  value={plot}
                  onChange={(e) => setPlot(e.target.value)}
                />
              </label>
              <label>
                {m("m055")}
                <input
                  className={style}
                  aria-label={m("m056")}
                  value={samplePrice}
                  onChange={(e) => setSamplePrice(e.target.value)}
                />
              </label>
              <label>
                {m("m057")}
                <input
                  className={style}
                  aria-label={m("m057")}
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                />
              </label>
              <label className="sm:col-span-2">
                {m("m058")}
                <textarea
                  className={style}
                  aria-label={m("m058")}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                />
              </label>
              <div>
                <Button type="submit" disabled={busy}>
                  {m("m059")}
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}
      <p role="status">{notice}</p>
      <div className="grid md:grid-cols-[280px_1fr] gap-4">
        <Card className="p-4">
          <h2>{m("m063")}</h2>
          {loading && <p role="status">{m("serverLoading")}</p>}
          {loadError && <div role="alert"><p>{m("serverLoadError")}</p><Button size="sm" onClick={() => void refresh().catch(() => {})}>{m("serverRetry")}</Button></div>}
          {visibleList.map((r) => (
            <button
              key={r.id}
              onClick={() => {
                setSelected(r.id);
                setGradeEdit(r.grade);
              }}
              className="block w-full text-left p-3 border-b border-white/10"
            >
              <strong>{r.projectName}</strong>
              <span className="block text-xs">
                {show(r.service)} · {show(r.status)} · {r.investorName}
              </span>
            </button>
          ))}
        </Card>
        <Card className="p-4 space-y-3">
          {active ? (
            <>
              <h2 className="font-medium">
                {active.projectName} · {show(active.service)}
              </h2>
              <p>
                {m("m064")} {active.investorName} ·{" "}
                {new Date(active.at).toLocaleString()} · {show(active.status)}
              </p>
              <p className="text-xs text-fg-muted">{m("serverUpdated")} {new Date(active.updatedAt).toLocaleString()}</p>
              <p>
                {m("m065")} {active.text}
              </p>
              <p>
                {m("m066")} {active.city || m("m067")}
                {m("m068")} {active.plot || m("m067")}
              </p>
              <p>
                {m("m069")} {active.samplePrice || m("m070")}
                {m("m071")} {active.grade || m("m072")}
              </p>
              {user?.role === "admin" && (
                <>
                  <label>
                    {m("m073")}
                    <input
                      className={style}
                      aria-label={m("m073")}
                      value={gradeEdit}
                      onChange={(e) => setGradeEdit(e.target.value)}
                    />
                  </label>
                  <Button
                    disabled={busy}
                    onClick={() => void change("grade", gradeEdit)}
                  >
                    {m("m074")}
                  </Button>
                  <label>
                    {m("m076")}
                    <select
                      className={style}
                      aria-label={m("m077")}
                      value={active.status}
                      disabled={busy}
                      onChange={(e) => void change("status", e.target.value)}
                    >
                      {[
                        "Подана",
                        "На рассмотрении",
                        "Нужно уточнение",
                        "Выполнена",
                        "Закрыта без выполнения",
                      ].map((x) => (
                        <option key={x} value={x}>
                          {show(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <section aria-label={m("serverHistory")}>
                <h3 className="text-sm font-medium">{m("serverHistory")}</h3>
                <ul>{active.history.map(item => <li key={item.id} className="text-xs text-fg-muted">{new Date(item.at).toLocaleString()} · {item.name} · {item.fromStatus ? `${show(item.fromStatus)} → ` : ""}{show(item.toStatus)}</li>)}</ul>
              </section>
              <div aria-label={m("m083")} className="space-y-2">
                {active.messages.map((m) => (
                  <div key={m.id} className="p-2 bg-white/5 rounded">
                    <span className="text-xs text-fg-muted">
                      {m.name} · {new Date(m.at).toLocaleString()}
                    </span>
                    <p>{m.text}</p>
                  </div>
                ))}
              </div>
              <label>
                {m("m084")}
                <textarea
                  className={style}
                  aria-label={m("m085")}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />
              </label>
              <Button onClick={send} disabled={!reply.trim() || busy}>
                {m("m086")}
              </Button>
            </>
          ) : (
            <p>{m("m087")}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
