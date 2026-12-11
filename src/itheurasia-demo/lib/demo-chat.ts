"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Project } from "./types";

type Actor = { id: string; name: string; role: string };
export type ChatMessage = {
  id: string;
  senderId: string;
  text: string;
  at: string;
  readAt?: string;
};
export type Thread = {
  id: string;
  projectId: string;
  projectName: string;
  investorId: string;
  investorName: string;
  founderId: string;
  founderName: string;
  messages: ChatMessage[];
};

const key = "itheurasia-demo-chat-v1";
const event = "itheurasia-demo-chat-change";

function snapshot() {
  try { return localStorage.getItem(key) || "[]"; } catch { return "[]"; }
}
function read(): Thread[] {
  try {
    const data = JSON.parse(snapshot());
    return Array.isArray(data) ? data : [];
  } catch { return []; }
}
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(event, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(event, notify);
  };
}
function isParticipant(actor: Actor, thread: Thread) {
  return (actor.role === "investor" && thread.investorId === actor.id) ||
    (actor.role === "founder" && thread.founderId === actor.id);
}
function save(threads: Thread[]) {
  localStorage.setItem(key, JSON.stringify(threads));
  window.dispatchEvent(new Event(event));
}
async function update<T>(action: () => T) {
  return navigator.locks ? navigator.locks.request(key, action) : action();
}
export function useDemoChat(actor?: Actor | null) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => {
    let threads: Thread[] = [];
    try {
      const value = JSON.parse(raw);
      if (Array.isArray(value)) threads = value;
    } catch { /* Treat invalid browser data as empty. */ }
    return threads.filter(thread => actor && isParticipant(actor, thread));
  }, [raw, actor]);
}
export async function sendDemoMessage(actor: Actor, text: string, project?: Project, threadId?: string) {
  return update(() => {
    const body = text.trim();
    if (!body) throw new Error("empty");
    const threads = read();
    let thread = threadId ? threads.find(item => item.id === threadId) :
      threads.find(item => item.projectId === project?.id && item.investorId === actor.id);
    if (!thread) {
      if (threadId || actor.role !== "investor" || !project || project.status !== "active") throw new Error("access");
      thread = {
        id: crypto.randomUUID(), projectId: project.id, projectName: project.name,
        investorId: actor.id, investorName: actor.name, founderId: project.founderId,
        founderName: project.founderName, messages: [],
      };
      threads.unshift(thread);
    }
    if (!isParticipant(actor, thread)) throw new Error("access");
    thread.messages.push({ id: crypto.randomUUID(), senderId: actor.id, text: body, at: new Date().toISOString() });
    save(threads);
    return thread.id;
  });
}
export async function markDemoThreadRead(actor: Actor, threadId: string) {
  return update(() => {
    const threads = read();
    const thread = threads.find(item => item.id === threadId);
    if (!thread || !isParticipant(actor, thread)) throw new Error("access");
    const unread = thread.messages.filter(message => message.senderId !== actor.id && !message.readAt);
    if (!unread.length) return;
    const readAt = new Date().toISOString();
    for (const message of unread) message.readAt = readAt;
    save(threads);
  });
}
