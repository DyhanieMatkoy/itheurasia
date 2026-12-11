import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const localize = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const response = localize(request);
  const origin = process.env.PILOT_PUBLIC_ORIGIN;
  if (!origin?.startsWith("http://127.0.0.1:")) return response;

  // NextURL normalizes IPv4 loopback to localhost, which can resolve to IPv6.
  const loopback = new URL(origin);
  for (const header of ["x-middleware-rewrite", "location"]) {
    const target = response.headers.get(header);
    if (!target?.startsWith("http://localhost:")) continue;
    const url = new URL(target);
    if (url.port !== loopback.port) continue;
    url.hostname = loopback.hostname;
    response.headers.set(header, String(url));
  }
  return response;
}

export const config = {
  matcher: ["/", "/((?!api|operator|_next|_vercel|.*\\..*).*)"],
};
