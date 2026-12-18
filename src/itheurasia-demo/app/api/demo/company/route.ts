import { companySchema } from "@/lib/company";
import { demoDb, readDemoJson, requireSameOrigin, sessionUser } from "@/lib/server-demo-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => Response.json(body, {status, headers:{"Cache-Control":"no-store"}});

export function GET(request: Request) {
  try {
    const user = sessionUser(request);
    if (!user) return reply({error:"unauthorized"},401);
    const row = demoDb().prepare("SELECT details FROM company_profiles WHERE user_id=?").get(user.id);
    return reply({company:row ? JSON.parse(String(row.details)) : null});
  } catch { return reply({error:"storage"},503); }
}

export async function PUT(request: Request) {
  if (!requireSameOrigin(request)) return reply({error:"origin"},403);
  try {
    const user = sessionUser(request);
    if (!user) return reply({error:"unauthorized"},401);
    const parsed = companySchema.safeParse(await readDemoJson(request));
    if (!parsed.success) return reply({error:"invalid", fields:parsed.error.flatten().fieldErrors},400);
    demoDb().prepare(`INSERT INTO company_profiles (user_id,details,updated_at) VALUES (?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET details=excluded.details,updated_at=excluded.updated_at`)
      .run(user.id,JSON.stringify(parsed.data),new Date().toISOString());
    return reply({company:parsed.data});
  } catch (error) {
    if (error instanceof Error && ["invalidBody","bodyTooLarge"].includes(error.message)) return reply({error:"invalid"},400);
    return reply({error:"storage"},503);
  }
}
