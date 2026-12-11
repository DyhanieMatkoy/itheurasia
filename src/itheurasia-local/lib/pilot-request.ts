import { createHash, timingSafeEqual } from "node:crypto";

export const basePath = "/itheurasia";

export function sameSecret(supplied: string, expected?: string) {
  if (!expected || supplied.length > 1024) return false;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(supplied), hash(expected));
}

export function sameOrigin(request: Request) {
  const expected = process.env.PILOT_PUBLIC_ORIGIN || new URL(request.url).origin;
  return request.headers.get("origin") === expected;
}

export async function boundedBody(request: Request, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing request body");
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks).toString("utf8");
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new Error("Request too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}
