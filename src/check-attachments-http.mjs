// Real HTTP multipart and persistence checks against an isolated Next.js process.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { startTestProjectCatalog } from "./test-project-catalog-server.mjs";

const src = dirname(fileURLToPath(import.meta.url));
const source = resolve(process.env.ITHEURASIA_TEST_DEMO_SOURCE || join(src, "itheurasia-demo"));
const parent = join(src, ".tui-cmd", "attachments-http");
mkdirSync(parent, {recursive:true});
const work = mkdtempSync(join(parent, "run-"));
const port = await new Promise((ok, fail) => {
  const socket = createServer(); socket.once("error", fail);
  socket.listen(0, "127.0.0.1", () => {const port = socket.address().port; socket.close(() => ok(port));});
});
const origin = `http://127.0.0.1:${port}`;
const root = origin + "/itheurasia-demo";
const env = {...process.env, ITHEURASIA_SERVER_DEMO:"1", ITHEURASIA_DEMO_DB_PATH:join(work,"app.sqlite"),
  PORT:String(port), HOSTNAME:"127.0.0.1", NODE_ENV:"production"};
delete env.ITHEURASIA_DEMO_PROTECTED;
delete env.ITHEURASIA_MAIL;
delete env.ITHEURASIA_GOOGLE_ENABLED;
let server, catalog, log = "";
async function stop() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const done = new Promise(ok => server.once("exit", ok));
  server.kill(); await Promise.race([done, delay(5000, undefined, {ref:false})]);
  assert.ok(server.exitCode !== null || server.signalCode !== null, "HTTP test server stopped");
}
async function start() {
  const standalone = process.env.ITHEURASIA_TEST_STANDALONE;
  server = spawn(process.execPath, standalone ? ["server.js"] : [join(source,"node_modules/next/dist/bin/next"),"start","-p",String(port),"-H","127.0.0.1"],
    {cwd:standalone || source, env, windowsHide:true, stdio:["ignore","pipe","pipe"]});
  let spawnError;
  server.once("error", error => {spawnError = error;});
  for (const stream of [server.stdout,server.stderr]) stream.on("data", bytes => {log = (log + bytes.toString()).slice(-8000);});
  for (let i=0;i<80;i++) {
    if (spawnError || server.exitCode !== null) throw spawnError || Error("HTTP server exited: " + log);
    try {if ((await fetch(root+"/api/demo/auth", {signal:AbortSignal.timeout(1000)})).status === 200) return;} catch {}
    await delay(200);
  }
  throw Error("HTTP server not ready: " + log);
}
const call = (path, cookie="", options={}) => fetch(root+path, {...options, headers:{origin,cookie,...options.headers}});
async function preset(role) {
  const response = await call("/api/demo/auth", "", {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({action:"preset",role})});
  assert.equal(response.status,200);
  return response.headers.getSetCookie().find(value=>value.startsWith("itheurasia_demo_session=")).split(";")[0];
}
const digest = value => createHash("sha256").update(value).digest("hex");
try {
  catalog = await startTestProjectCatalog(env.ITHEURASIA_DEMO_DB_PATH);
  env.ITHEURASIA_PROJECT_CATALOG_URL = catalog.url;
  await start();
  const investor = await preset("investor"), founder = await preset("founder"), admin = await preset("admin");
  const projects = await call("/api/demo/projects",founder); assert.equal(projects.status,200);
  const before = (await projects.json()).entries;
  assert.ok(before.length, "existing founder project");
  const projectId = before[0].project.id;
  const path = "/api/demo/attachments";
  const q = "?projectId=" + encodeURIComponent(projectId);
  // Exercise multipart parsing through the real Next server at the advertised limit.
  const bytes = Buffer.alloc(10 * 1024 * 1024, 65);
  bytes.write("%PDF-1.4\n");
  const form = new FormData(); form.set("file",new File([bytes],"Документ участка.pdf",{type:"application/pdf"}));
  const uploaded = await call(path+q,founder,{method:"POST",body:form});
  assert.equal(uploaded.status,200,await uploaded.text());
  const list = await call(path+q,founder); assert.equal(list.status,200);
  const files = (await list.json()).files; assert.equal(files.length,1);
  const id = files[0].id;
  assert.equal(files[0].size,bytes.length);
  const download = await call(path+q+"&id="+id,admin); assert.equal(download.status,200);
  assert.equal(digest(Buffer.from(await download.arrayBuffer())),digest(bytes));
  assert.notEqual((await call(path+q,investor)).status,200);
  const personal = new FormData(); personal.set("file",new File(["profile"],"profile.png",{type:"image/png"}));
  assert.equal((await call(path,investor,{method:"POST",body:personal})).status,200);
  for (const locale of ["ru","en","zh"]) {
    const page = await call(`/${locale}/app/investor/profile`,investor);
    assert.equal(page.status,200);
    assert.ok(!(await page.text()).includes("passport_sokolova.pdf"));
  }
  await stop(); await start();
  const persisted = await call(path+q+"&id="+id,founder); assert.equal(persisted.status,200);
  assert.equal(digest(Buffer.from(await persisted.arrayBuffer())),digest(bytes));
  assert.equal((await (await call("/api/demo/projects",founder)).json()).entries.length,before.length);
  assert.equal((await call(path+q+"&id="+id,founder,{method:"DELETE"})).status,204);
  assert.equal((await call(path+q+"&id="+id,founder)).status,404);
  assert.ok(!log.includes("MISSING_MESSAGE"),log);
  console.log("PASS real HTTP multipart 10 MiB, project and profile files, admin read, same project IDs, persistence after Next restart, delete; RU/EN/ZH profile responses (no browser interaction)");
  console.log("Isolated database retained:", env.ITHEURASIA_DEMO_DB_PATH);
} catch (error) {
  console.error(log); throw error;
} finally {
  try {await stop();} finally {await catalog?.stop();}
}
