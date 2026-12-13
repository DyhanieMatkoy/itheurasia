import { startTestProjectCatalog } from "./test-project-catalog-server.mjs";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const standalone = resolve(process.env.ITHEURASIA_TEST_STANDALONE || join(here, "itheurasia-demo/.next/standalone"));
const directory = mkdtempSync(join(here, ".tui-cmd", "protected-test-"));
const database = join(directory, "demo.sqlite");
const snapshot = join(directory, "saved.sqlite");
const source = resolve(process.env.ITHEURASIA_TEST_DEMO_SOURCE || join(here, "itheurasia-demo"));
const tool = join(source, "demo-snapshot.mjs");
copyFileSync(join(source, "protected-server.mjs"), join(standalone, "protected-server.mjs"));

const origin = "https://demo.example.invalid:18443";
const edgePassword = "a".repeat(36);
const operatorPassword = "b".repeat(48);
const code = "481502";
const authorization = "Basic " + Buffer.from("demo:" + edgePassword).toString("base64");
const base = "/itheurasia-demo";
const auth = base + "/api/demo/auth";
const credentials = { email: "tester@example.invalid", password: "TestAccounts871" };
const admin = { action: "login", email: "admin@eurasia.io" };

async function port() {
  return new Promise((ok, fail) => {
    const listener = createServer();
    listener.once("error", fail);
    listener.listen(0, "127.0.0.1", () => {
      const { port } = listener.address();
      listener.close(() => ok(port));
    });
  });
}
const gatewayPort = await port();
let internalPort;
do { internalPort = await port(); } while (internalPort === gatewayPort);
const env = { ...process.env, HOSTNAME: "127.0.0.1", PORT: String(gatewayPort), NODE_ENV: "production",
  ITHEURASIA_SERVER_DEMO: "1", ITHEURASIA_DEMO_DB_PATH: database, ITHEURASIA_DEMO_ORIGIN: origin,
  ITHEURASIA_DEMO_INTERNAL_PORT: String(internalPort), ITHEURASIA_DEMO_EDGE_PASSWORD: edgePassword,
  ITHEURASIA_DEMO_OPERATOR_PASSWORD: operatorPassword, ITHEURASIA_DEMO_VERIFY_CODE: code,
};

