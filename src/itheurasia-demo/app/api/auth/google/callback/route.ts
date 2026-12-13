import { cookieHeader, pendingCookie, revokeSession, sessionCookie } from "@/lib/server-demo-db";
import { consumeGoogleFlow, exchangeGoogle, finishGoogle, flowCookie, googleConfig } from "@/lib/google-oauth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  let config;
  try { config = googleConfig(); } catch { return Response.json({ error: "googleUnavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
  const headers = new Headers({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  headers.append("Set-Cookie", flowCookie("", 0));
  let locale = "ru";
  try {
    const flow = consumeGoogleFlow(request); locale = flow.locale;
    const params = new URL(request.url).searchParams;
    if (params.has("error")) throw Error("googleCancelled");
    const code = params.get("code");
    if (!code || code.length > 4096) throw Error("googleFailed");
    const result = finishGoogle(await exchangeGoogle(code, flow), flow);
    revokeSession(request);
    headers.append("Set-Cookie", cookieHeader(new Request(config.root), sessionCookie, result.session, 604800));
    headers.append("Set-Cookie", cookieHeader(new Request(config.root), pendingCookie, "", 0));
    headers.set("Location", `${config.root}/${locale}/app/${result.role}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const allowed = ["googleCancelled", "googleLinkRequired", "googleEmailMismatch", "googleAccountConflict", "googleRegistrationRequired", "googleEmailUnsupported", "googleProfileInvalid"];
    headers.set("Location", `${config.root}/${locale}/login?googleError=${allowed.includes(message) ? message : "googleFailed"}`);
  }
  return new Response(null, { status: 303, headers });
}
