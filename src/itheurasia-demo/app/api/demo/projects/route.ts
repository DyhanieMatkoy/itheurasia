import { z } from "zod";
import { COUNTRIES, STAGES } from "@/lib/data";
import { readDemoJson, requireSameOrigin, sessionUser } from "@/lib/server-demo-db";
import { projectCatalog } from "@/lib/project-catalog-server";
import { projectValidation, type ProjectFields } from "@/lib/project-rules";

export const runtime = "nodejs";
const headers = {"Cache-Control":"no-store"};
const response = (body: object, status = 200) => Response.json(body, {status, headers});
const projectId = z.string().regex(/^[A-Za-z0-9-]{1,80}$/);
const revision = z.number().int().nonnegative();
const fields = z.object({
  name: z.string().max(120), industry: z.string().min(1).max(80),
  country: z.string().refine(value => COUNTRIES.includes(value)),
  stage: z.string().refine(value => STAGES.some(stage => stage.id === value)),
  shortDesc: z.string().max(200), longDesc: z.string().max(5000), pitchDeckUrl: z.string().max(2000),
  targetAmount: z.number().finite(), minTicket: z.number().finite(), equityOffered: z.number().finite(),
  roundCloseDate: z.string().max(10),
}).strict();
const payload = z.discriminatedUnion("action", [
  z.object({action:z.literal("save"),id:projectId,revision:revision.nullable(),fields,submit:z.boolean()}).strict(),
  z.object({action:z.literal("review"),id:projectId,revision,decision:z.enum(["approved","changes","rejected"]),comment:z.string().max(1000)}).strict(),
  z.object({action:z.literal("delete"),id:projectId,revision}).strict(),
]);

export async function GET(request: Request) {
  try {
    const user = sessionUser(request);
    if (!user) return response({error:"unauthorized"}, 401);
    if (user.role !== "admin" && user.role !== "founder") return response({error:"forbidden"}, 403);
    const id = new URL(request.url).searchParams.get("id");
    const result = await projectCatalog(id ? "/projects?id=" + encodeURIComponent(id) : "/projects", "GET", user.id);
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
    const parsed = payload.safeParse(await readDemoJson(request, 32_000));
    if (!parsed.success) return response({error:"invalid"}, 400);
    const {action, id, ...value} = parsed.data;
    const path = "/projects/" + id;
    if (action === "review" ? user.role !== "admin" : user.role !== "founder") return response({error:"forbidden"}, 403);

    if (parsed.data.action === "save") {
      const {fields, submit} = parsed.data;
      const invalid = submit ? projectValidation(fields as ProjectFields) : fields.name.trim().length < 3 ? "invalidName" : undefined;
      if (invalid) return response({error:invalid}, 409);
    }
    const result = action === "save"
      ? await projectCatalog(path, "PUT", user.id, value)
      : await projectCatalog(path + "/" + action, action === "review" ? "POST" : "PATCH", user.id, value);
    return response(result.data, result.status);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unavailable";
    if (message === "invalidBody" || message === "bodyTooLarge") return response({error:"invalid"}, message === "bodyTooLarge" ? 413 : 400);
    return response({error:"unavailable"}, 503);
  }
}
