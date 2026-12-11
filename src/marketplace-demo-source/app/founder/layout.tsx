"use client";
import { DashboardShell } from "@/components/shell/dashboard-shell";

export default function FounderLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="founder">{children}</DashboardShell>;
}
