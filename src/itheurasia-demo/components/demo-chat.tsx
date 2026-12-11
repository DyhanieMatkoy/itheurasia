"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth";
import { useServerCatalog } from "@/lib/demo-monetization";
import { markDemoThreadRead, sendDemoMessage, useDemoChat } from "@/lib/demo-chat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function DemoChat() {
  const t = useTranslations("projectChat");
  const locale = useLocale();
  const { user } = useAuth();
  const threads = useDemoChat(user);
  const projects = useServerCatalog().projects;
  const [projectId, setProjectId] = useState("");
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setProjectId(new URLSearchParams(window.location.search).get("project") || "");
  }, []);
  const project = user?.role === "investor"
    ? projects.find(project => project.id === projectId && project.status === "active")
    : undefined;
  const active = threads.find(thread => thread.id === selected) ||
    (!selected && project ? threads.find(thread => thread.projectId === project.id) : undefined);
  const unread = active?.messages.some(message => message.senderId !== user?.id && !message.readAt) ?? false;
  const activeId = active?.id;

  useEffect(() => {
    if (!user || !activeId || !unread) return;
    void markDemoThreadRead(user, activeId).catch(() => setError(t("readError")));
  }, [user, activeId, unread, t]);

  const query = search.trim().toLocaleLowerCase(locale);
  const filtered = threads.filter(thread => {
    const counterpart = user?.role === "founder" ? thread.investorName : thread.founderName;
    return !query || [thread.projectName, counterpart].some(value => value.toLocaleLowerCase(locale).includes(query));
  });
  async function send() {
    if (!user || busy || !draft.trim()) return;
    setBusy(true);
    setError("");
    try {
      const id = await sendDemoMessage(user, draft, project, active?.id);
      setSelected(id);
      setDraft("");
    } catch { setError(t("sendError")); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t("title")}</h1>
      <p className="text-xs text-fg-muted">{t("localNotice")}</p>
      <div className="grid md:grid-cols-[280px_1fr] gap-4">
        <Card className="p-3">
          <h2 className="text-sm mb-3">{t("threads")}</h2>
          <label className="sr-only" htmlFor="chat-search">{t("search")}</label>
          <input id="chat-search" value={search} onChange={event => setSearch(event.target.value)} placeholder={t("search")} className="w-full p-2 mb-2 rounded bg-white/5 border border-white/10" />
          {threads.length === 0 && <p className="text-xs text-fg-muted">{t("empty")}</p>}
          {threads.length > 0 && filtered.length === 0 && <p className="text-xs text-fg-muted">{t("noResults")}</p>}
          {filtered.map(thread => {
            const unreadCount = thread.messages.filter(message => message.senderId !== user?.id && !message.readAt).length;
            return <button key={thread.id} onClick={() => { setSelected(thread.id); setProjectId(""); }} className="block w-full text-left p-3 rounded hover:bg-white/5" aria-current={active?.id === thread.id ? "true" : undefined}>
              <span className="block font-medium">{thread.projectName}</span>
              <span className="text-xs text-fg-muted">{user?.role === "founder" ? thread.investorName : thread.founderName}</span>
              {unreadCount > 0 && <span className="block text-xs text-mint">{t("unread", { count: unreadCount })}</span>}
            </button>;
          })}
        </Card>
        <Card className="p-4 space-y-4">
          <h2 className="font-medium">{active?.projectName || project?.name || t("selectThread")}</h2>
          {active && <div className="space-y-3" aria-label={t("history")}>
            {active.messages.map(message => <div key={message.id} className="p-3 bg-white/5 rounded">
              <div className="text-xs text-fg-dim">
                {message.senderId === user?.id ? t("you") : (user?.role === "founder" ? active.investorName : active.founderName)} · {new Date(message.at).toLocaleString(locale)}
                {message.senderId === user?.id && <> · {message.readAt ? t("read") : t("sent")}</>}
              </div>
              <p className="text-sm whitespace-pre-wrap">{message.text}</p>
            </div>)}
          </div>}
          {(active || project) && <>
            <textarea aria-label={t("message")} value={draft} onChange={event => setDraft(event.target.value)} className="w-full p-3 rounded bg-white/5 border border-white/10" rows={3}/>
            <Button disabled={!draft.trim() || busy} onClick={send}>{t("send")}</Button>
            <p role="status">{error}</p>
          </>}
        </Card>
      </div>
    </div>
  );
}
