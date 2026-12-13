import { z } from "zod";
import { projectCatalog } from "@/lib/project-catalog-server";
import { readDemoJson, requireSameOrigin, sessionUser } from "@/lib/server-demo-db";
import { INDUSTRY_LOCALES } from "@/lib/industry-locales";

export const runtime = "nodejs";
const response = (body: object, status = 200) => Response.json(body, {status, headers:{"Cache-Control":"no-store"}});
const id = z.string().min(1).max(80);
const revision = z.number().int().positive();
const names = z.record(z.enum(INDUSTRY_LOCALES), z.string().trim().min(1).max(100));
const payload = z.discriminatedUnion("action", [
  z.object({action:z.literal("create"),id:z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/),names}).strict(),
  z.object({action:z.literal("update"),id,revision,names}).strict(),
  z.object({action:z.literal("archive"),id,revision,archived:z.boolean()}).strict(),
]);

export async function GET() {
  try {
    const result = await projectCatalog("/industries");
    return response(result.data, result.status);
  } catch {
    return response({error:"unavailable"}, 503);
  }
}

export async function POST(request: Request) {
  if (!requireSameOrigin(request)) return response({error:"origin"}, 403);
  try {
    const user = sessionUser(request);
    if (!user) return response({error:"unauthorized"}, 401);
    if (user.role !== "admin") return response({error:"forbidden"}, 403);
    const parsed = payload.safeParse(await readDemoJson(request));
    if (!parsed.success) return response({error:"invalid"}, 400);
    const {action, id, ...value} = parsed.data;
    const path = "/industries/" + encodeURIComponent(id);
    const result = action === "create"
      ? await projectCatalog("/industries", "POST", user.id, {...value, id})
      : await projectCatalog(path, action === "update" ? "PUT" : "PATCH", user.id, value);
    return response(result.data, result.status);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unavailable";
    if (message === "invalidBody" || message === "bodyTooLarge") return response({error:"invalid"}, message === "bodyTooLarge" ? 413 : 400);
    return response({error:"unavailable"}, 503);
  }
}
