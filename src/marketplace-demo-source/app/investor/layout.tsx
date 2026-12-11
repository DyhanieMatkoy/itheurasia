"use client";
import { DashboardShell } from "@/components/shell/dashboard-shell";

export default function InvestorLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="investor">{children}</DashboardShell>;
}
