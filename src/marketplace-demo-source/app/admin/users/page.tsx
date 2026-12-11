"use client";
import { useTranslations, useLocale } from "next-intl";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { ALL_USERS } from "@/lib/data";
import { formatDate } from "@/lib/utils";
import { useState } from "react";
import {
  Search,
  Ban,
  ShieldCheck,
  Clock,
  AlertCircle,
  MoreHorizontal,
  UserCircle,
} from "lucide-react";
import { KycStatus, Role } from "@/lib/types";

export default function UsersPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [kycFilter, setKycFilter] = useState<KycStatus | "all">("all");

  const filtered = ALL_USERS.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (kycFilter !== "all" && u.kyc !== kycFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const kycBadge = {
    verified: { tone: "mint" as const, icon: ShieldCheck, label: t("admin.users.kycVerified") },
    pending: { tone: "amber" as const, icon: Clock, label: t("admin.users.kycPending") },
    none: { tone: "rose" as const, icon: AlertCircle, label: t("admin.users.kycNone") },
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-display)]">
          {t("admin.users.title")}
        </h1>
        <p className="text-sm text-fg-muted mt-1">{filtered.length} / {ALL_USERS.length} users</p>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim" size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("common.search")}
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-white/[0.04] border border-white/[0.06] text-sm outline-none focus:border-mint/30"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as any)}
            className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 text-sm outline-none focus:border-mint/30"
          >
            <option value="all">{t("common.all")} {t("roles.admin").toLowerCase()}</option>
            <option value="investor">{t("roles.investor")}</option>
            <option value="founder">{t("roles.founder")}</option>
            <option value="admin">{t("roles.admin")}</option>
          </select>
          <select
            value={kycFilter}
            onChange={(e) => setKycFilter(e.target.value as any)}
            className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 text-sm outline-none focus:border-mint/30"
          >
            <option value="all">KYC: {t("common.all")}</option>
            <option value="verified">{t("admin.users.kycVerified")}</option>
            <option value="pending">{t("admin.users.kycPending")}</option>
            <option value="none">{t("admin.users.kycNone")}</option>
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-fg-dim uppercase tracking-wide border-b border-white/[0.06]">
                <th className="text-left font-medium px-4 py-3">{t("common.name")}</th>
                <th className="text-left font-medium px-4 py-3">{t("admin.users.title").slice(0, 5)}</th>
                <th className="text-left font-medium px-4 py-3">Role</th>
                <th className="text-left font-medium px-4 py-3">KYC</th>
                <th className="text-left font-medium px-4 py-3">{t("common.country")}</th>
                <th className="text-left font-medium px-4 py-3">{t("common.date")}</th>
                <th className="text-right font-medium px-4 py-3">{t("admin.users.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.map((u) => {
                const kyc = kycBadge[u.kyc];
                const roleTone = u.role === "investor" ? "mint" : u.role === "founder" ? "indigo" : "amber";
                return (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={u.avatar} alt={u.name} size={32} />
                        <div>
                          <div className="font-medium">{u.name}</div>
                          <div className="text-xs text-fg-dim">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-fg-muted">#{u.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={roleTone as any}>{t(`roles.${u.role}`)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={kyc.tone}>
                        <kyc.icon size={10} /> {kyc.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-fg-muted">{u.country}</td>
                    <td className="px-4 py-3 text-fg-muted">{formatDate(u.createdAt, locale)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="h-7 w-7 rounded-md hover:bg-white/[0.06] flex items-center justify-center text-fg-dim hover:text-fg">
                          <UserCircle size={13} />
                        </button>
                        <button className="h-7 w-7 rounded-md hover:bg-rose/10 flex items-center justify-center text-fg-dim hover:text-rose">
                          <Ban size={13} />
                        </button>
                        <button className="h-7 w-7 rounded-md hover:bg-white/[0.06] flex items-center justify-center text-fg-dim hover:text-fg">
                          <MoreHorizontal size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
