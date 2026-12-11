import { spawn } from "node:child_process";
import { createHash, timingSafeEqual } from "node:crypto";
import { createServer, request } from "node:http";
import { fileURLToPath } from "node:url";

const origin = new URL(process.env.ITHEURASIA_DEMO_ORIGIN);
const password = process.env.ITHEURASIA_DEMO_EDGE_PASSWORD || "";
const operator = process.env.ITHEURASIA_DEMO_OPERATOR_PASSWORD || "";
const code = process.env.ITHEURASIA_DEMO_VERIFY_CODE || "";
if (origin.protocol !== "https:" || origin.href !== origin.origin + "/" ||
    !/^[a-f0-9]{36,128}$/.test(password) || !/^[a-f0-9]{48,128}$/.test(operator) ||
    password === operator || !/^[0-9]{6}$/.test(code) || code === "123456" ||
    process.env.ITHEURASIA_SERVER_DEMO !== "1" || !process.env.ITHEURASIA_DEMO_DB_PATH) {
  throw new Error("Invalid protected demo configuration");
}

process.umask(0o077);
const listenPort = Number(process.env.PORT || 3000);
const internalPort = Number(process.env.ITHEURASIA_DEMO_INTERNAL_PORT || 3001);
const serverPath = fileURLToPath(new URL("./server.js", import.meta.url));
const env = { ...process.env, HOSTNAME: "127.0.0.1", PORT: String(internalPort), ITHEURASIA_DEMO_PROTECTED: "1" };
delete env.ITHEURASIA_DEMO_EDGE_PASSWORD;
const next = spawn(process.execPath, [serverPath], { env, stdio: "inherit" });

const digest = value => createHash("sha256").update(value).digest();
const expected = digest("demo:" + password);
const hopByHop = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];
function endToEnd(headers) {
  const clean = { ...headers };
  for (const key of [...hopByHop, ...(headers.connection || "").toLowerCase().split(",").map(key => key.trim())]) delete clean[key];
  return clean;
}

const gateway = createServer({ headersTimeout: 10_000, requestTimeout: 30_000 }, (incoming, outgoing) => {
  outgoing.setHeader("Cache-Control", "private, no-store");
  const path = incoming.url || "";
  if (incoming.headers.host !== origin.host || !/^\/itheurasia-demo(?:[/?]|$)/.test(path)) {
    outgoing.writeHead(404).end();
    return;
  }
  const authorization = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(incoming.headers.authorization || "");
  if (!authorization || !timingSafeEqual(expected, digest(Buffer.from(authorization[1], "base64")))) {
    outgoing.writeHead(401, { "WWW-Authenticate": 'Basic realm="ITHEurasia demo"' }).end();
    return;
  }

  const headers = endToEnd(incoming.headers);
  for (const key of Object.keys(headers)) {
    if (key === "authorization" || key === "forwarded" || key === "x-matched-path" ||
        /^(x-forwarded-|x-middleware-|x-invoke-)/.test(key)) delete headers[key];
  }
  Object.assign(headers, { host: origin.host, "x-forwarded-host": origin.host, "x-forwarded-proto": "https", "x-forwarded-port": origin.port || "443" });
  const upstream = request({ hostname: "127.0.0.1", port: internalPort, path, method: incoming.method, headers }, response => {
    const responseHeaders = endToEnd(response.headers);
    responseHeaders["cache-control"] = "private, no-store";
    outgoing.writeHead(response.statusCode, responseHeaders);
    response.on("error", () => outgoing.destroy());
    response.pipe(outgoing);
  });
  upstream.setTimeout(30_000, () => upstream.destroy());
  upstream.on("error", () => {
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(503).end();
  });
  outgoing.on("close", () => upstream.destroy());
  incoming.on("error", () => upstream.destroy());
  incoming.pipe(upstream);
});
gateway.on("error", error => { console.error(error.message); next.kill(); process.exitCode = 1; });
next.on("error", error => { console.error(error.message); gateway.close(); process.exitCode = 1; });
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => {
  stopping = true;
  gateway.close();
  next.kill(signal);
});
next.on("exit", () => {
  gateway.close();
  if (!stopping) process.exitCode = 1;
});
gateway.listen(listenPort, process.env.HOSTNAME || "0.0.0.0");
