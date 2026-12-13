import "server-only";
import { demoDb, type ServerUser } from "./server-demo-db";
import type { Project } from "./types";

// The pricing and request transactions read the same project snapshot as their writes.
export function publicProject(id: string) {
  const row = demoDb().prepare("SELECT project_json FROM demo_projects WHERE id=? AND status='active' AND deleted_at IS NULL").get(id);
  if (!row) return undefined;
  const { moderationComment: _privateComment, ...visible } = JSON.parse(String(row.project_json)) as Project;
  return visible;
}

export function activeIndustry(id: string) {
  return !!demoDb().prepare("SELECT 1 FROM catalog_industries WHERE id=? AND archived=0").get(id);
}

export function hasCatalogAccess(user: ServerUser) {
  if (user.role !== "investor") return false;
  const row = demoDb().prepare("SELECT start_at,end_at FROM catalog_subscriptions WHERE investor_id=?").get(user.id);
  return !!row && Date.parse(String(row.start_at)) <= Date.now() && Date.now() < Date.parse(String(row.end_at));
}