function send(path, { basic = authorization, body, originHeader = origin, cookie } = {}) {
  const serialized = body && JSON.stringify(body);
  const headers = { host: new URL(origin).host, "accept-language": "ru" };
  if (basic) headers.authorization = basic;
  if (cookie) headers.cookie = cookie;
  if (body) Object.assign(headers, { origin: originHeader, "content-type": "application/json", "content-length": Buffer.byteLength(serialized) });
  return new Promise((ok, fail) => {
    const req = request({ host: "127.0.0.1", port: gatewayPort, path, headers, method: body ? "POST" : "GET", timeout: 5000 }, res => {
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("error", fail);
      res.on("end", () => ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on("error", fail);
    req.on("timeout", () => req.destroy(new Error("Request timed out")));
    req.end(serialized);
  });
}
const post = (body, options) => send(auth, { body, ...options });
const cookieFor = result => {
  const cookie = result.headers["set-cookie"][0];
  for (const attr of ["HttpOnly", "SameSite=Strict", "Secure", "Path=/itheurasia-demo"]) assert.ok(cookie.includes(attr), attr);
  return cookie.split(";")[0];
};
let child, projectCatalog;
let log = "";
async function start() {
  child = spawn(process.execPath, ["protected-server.mjs"], { env, cwd: standalone, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  for (const stream of [child.stdout, child.stderr]) stream.on("data", chunk => { log = (log + chunk).slice(-6000); });
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error(log);
    try { if ((await send(auth)).status === 200) return; } catch {}
    await delay(250);
  }
  throw new Error("Protected server did not start\n" + log);
}
async function stop() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise(ok => child.once("exit", ok));
  if (process.platform === "win32") spawnSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { cwd: here, windowsHide: true });
  else child.kill();
  await Promise.race([exited, delay(4000)]);
  assert.ok(child.exitCode !== null || child.signalCode !== null);
}
function transfer(action, path, input) {
  return spawnSync(process.execPath, [tool, action, path], { cwd: here, input, maxBuffer: 8 * 1024 * 1024, windowsHide: true });
}
const data = result => JSON.parse(result.body);
try {
  projectCatalog = await startTestProjectCatalog(database);
  env.ITHEURASIA_PROJECT_CATALOG_URL = projectCatalog.url;
  await start();
  for (const path of [base, base + "/login", base + "/register", auth, ...["projects", "requests", "monetization"].map(value => base + "/api/demo/" + value)]) {
    assert.equal((await send(path, { basic: "" })).status, 401, path);
  }
  assert.equal((await post({ action: "preset", role: "admin" }, { basic: "Basic ZGVtbzp3cm9uZw==" })).status, 401);
  assert.equal(data(await send(auth)).protectedDemo, true);
  assert.equal((await send(auth)).headers["cache-control"], "private, no-store");
  const login = await send(base + "/login");
  assert.equal(login.status, 200);
  const asset = login.body.match(/src="(\/itheurasia-demo\/_next\/static\/[^"]+\.js)"/)?.[1];
  assert.ok(asset);
  assert.equal((await send(asset, { basic: "" })).status, 401);
  assert.equal((await send(asset)).status, 200);
  assert.equal((await post({ action: "preset", role: "admin" })).status, 403);
  assert.equal((await post({ ...admin, password: "EurasiaDemo2026" })).status, 401);
  assert.equal((await post({ ...admin, password: edgePassword })).status, 401);
  const operator = await post({ ...admin, password: operatorPassword });
  assert.equal(data(operator).user.role, "admin");
  assert.equal((await send(base + "/api/demo/requests", { cookie: cookieFor(operator) })).status, 200);
  assert.equal((await send(base + "/api/demo/requests", { cookie: cookieFor(operator), basic: "" })).status, 401);
  assert.equal(data(await post({ action: "preset", role: "founder" })).user.role, "founder");
  assert.equal((await post({ ...admin, password: operatorPassword }, { originHeader: origin.replace("https:", "http:") })).status, 403);
  const enrolled = await post({ action: "register", name: "Protected Tester", ...credentials, confirm: credentials.password, role: "investor" });
  assert.equal(enrolled.status, 200, enrolled.body);
  const pending = cookieFor(enrolled);
  assert.equal((await post({ action: "verify", code: "123456" }, { cookie: pending })).status, 400);
  const verified = await post({ action: "verify", code }, { cookie: pending });
  assert.equal(verified.status, 200, verified.body);
  const session = cookieFor(verified);

  // The writer is still open and the marker exists only in WAL at snapshot time.
  const writer = new DatabaseSync(database);
  try {
    writer.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE backup_probe(value TEXT NOT NULL); INSERT INTO backup_probe VALUES ('committed before snapshot');");
    assert.ok(readFileSync(database + "-wal").length > 32);
    const saved = transfer("backup", database);
    assert.equal(saved.status, 0, saved.stderr.toString());
    writeFileSync(snapshot, saved.stdout);
    writer.exec("INSERT INTO backup_probe VALUES ('committed after snapshot')");
  } finally { writer.close(); }
  await stop();
  await start();
  assert.equal(data(await send(auth, { cookie: session })).user.email, credentials.email);
  await stop();

  await projectCatalog.stop();
  const invalid = transfer("restore", database, Buffer.from("invalid"));
  assert.notEqual(invalid.status, 0);
  const current = new DatabaseSync(database);
  try { assert.equal(current.prepare("SELECT COUNT(*) AS count FROM backup_probe").get().count, 2); }
  finally { current.close(); }
  const restored = transfer("restore", database, readFileSync(snapshot));
  assert.equal(restored.status, 0, restored.stderr.toString());
  const copy = new DatabaseSync(database, { readOnly: true });
  try {
    assert.equal(copy.prepare("SELECT value FROM backup_probe").get().value, "committed before snapshot");
    assert.equal(copy.prepare("SELECT COUNT(*) AS count FROM backup_probe").get().count, 1);
  } finally { copy.close(); }
  if (process.platform !== "win32") assert.equal(statSync(database).mode & 0o777, 0o600);
  projectCatalog = await startTestProjectCatalog(database);
  env.ITHEURASIA_PROJECT_CATALOG_URL = projectCatalog.url;
  await start();
  assert.equal(data(await send(auth, { cookie: session })).user.email, credentials.email);
  assert.equal(data(await post({ action: "login", ...credentials })).user.role, "investor");
  console.log("Protected pages, static assets, API and operator, secure cookies, persistence, online WAL backup and offline restore passed");
} finally {
  try { await stop(); } finally { await projectCatalog?.stop(); }
}
