"use client";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { CHAT_THREADS } from "@/lib/data";
import { useState } from "react";
import { Search, Send, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const t = useTranslations();
  const [activeId, setActiveId] = useState(CHAT_THREADS[0].id);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");

  const active = CHAT_THREADS.find((c) => c.id === activeId)!;
  const filteredThreads = CHAT_THREADS.filter((c) =>
    c.counterpartName.toLowerCase().includes(search.toLowerCase())
  );

  function send() {
    if (!draft.trim()) return;
    setDraft("");
  }

  return (
    <div className="h-[calc(100vh-7rem)] animate-fade-in">
      <div className="mb-3">
        <h1 className="text-xl font-bold font-[family-name:var(--font-display)]">
          {t("investor.chat.title")}
        </h1>
      </div>

      <Card className="h-full grid grid-cols-1 md:grid-cols-[280px_1fr] overflow-hidden p-0">
        {/* Threads list */}
        <div className="border-r border-white/[0.06] flex flex-col">
          <div className="p-3 border-b border-white/[0.06]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={14} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("investor.chat.searchChats")}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-white/[0.04] border border-white/[0.06] text-sm outline-none focus:border-mint/30"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredThreads.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={cn(
                  "w-full flex items-start gap-3 p-3 border-b border-white/[0.03] text-left transition-colors",
                  c.id === activeId ? "bg-white/[0.05]" : "hover:bg-white/[0.02]"
                )}
              >
                <Avatar src={c.counterpartAvatar} alt={c.counterpartName} size={36} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-medium truncate">{c.counterpartName}</div>
                    <div className="text-[10px] text-fg-dim shrink-0">{c.lastTime}</div>
                  </div>
                  <div className="text-[10px] text-fg-dim truncate">{c.counterpartRole}</div>
                  <div className="text-xs text-fg-muted truncate mt-0.5">{c.lastMessage}</div>
                </div>
                {c.unread > 0 && (
                  <span className="h-5 min-w-5 px-1 rounded-full bg-mint/20 text-mint text-[10px] font-mono flex items-center justify-center">
                    {c.unread}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex flex-col min-h-0">
          <div className="p-3 border-b border-white/[0.06] flex items-center gap-3">
            <Avatar src={active.counterpartAvatar} alt={active.counterpartName} size={32} />
            <div>
              <div className="text-sm font-medium">{active.counterpartName}</div>
              <div className="text-xs text-fg-dim">{active.counterpartRole}</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {active.messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex",
                  m.from === "me" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[75%] px-3.5 py-2 rounded-2xl text-sm",
                    m.from === "me"
                      ? "bg-gradient-to-br from-mint/20 to-indigo/15 border border-mint/20 text-fg rounded-br-md"
                      : "bg-white/[0.05] border border-white/[0.08] text-fg rounded-bl-md"
                  )}
                >
                  <div>{m.text}</div>
                  <div className={cn(
                    "text-[10px] mt-1",
                    m.from === "me" ? "text-mint/70" : "text-fg-dim"
                  )}>
                    {m.time}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-white/[0.06]">
            <div className="flex items-end gap-2">
              <button className="h-10 w-10 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-fg-muted hover:text-fg hover:bg-white/[0.08] transition-all shrink-0">
                <Paperclip size={15} />
              </button>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Сообщение…"
                rows={1}
                className="flex-1 min-h-10 max-h-32 rounded-xl bg-white/[0.04] border border-white/[0.06] px-3 py-2.5 text-sm outline-none focus:border-mint/30 resize-none"
              />
              <button
                onClick={send}
                className="h-10 w-10 rounded-lg bg-gradient-to-br from-mint to-indigo text-[#0a0f1f] flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
              >
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
