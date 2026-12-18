import { randomUUID } from "node:crypto";
import { demoDb, requireSameOrigin, sessionUser } from "@/lib/server-demo-db";
export const runtime = "nodejs";
const headers = {"Cache-Control":"no-store"};
const error = (code:string, status:number) => Response.json({error:code},{status,headers});
function scope(request: Request, readOnly = false) {
  const user = sessionUser(request);
  if (!user) return null;
  const project = new URL(request.url).searchParams.get("projectId") || null;
  if (!project) return { user, project, owner: user.id };
  const row = demoDb().prepare("SELECT founder_id FROM demo_projects WHERE id=? AND deleted_at IS NULL").get(project);
  if (!row || (row.founder_id !== user.id && !(readOnly && user.role === "admin"))) return null;
  return { user, project, owner: String(row.founder_id) };
}
export async function GET(request: Request) {
  try {
    const context = scope(request, true);
    if (!context) return error("unauthorized",401);
    const id = new URL(request.url).searchParams.get("id");
    if (id) {
      const row = demoDb().prepare("SELECT filename,content_type,content FROM attachments WHERE id=? AND user_id=? AND project_id IS ?").get(id, context.owner, context.project);
      if (!row) return error("notFound",404);
      return new Response(new Uint8Array(row.content as Uint8Array), {headers:{...headers,"Content-Type":String(row.content_type),"Content-Disposition":`attachment; filename*=UTF-8''${encodeURIComponent(String(row.filename))}`}});
    }
    const files = demoDb().prepare("SELECT id,filename,content_type,created_at,length(content) AS size FROM attachments WHERE user_id=? AND project_id IS ? ORDER BY created_at DESC").all(context.owner, context.project);
    return Response.json({files},{headers});
  } catch { return error("unavailable",503); }
}
export async function POST(request: Request) {
  if (!requireSameOrigin(request)) return error("forbidden",403);
  try {
    const context = scope(request);
    if (!context) return error("unauthorized",401);
    let form:FormData;
    try {form = await request.formData();} catch {return error("invalidBody",400);}
    const file = form.get("file");
    if (!(file instanceof File) || !["application/pdf","image/jpeg","image/png"].includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) return error("invalidFile",400);
    const statement = demoDb().prepare("INSERT INTO attachments (id,user_id,project_id,filename,content_type,content,created_at) VALUES (?,?,?,?,?,?,?)");
    // The Node 20 types omit BLOB parameters supported by the installed Node runtime.
    const run = statement.run.bind(statement) as unknown as (...values:(string | null | Uint8Array)[]) => unknown;
    run(randomUUID(),context.user.id,context.project,file.name,file.type,new Uint8Array(await file.arrayBuffer()),new Date().toISOString());
    return Response.json({ok:true},{headers});
  } catch { return error("unavailable",503); }
}
export async function DELETE(request: Request) {
  if (!requireSameOrigin(request)) return error("forbidden",403);
  try {
    const context = scope(request);
    if (!context) return error("unauthorized",401);
    const id = new URL(request.url).searchParams.get("id") || "";
    const result = demoDb().prepare("DELETE FROM attachments WHERE id=? AND user_id=? AND project_id IS ?").run(id, context.user.id, context.project);
    return result.changes ? new Response(null,{status:204,headers}) : error("notFound",404);
  } catch {return error("unavailable",503);}
}
