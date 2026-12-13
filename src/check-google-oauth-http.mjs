// HTTP checks against a real Next.js build and isolated SQLite database.
// Authorization URLs are inspected; no Google login or token exchange is simulated.
import { startTestProjectCatalog } from "./test-project-catalog-server.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
const src = dirname(fileURLToPath(import.meta.url));
const source = resolve(process.env.ITHEURASIA_TEST_DEMO_SOURCE || join(src, "itheurasia-demo"));
const dist = process.env.ITHEURASIA_TEST_DIST || ".next-google-check";
const basePath = process.env.ITHEURASIA_TEST_BASE_PATH || "/itheurasia-demo";
const port = 3418, origin = `http://127.0.0.1:${port}`, root = origin + basePath;
const work = resolve(src, "../work/google-oauth-http"); mkdirSync(work, { recursive: true });
const runDir = mkdtempSync(join(work, "run-"));
let server, projectCatalog, checks = 0;
async function start(enabled) {
  await new Promise((ok, fail) => { const s = createServer(); s.once("error", fail); s.listen(port, "127.0.0.1", () => s.close(ok)); });
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: source, windowsHide: true, stdio: ["ignore", "ignore", "pipe"],
    env: { ...process.env, NODE_ENV: "production", ITHEURASIA_DEMO_DIST_DIR: dist, NEXT_PUBLIC_ITHEURASIA_BASE_PATH: basePath,
      ITHEURASIA_PROJECT_CATALOG_URL: projectCatalog.url, ITHEURASIA_SERVER_DEMO: "1", ITHEURASIA_DEMO_DB_PATH: join(runDir, "test.sqlite"), ITHEURASIA_DEMO_PROTECTED: "0", ITHEURASIA_MAIL: "0",
      ITHEURASIA_GOOGLE_ENABLED: enabled ? "1" : "0", ITHEURASIA_PUBLIC_URL: root,
      GOOGLE_CLIENT_ID: "http-test.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "test-only-never-sent" }
  });
  let errors = ""; server.stderr.on("data", chunk => { errors = (errors + chunk.toString()).slice(-4000); });
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw Error(`Server exited: ${errors}`);
    try { if ((await fetch(root + "/api/demo/auth")).ok) return; } catch {}
    await delay(250);
  }
  throw Error(`Server did not start: ${errors}`);
}
async function stop() {
  if (!server || server.exitCode !== null) return;
  const done = new Promise(ok => server.once("exit", ok)); server.kill();
  await Promise.race([done, delay(5000)]);
  assert.notEqual(server.exitCode === null && server.signalCode === null, true);
}
async function post(path, body, cookie = "", originHeader = origin) {
  return fetch(root + path, { method: "POST", redirect: "manual", headers: { origin: originHeader, cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
}
function cookie(response, name) { return response.headers.getSetCookie().find(v => v.startsWith(name + "="))?.split(";")[0] || ""; }
try {
  projectCatalog = await startTestProjectCatalog(join(runDir, "test.sqlite"));
  await start(false);
  assert.equal((await (await fetch(root + "/api/demo/auth")).json()).googleEnabled, false); checks++;
  assert.equal((await post("/api/auth/google/start", { intent: "login", role: "investor", locale: "en" })).status, 400); checks++;
  assert.equal((await fetch(root + "/api/auth/google/callback?state=bad&code=bad")).status, 503); checks++;
  await stop(); await start(true);
  let response = await fetch(root + "/api/demo/auth");
  assert.equal((await response.json()).googleEnabled, true); checks++;
  assert.match(response.headers.get("cache-control"), /no-store/); checks++;
  for (const locale of ["ru", "en", "kk", "zh", "uz", "tg", "hy", "be"]) {
    response = await fetch(root + `/${locale}/register`);
    assert.equal(response.status, 200); assert.ok(!(await response.text()).includes("googleMockNote")); checks += 2;
  }
  assert.equal((await fetch(root + "/api/auth/google/start", { redirect: "manual" })).status, 405); checks++;
  assert.equal((await post("/api/auth/google/start", { intent: "register", role: "founder", locale: "en" }, "", "https://evil.example")).status, 403); checks++;
  assert.equal((await post("/api/auth/google/start", { intent: "register", role: "admin", locale: "en" })).status, 400); checks++;
  response = await post("/api/auth/google/start", { intent: "register", role: "founder", locale: "en" });
  assert.equal(response.status, 200); checks++;
  const flowCookie = cookie(response, "itheurasia_google_flow"); assert.ok(flowCookie); checks++;
  assert.match(response.headers.get("set-cookie"), /HttpOnly; SameSite=Lax/); checks++;
  const authorize = new URL((await response.json()).url);
  assert.equal(authorize.origin, "https://accounts.google.com"); checks++;
  assert.equal(authorize.searchParams.get("redirect_uri"), root + "/api/auth/google/callback"); checks++;
  assert.ok(authorize.searchParams.get("code_challenge")); checks++;
  response = await fetch(root + "/api/auth/google/callback?state=" + authorize.searchParams.get("state") + "&error=access_denied", { redirect: "manual", headers: { cookie: flowCookie } });
  assert.equal(response.status, 303); assert.equal(response.headers.get("location"), root + "/en/login?googleError=googleCancelled"); checks += 2;
  assert.match(response.headers.get("set-cookie"), /Max-Age=0/); checks++;
  response = await fetch(root + "/api/auth/google/callback?state=" + authorize.searchParams.get("state") + "&error=access_denied", { redirect: "manual", headers: { cookie: flowCookie } });
  assert.match(response.headers.get("location"), /googleError=googleFailed/); checks++;
  response = await fetch(root + "/api/auth/google/callback?state=wrong&code=untrusted", { redirect: "manual" });
  assert.equal(response.headers.get("location"), root + "/ru/login?googleError=googleFailed"); checks++;
  const credentials = { name: "HTTP Test User", email: "oauth-http@example.org", password: "StrongPass7825", confirm: "StrongPass7825", role: "founder" };
  response = await post("/api/demo/auth", { action: "register", ...credentials });
  assert.equal(response.status, 200); checks++;
  const pending = cookie(response, "itheurasia_demo_pending");
  response = await post("/api/demo/auth", { action: "verify", code: "123456" }, pending);
  assert.equal(response.status, 200); checks++;
  const session = cookie(response, "itheurasia_demo_session"), user = (await response.json()).user;
  assert.equal(user.role, "founder"); checks++;
  assert.match(response.headers.get("set-cookie"), /SameSite=Strict/); checks++;
  response = await post("/api/auth/google/start", { intent: "link", role: "investor", locale: "ru" }, session);
  assert.equal(response.status, 200); checks++;
  response = await post("/api/auth/google/start", { intent: "login", role: "investor", locale: "ru" }, session);
  assert.equal((await response.json()).error, "googleSignOutFirst"); checks++;
  response = await post("/api/demo/auth", { action: "login", email: credentials.email, password: credentials.password });
  assert.equal((await response.json()).user.id, user.id); checks++;
  assert.equal((await fetch(root + "/api/demo/projects", { headers: { cookie: session } })).status, 200); checks++;
  response = await post("/api/demo/auth", { action: "logout" }, session); assert.equal(response.status, 200); checks++;
  assert.equal((await (await fetch(root + "/api/demo/auth", { headers: { cookie: session } })).json()).user, null); checks++;
  console.log(`Google OAuth HTTP checks (${basePath}): ${checks} passed. No provider token exchange simulated.`);
} finally { try { await stop(); } finally { await projectCatalog?.stop(); } }
