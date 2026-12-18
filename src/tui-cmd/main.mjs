import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { startTestProjectCatalog } from "../test-project-catalog-server.mjs";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const src = join(root, "src");
const node = process.execPath;
const npmCli = process.env.ITHEURASIA_NPM_CLI || join(process.env.APPDATA || "", "npm", "node_modules", "npm", "bin", "npm-cli.js");
const taskRoot = join(src, ".tui-cmd");
const defaultHost = "kassir@192.168.0.39";
const names = { demo: "Приложение /itheurasia", pilot: "Рабочий пилот /itheurasia" };
const specs = {
  demo: { dir: "itheurasia-demo", port: 3412, route: "/itheurasia-demo/login", activation: "tui-cmd/activate-app.sh" },
  pilot: { dir: "eurasia-marketplace", port: 3413, route: "/itheurasia", activation: "tui-cmd/activate-pilot.sh" },
};
const common = ["app", "components", "i18n", "lib", "messages", "public", "Dockerfile", ".dockerignore", "package.json", "package-lock.json", "next.config.ts", "middleware.ts", "tsconfig.json"];

function run(file, args, options = {}) {
  const result = spawnSync(file, args, { stdio: "inherit", cwd: root, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${file} завершился с кодом ${result.status}`);
}
function rejectLinks(path) {
  const stat = lstatSync(path);
  if (stat.isSymbolicLink()) throw new Error(`Символическая ссылка в исходниках: ${path}`);
  if (stat.isDirectory()) for (const name of readdirSync(path)) rejectLinks(join(path, name));
}
function digest(path) { return createHash("sha256").update(readFileSync(path)).digest("hex"); }
function plan(target, host) {
  console.log(`Цель: ${names[target]}`);
  console.log(`Исходники: ${join(src, specs[target].dir)}`);
  console.log(`Сборка: изолированная копия в ${taskRoot}; npm ci; next build`);
  console.log(`Проверка: отдельный процесс 127.0.0.1:${specs[target].port}, тестовая база/аккаунты`);
  if (target === "demo") console.log("Каталог проектов: FastAPI и Alembic на томе приложения /itheurasia.");
  console.log(`Архив с SHA-256 и скриптом отката; SSH: ${host || "<указать пользователя и сервер>"}`);
  console.log(target === "demo" ? "Публикация на /itheurasia; контейнер и база пилота сохраняются для отката." : "При deploy: загрузка архива, проверка SHA-256, docker build на сервере, активация со smoke-проверкой и откатом.");
  console.log(target === "demo" ? "Маршрут Caddy переключается на новое приложение; SMTP и база пилота не меняются." : "SMTP-конфигурация и база пилота сохраняются.");
}
async function freePort(port) {
  await new Promise((ok, fail) => { const server = createServer(); server.once("error", fail); server.listen(port, "127.0.0.1", () => server.close(ok)); });
}
async function waitReady(url, child) {
  for (let i=0; i<80; i++) {
    if (child.exitCode !== null || child.signalCode !== null) throw new Error(`Тестовый сервер завершился: ${child.exitCode}`);
    try { const r = await fetch(url, { signal: AbortSignal.timeout(1000), headers: { "accept-language": "ru" } }); if (r.ok) return; } catch {}
    await delay(250);
  }
  throw new Error(`Тестовый сервер недоступен: ${url}`);
}
async function stopChild(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise(resolve => child.once("exit", resolve));
  child.kill();
  await Promise.race([exited, delay(3000)]);
  if (child.exitCode === null && child.signalCode === null) throw new Error("Не удалось остановить тестовый сервер");
}
function chromePath() {
  if (process.env.ITHEURASIA_TEST_CHROMIUM) return process.env.ITHEURASIA_TEST_CHROMIUM;
  return ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
}
async function prepare(target) {
  if (!existsSync(npmCli)) throw new Error("Не найден npm-cli.js; задайте ITHEURASIA_NPM_CLI.");
  const spec = specs[target];
  await freePort(spec.port);
  const label = `${target}-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0,14)}-${randomBytes(4).toString("hex")}`;
  const dir = join(taskRoot, label), source = join(dir, "source"), origin = join(src, spec.dir);
  mkdirSync(source, { recursive: true });
  for (const name of [...common, ...(target === "pilot" ? ["instrumentation.ts"] : ["protected-server.mjs", "demo-snapshot.mjs", "Dockerfile.site", "instrumentation.ts"])]) {
    const from = join(origin, name);
    if (!existsSync(from)) throw new Error(`Отсутствует обязательный файл: ${from}`);
    rejectLinks(from); cpSync(from, join(source, name), { recursive: true, errorOnExist: true });
  }
  writeFileSync(join(dir, "activate.sh"), readFileSync(join(src, spec.activation), "utf8").replace(/\r\n/g, "\n"));
  const archive = join(dir, `${label}.tar.gz`);
  const archiveEntries = ["source", "activate.sh"];
  const projectCatalogSource = join(dir, "project-catalog");
  if (target === "demo") {
    mkdirSync(projectCatalogSource);
    for (const name of ["Dockerfile", "requirements.txt", "alembic.ini", "database.py", "main.py", "migrations"]) {
      cpSync(join(src, "project-catalog", name), join(projectCatalogSource, name), {
        recursive: true, filter: path => !path.split(/[\\/]/).includes("__pycache__"),
      });
    }
    archiveEntries.push("project-catalog");
  }
  run("tar.exe", ["-czf", archive, "-C", dir, ...archiveEntries]);
  const sha = digest(archive);
  const env = { ...process.env, PATH: `${dirname(node)}${process.platform === "win32" ? ";" : ":"}${process.env.PATH || ""}`, NEXT_TELEMETRY_DISABLED: "1" };
  console.log(`Архив: ${archive}\nSHA-256: ${sha}`);
  run(node, [npmCli, "ci", "--no-audit", "--no-fund"], { cwd: source, env });
  run(node, [npmCli, "run", "build"], { cwd: source, env });
  const standalone = join(source, ".next", "standalone");
  cpSync(join(source, ".next", "static"), join(standalone, ".next", "static"), { recursive: true });
  cpSync(join(source, "public"), join(standalone, "public"), { recursive: true });
  const base = `http://127.0.0.1:${spec.port}`;
  const testEnv = { ...env, ITHEURASIA_SERVER_DEMO: "1", ITHEURASIA_DEMO_DB_PATH: join(dir, "demo-test.sqlite"), PORT: String(spec.port), HOSTNAME: "127.0.0.1", NODE_ENV: "production", ITHEURASIA_DEMO_ORIGIN: base, ITHEURASIA_PILOT_ORIGIN: base, PILOT_PUBLIC_ORIGIN: base, PILOT_DB_PATH: join(dir, "pilot-test.sqlite"), PILOT_INVITE_CODE: "stage-invitation", PILOT_OPERATOR_PASSWORD: "stage-secret", SMTP_HOST: "127.0.0.1", SMTP_PORT: "1", SMTP_USER: "sender@example.invalid", SMTP_PASS: "stage-no-mail", SMTP_TO: "recipient@example.invalid" };
  if (target === "demo") {
    delete testEnv.ITHEURASIA_DEMO_PROTECTED;
    const chrome = chromePath(); if (!chrome) throw new Error("Не найден Chrome или Edge; задайте ITHEURASIA_TEST_CHROMIUM.");
    testEnv.ITHEURASIA_TEST_CHROMIUM = chrome;
    testEnv.ITHEURASIA_TEST_STANDALONE = standalone;
    testEnv.ITHEURASIA_TEST_DEMO_SOURCE = source;
    testEnv.ITHEURASIA_DEMO_TEST_DIR = join(dir, "server-requests-test");
    testEnv.ITHEURASIA_MONETIZATION_TEST_DIR = join(dir, "server-monetization-test");
    testEnv.ITHEURASIA_PUBLICATION_TEST_DIR = join(dir, "server-publication-test");
  }
  const catalogue = target === "demo" ? await startTestProjectCatalog(testEnv.ITHEURASIA_DEMO_DB_PATH, projectCatalogSource) : undefined;
  if (catalogue) testEnv.ITHEURASIA_PROJECT_CATALOG_URL = catalogue.url;
  const server = spawn(node, ["server.js"], { cwd: standalone, env: testEnv, stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
  let errors=""; server.stderr.on("data", chunk => { errors = (errors + chunk.toString()).slice(-4000); });
  try {
    await waitReady(base + spec.route, server);
    if (target === "demo") {
      run(testEnv.ITHEURASIA_PYTHON || "python", [join(src, "check-shared-project-storage.py")], { env: testEnv });
      run(testEnv.ITHEURASIA_PYTHON || "python", [join(src, "check-document-import.py")], { env: testEnv });
      for (const name of ["check-attachments.cjs", "check-attachments-http.mjs", "check-email-company.cjs", "check-google-oauth.cjs", "check-protected-demo.mjs", "check-demo-pricing.mjs", "check-itheurasia-demo.mjs", "check-demo-monetization.mjs", "check-project-catalog.mjs", "check-project-workflow.mjs", "check-project-validation.mjs", "check-server-requests.mjs", "check-server-monetization.mjs", "check-server-publication.mjs"]) run(node, [join(src, name)], { env: testEnv });
    } else {
      run(node, [join(src, "check-pilot.mjs")], { env: testEnv });
    }
  } catch (error) { if (errors) console.error(errors); throw error; }
  finally { try { await stopChild(server); } finally { await catalogue?.stop(); } }
  if (digest(archive) !== sha) throw new Error("Архив изменился после сборки");
  writeFileSync(join(dir, "verified.json"), JSON.stringify({ target, archive, sha256: sha, testedAt: new Date().toISOString() }, null, 2));
  console.log("Сборка и проверки завершены; работающий локальный стенд не перезапускался.");
  return { target, archive, sha };
}
async function publish(release, host) {
  if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$/.test(host || "")) throw new Error("Укажите SSH-адрес вида user@host без дополнительных параметров.");
  if (digest(release.archive) !== release.sha) throw new Error("Архив изменился после проверок.");
  const image = `itheurasia-site:${release.target}-${release.sha.slice(0,16)}`;
  const remoteName = `${release.target}-${release.sha}.tar.gz`;
  console.log(`Публикация: ${names[release.target]}\nSSH: ${host}\nОбраз: ${image}\nSHA-256: ${release.sha}`);
  if (release.target === "demo") {
    run("python", [join(src, "tui-cmd", "publish-app.py"), release.archive, release.sha, host]);
    return;
  }
  const opts = ["-o", "StrictHostKeyChecking=yes", "-o", "BatchMode=yes"];
  run("ssh.exe", [...opts, host, "mkdir -p itheurasia-site/releases"]);
  run("scp.exe", [...opts, release.archive, `${host}:itheurasia-site/releases/${remoteName}`]);
  const script = readFileSync(join(src, "tui-cmd", "remote-deploy.sh"), "utf8").replace(/\r\n/g, "\n");
  const result = spawnSync("ssh.exe", [...opts, host, `bash -s -- ${release.target} ${release.sha}`], { input: script, cwd: root, stdio: ["pipe", "inherit", "inherit"] });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Развёртывание завершилось с кодом ${result.status}; проверьте сообщение сервера и состояние отката.`);
  console.log("Публикация и серверная smoke-проверка завершены.");
}
async function menu() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  console.log("\nITHEurasia — сборка и публикация\n1. Собрать и проверить демо\n2. Собрать и проверить пилот\n3. Собрать и опубликовать демо\n4. Собрать и опубликовать пилот\n0. Выход");
  const choice = (await rl.question("Выберите пункт: ")).trim();
  const target = ({"1":"demo","2":"pilot","3":"demo","4":"pilot"})[choice];
  if (!target) { rl.close(); if (choice !== "0") throw new Error("Неизвестный пункт"); return; }
  const host = ["3","4"].includes(choice) ? defaultHost : "";
  rl.close();
  if (["3", "4"].includes(choice) && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$/.test(host)) throw new Error("Укажите SSH-адрес вида user@host.");
  plan(target, host);
  const release = await prepare(target);
  if (["3", "4"].includes(choice)) await publish(release, host);
}
async function main() {
  const args = process.argv.slice(2);
  if (!args.length) { if (!process.stdin.isTTY) throw new Error("Меню требует терминал; используйте --help."); await menu(); return; }
  if (args[0] === "--help") { console.log("itheurasia.cmd [build|deploy] [demo|pilot] [--host user@host] [--dry-run]\nБез аргументов открывается меню. Deploy всегда собирает и проверяет пакет перед публикацией."); return; }
  const [action, target] = args;
  if (!specs[target] || !["build", "deploy"].includes(action)) throw new Error("Используйте --help.");
  const idx = args.indexOf("--host"), host = idx >= 0 ? args[idx+1] : defaultHost;
  if (action === "deploy" && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$/.test(host || "")) throw new Error("Для deploy нужен --host user@host.");
  plan(target, host); if (args.includes("--dry-run")) return;
  const release = await prepare(target); if (action === "deploy") await publish(release, host);
}
main().catch(error => { console.error(`Ошибка: ${error.message}`); process.exitCode = 1; });
