"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { useDemoProjectStore } from "@/lib/demo-projects";
import { useIndustries } from "@/lib/industries";
import { Link } from "@/i18n/routing";

const statuses = ["draft", "review", "active", "closed", "changes", "rejected"];

export function OperatorCatalog() {
  const t = useTranslations();
  const { entries, loading, error } = useDemoProjectStore(true);
  const { industryLabel } = useIndustries();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const projects = entries.filter(({project, deletedAt}) =>
    (!status || (status === "deleted" ? !!deletedAt : !deletedAt && project.status === status))
    && (!query || [project.name, project.id, project.founderName, industryLabel(project.industry)]
      .some(value => value.toLocaleLowerCase().includes(query)))
  );
  function statusLabel(value: string) {
    return t(`founder.projects.status${value[0].toUpperCase()}${value.slice(1)}`);
  }

  if (loading) return <p role="status">{t("projectStore.loading")}</p>;
  if (error) return <p role="alert">{t("projectStore.error")}</p>;
  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input aria-label={t("common.search")} placeholder={t("common.search")} value={search}
          onChange={event => setSearch(event.target.value)} />
        <Select aria-label={t("industryManagement.status")} value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">{t("common.all")}</option>
          {statuses.map(value => <option key={value} value={value}>{statusLabel(value)}</option>)}
          <option value="deleted">{t("industryManagement.deleted")}</option>
        </Select>
      </div>
      <ul className="divide-y divide-border">
        {projects.map(({project, deletedAt}) => (
          <li key={project.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div>
              <p className="font-medium">{project.name}</p>
              <p className="text-sm text-fg-muted">{project.founderName} · {industryLabel(project.industry)} · {project.id}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge>{deletedAt ? t("industryManagement.deleted") : statusLabel(project.status)}</Badge>
              {!deletedAt && project.status === "review" && (
                <Link className="text-sm text-mint underline" href="/app/admin/moderation">{t("admin.nav.moderation")}</Link>
              )}
            </div>
          </li>
        ))}
      </ul>
      {!projects.length && <p>{t("common.noData")}</p>}
    </Card>
  );
}
