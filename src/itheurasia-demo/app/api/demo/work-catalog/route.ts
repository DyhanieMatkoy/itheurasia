import { z } from "zod";
import { readDemoJson, requireSameOrigin, sessionUser } from "@/lib/server-demo-db";

import { projectCatalog } from "@/lib/project-catalog-server";
import type { Project } from "@/lib/types";

export const runtime = "nodejs";

async function service(path: string, method = "GET", body?: unknown) {
  const base = process.env.ITHEURASIA_WORK_CATALOG_URL || "http://127.0.0.1:3420";
  const upstream = await fetch(new URL(path, base), {
    method, cache: "no-store", signal: AbortSignal.timeout(5000),
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: upstream.status, data: await upstream.json() };
}

const identifier = z.string().regex(/^[A-Za-z0-9-]{1,100}$/);
const workType = z.enum(["finishing", "electrical", "plumbing", "structural", "other"]);
const actions = z.discriminatedUnion("action", [
  z.object({action:z.literal("attach"), projectId:identifier, document:z.record(z.string(),z.unknown())}),
  z.object({action:z.literal("status"), projectId:identifier, workId:z.uuid(), closed:z.boolean()}),
]);

async function ownsProject(projectId: string, userId: string) {
  const result = await projectCatalog("/projects?id=" + encodeURIComponent(projectId), "GET", userId);
  return result.status === 200;
}

export async function GET(request: Request) {
  try {
    const user = sessionUser(request);
    if (!user) return Response.json({error:"unauthorized"},{status:401});
    const params = new URL(request.url).searchParams;
    if (params.has("projectId")) {
      const id = identifier.safeParse(params.get("projectId"));
      if (!id.success || user.role !== "founder" || !await ownsProject(id.data, user.id)) {
        return Response.json({error:"notFound"},{status:404});
      }
      const result = await service(`/v1/projects/${id.data}/documents`);
      return Response.json(result.data,{status:result.status});
    }
    if (!user.contractor) return Response.json({error:"forbidden"},{status:403});
    const filters = z.object({city:z.string().max(120),workType:z.union([workType,z.literal("")])})
      .safeParse({city:params.get("city") || "",workType:params.get("workType") || ""});
    if (!filters.success) return Response.json({error:"invalid"},{status:400});
    const catalogue = await projectCatalog("/published");
    const names = new Map((catalogue.data.projects as Project[]).map(project => [project.id, project.name]));
    const result = await service("/v1/search","POST", {project_ids:[...names.keys()],
      city:filters.data.city || null,work_type:filters.data.workType || null});
    if (result.status !== 200) return Response.json({error:"unavailable"},{status:503});
    const projects = (result.data.projects as {id:string;works:unknown[]}[]).flatMap(project => {
      const name = names.get(project.id);
      return name ? [{...project,name}] : [];
    });
    return Response.json({...result.data,projects});
  } catch { return Response.json({error:"unavailable"},{status:503}); }
}

export async function POST(request: Request) {
  if (!requireSameOrigin(request)) return Response.json({error:"forbidden"},{status:403});
  try {
    const user = sessionUser(request);
    if (!user || user.role !== "founder") return Response.json({error:"forbidden"},{status:403});
    const action = actions.safeParse(await readDemoJson(request,256_000));
    if (!action.success) return Response.json({error:"invalid"},{status:400});
    const value = action.data;
    if (!await ownsProject(value.projectId,user.id)) return Response.json({error:"notFound"},{status:404});
    const projectPath = `/v1/projects/${value.projectId}`;
    const result = value.action === "attach"
      ? await service(`${projectPath}/documents`,"POST",value.document)
      : await service(`${projectPath}/works/${value.workId}`,"PATCH",{closed:value.closed});
    const detail = Array.isArray(result.data.detail)
      ? result.data.detail.map((error:{loc:unknown[];msg:string}) => ({field:error.loc.slice(1).join("."),message:error.msg}))
      : undefined;
    return Response.json(result.status === 422 ? {error:"invalid",detail} : result.data,{status:result.status});
  } catch (error) {
    if (error instanceof Error && error.message === "bodyTooLarge") return Response.json({error:"tooLarge"},{status:413});
    if (error instanceof Error && error.message === "invalidBody") return Response.json({error:"invalid"},{status:400});
    return Response.json({error:"unavailable"},{status:503});
  }
}
