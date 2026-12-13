"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth";
import { DashboardShell } from "@/components/shell/dashboard-shell";
import { GoogleAuth } from "@/components/google-auth";
import { Card } from "@/components/ui/card";

export default function AccountPage() {
  const { user } = useAuth();
  const t = useTranslations("auth");
  if (!user) return null;
  return <DashboardShell role={user.role}>
    <Card className="p-6 max-w-xl">
      <h1 className="text-xl font-semibold mb-3">{t("googleLink")}</h1>
      <p className="text-sm text-fg-muted mb-5">{user.email}</p>
      <GoogleAuth />
    </Card>
  </DashboardShell>;
}
