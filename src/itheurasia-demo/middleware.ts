import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const localize = createMiddleware(routing);
export default function middleware(request: NextRequest) {
  const response = localize(request);
  const host = request.headers.get("host");
  if (!host || !/^127\.0\.0\.1:[0-9]+$/.test(host)) return response;
  for (const header of ["x-middleware-rewrite", "location"]) {
    const target = response.headers.get(header);
    if (!target?.startsWith("http://localhost:")) continue;
    const url = new URL(target);
    if (`127.0.0.1:${url.port}` !== host) continue;
    url.hostname = "127.0.0.1";
    response.headers.set(header, String(url));
  }
  return response;
}

export const config = {
  matcher: ["/", "/((?!api|_next|_vercel|.*\\..*).*)"],
};
