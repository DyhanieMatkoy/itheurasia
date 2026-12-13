import { readDemoJson } from "@/lib/server-demo-db";
import { googleConfig, startGoogle } from "@/lib/google-oauth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== googleConfig().origin) return Response.json({ error: "origin" }, { status: 403 });
    const body = await readDemoJson(request);
    const flow = startGoogle(request, body.intent, body.role, body.locale);
    return Response.json({ url: flow.url }, { headers: { "Set-Cookie": flow.cookie, "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const allowed = ["googleLinkRequired", "googleSignOutFirst", "googleFailed"];
    return Response.json({ error: allowed.includes(message) ? message : "googleUnavailable" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
}
