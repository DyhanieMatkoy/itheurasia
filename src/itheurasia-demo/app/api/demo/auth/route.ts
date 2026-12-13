import { z } from "zod";
import { authenticate, cancelPending, cookieHeader, demoDb, enroll, isProtectedDemo, loginPreset, mailEnabled, operatorRestricted, resendVerification, pendingCookie, pendingEmail, readDemoJson, requireSameOrigin, revokeSession, sessionCookie, sessionUser, verify } from "@/lib/server-demo-db";
import { validateRegistration } from "@/lib/validation";
import { googleAvailable } from "@/lib/google-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
function result(body: object, status = 200, cookies: string[] = []) {
  const h = new Headers(headers); for (const cookie of cookies) h.append("Set-Cookie",cookie);
  return Response.json(body,{status,headers:h});
}
export function GET(request: Request) {
  try {
    if (isProtectedDemo()) demoDb();
    return result({ user: sessionUser(request), pendingEmail: pendingEmail(request), protectedDemo: operatorRestricted(), emailVerification: mailEnabled(), googleEnabled: googleAvailable() });
  }
  catch { return result({error:"unavailable"},503); }
}
export async function POST(request: Request) {
  if (!requireSameOrigin(request)) return result({error:"origin"},403);
  try {
    const body = await readDemoJson(request);
    const operation = z.object({action:z.string()}).safeParse(body);
    if (!operation.success) return result({error:"invalid"},400);
    switch (operation.data.action) {
      case "login": {
        const v = z.object({email:z.string().max(254),password:z.string().max(256)}).safeParse(body);
        if (!v.success) return result({error:"invalidCreds"},400);
        const account = authenticate(v.data.email,v.data.password); if (!account) return result({error:"invalidCreds"},401);
        revokeSession(request);
        return result({user:account.user},200,[cookieHeader(request,sessionCookie,account.session,604800)]);
      }
      case "preset": {
        const v = z.object({role:z.enum(["investor","founder","admin"])}).safeParse(body);
        if (!v.success) return result({error:"invalid"},400);
        if (operatorRestricted() && v.data.role === "admin") return result({error:"invalidCreds"},403);
        const account = loginPreset(v.data.role); revokeSession(request);
        return result({user:account.user},200,[cookieHeader(request,sessionCookie,account.session,604800)]);
      }
      case "register": {
        const v = z.object({name:z.string().max(100),email:z.string().max(254),password:z.string().max(256),confirm:z.string().max(256),role:z.enum(["investor","founder"])}).safeParse(body);
        if (!v.success) return result({error:"invalidCreds"},400);
        const checked = validateRegistration(v.data); if (!checked.ok) return result({error:checked.error || "invalidCreds"},400);
        const pending = enroll(v.data.name,v.data.email,v.data.password,v.data.role);
        return result({pendingEmail:v.data.email.trim().toLowerCase()},200,[cookieHeader(request,pendingCookie,pending,600)]);
      }
      case "enableContractor": {
        const user = sessionUser(request);
        if (!user) return result({error:"unauthorized"},401);
        demoDb().prepare("INSERT INTO contractor_memberships (user_id) VALUES (?) ON CONFLICT DO NOTHING").run(user.id);
        return result({user:{...user,contractor:true}});
      }
      case "resend": return resendVerification(request) ? result({ok:true}) : result({error:"mailCooldown"},429);
      case "verify": {
        const v = z.object({code:z.string().length(6)}).safeParse(body);
        const account = v.success ? verify(request,v.data.code) : null;
        if (!account) return result({error:"invalidCode"},400);
        revokeSession(request);
        return result({user:account.user},200,[cookieHeader(request,sessionCookie,account.session,604800),cookieHeader(request,pendingCookie,"",0)]);
      }
      case "cancel": cancelPending(request); return result({ok:true},200,[cookieHeader(request,pendingCookie,"",0)]);
      case "logout": revokeSession(request); return result({ok:true},200,[cookieHeader(request,sessionCookie,"",0)]);
      default: return result({error:"invalid"},400);
    }
  } catch (error) {
    if (error instanceof Error && (error.message === "invalidBody" || error.message === "bodyTooLarge")) return result({error:"invalid"}, error.message === "bodyTooLarge" ? 413 : 400);
    if (error instanceof Error && error.message === "mailCooldown") return result({error:"mailCooldown"},429);
    if (error instanceof Error && error.message === "accountExists") return result({error:"accountExists"},409);
    return result({error:"demoStorageError"},503);
  }
}
