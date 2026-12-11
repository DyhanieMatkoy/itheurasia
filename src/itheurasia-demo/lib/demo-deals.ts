"use client";
import { useMemo, useSyncExternalStore } from "react";
import { INVESTOR_DEALS } from "./data";
import type { Deal, Project } from "./types";
const key = "itheurasia-demo-deals-v1";
const changed = "itheurasia-demo-deals-change";
function snapshot() { try { return localStorage.getItem(key) || "[]"; } catch { return "[]"; } }
function read(): Deal[] { try { const data = JSON.parse(snapshot()); return Array.isArray(data) ? data : []; } catch { return []; } }
function subscribe(notify: () => void) { window.addEventListener("storage", notify); window.addEventListener(changed, notify); return () => { window.removeEventListener("storage", notify); window.removeEventListener(changed, notify); }; }
export function useDemoDeals(userId?: string) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => { let saved: Deal[] = []; try { const value = JSON.parse(raw); if (Array.isArray(value)) saved = value; } catch {} return [...saved, ...INVESTOR_DEALS].filter(d => d.investorId === userId); }, [raw, userId]);
}
export async function submitDemoDeal(actor: {id: string; role: string}, project: Project, amount: number) {
  const response = await fetch(`${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/monetization?view=catalog&id=${encodeURIComponent(project.id)}`, {cache:"no-store"});
  if (!response.ok) throw new Error("closed");
  project = (await response.json()).project as Project;
  const action = () => {
    const saved = read();
    const existing = [...saved, ...INVESTOR_DEALS].find(d => d.investorId === actor.id && d.projectId === project.id);
    if (existing) return existing;
    const today = new Date(); today.setHours(0,0,0,0);
    const close = new Date(project.roundCloseDate + "T00:00:00");
    if (actor.role !== "investor" || project.status !== "active" || !Number.isFinite(close.getTime()) || close < today) throw new Error("closed");
    if (!Number.isSafeInteger(amount) || amount < project.minTicket || amount > project.targetAmount) throw new Error("amount");
    const deal: Deal = { id: crypto.randomUUID(), projectId: project.id, projectName: project.name, investorId: actor.id, amount, status: "pending", date: new Date().toISOString(), currency: "USD", projectSnapshot: project };
    localStorage.setItem(key, JSON.stringify([deal, ...saved])); window.dispatchEvent(new Event(changed)); return deal;
  };
  return navigator.locks ? navigator.locks.request(key, action) : action();
}
