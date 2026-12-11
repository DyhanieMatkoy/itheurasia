import { z } from "zod";
import { recordLead } from "@/lib/pilot-db";
import { boundedBody, sameOrigin, sameSecret } from "@/lib/pilot-request";

const leadSchema = z.object({
  requestId: z.uuid(),
  projectId: z.string().regex(/^[a-z0-9-]{1,60}$/),
  name: z.string().trim().min(2).max(100),
  contact: z.string().trim().max(150).refine((value) =>
    z.email().safeParse(value).success ||
    (/^\+?[0-9() .-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, "")))),
  message: z.string().trim().max(1000),
  consent: z.literal(true),
  invite: z.string().trim().max(100),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "invalid" }, { status: 403 });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) {
    return Response.json({ error: "invalid" }, { status: 415 });
  }
  let body: unknown;
  try {
    body = JSON.parse(await boundedBody(request, 8_192));
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const input = leadSchema.safeParse(body);
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });
  if (!sameSecret(input.data.invite, process.env.PILOT_INVITE_CODE)) {
    return Response.json({ error: "invite" }, { status: 403 });
  }
  try {
    const result = recordLead(input.data);
    if ("id" in result) return Response.json({ id: result.id }, { status: 201 });
    const status = { missing: 404, limit: 429, conflict: 409 }[result.error];
    return Response.json({ error: result.error }, { status });
  } catch (error) {
    console.error("Could not save an ITHEurasia lead", error instanceof Error ? error.name : "Unknown error");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
