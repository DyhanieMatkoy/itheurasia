// Isolated security tests. Synthetic signed JWTs exercise validation only;
// the production provider endpoints are never replaced with a fake OAuth server.
const assert = require("node:assert/strict");
const { readFileSync, mkdtempSync, mkdirSync } = require("node:fs");
const { join, resolve, dirname } = require("node:path");
const Module = require("node:module");
const { spawnSync } = require("node:child_process");
const source = resolve(process.env.ITHEURASIA_TEST_DEMO_SOURCE || join(__dirname, "itheurasia-demo"));
const requireSource = Module.createRequire(join(source, "package.json"));
const ts = requireSource("typescript");
const work = resolve(__dirname, "../work/google-oauth-tests");
mkdirSync(work, { recursive: true });
const runDir = mkdtempSync(join(work, "run-"));
process.env.ITHEURASIA_SERVER_DEMO = "1";
process.env.ITHEURASIA_DEMO_DB_PATH = join(runDir, "test.sqlite");
const catalog = join(__dirname, "project-catalog");
const deps = [join(catalog, ".deps"), join(__dirname, "work-catalog", ".deps")].find(path => require("node:fs").existsSync(path));
const migrationEnv = {...process.env, PYTHONPATH:[deps, process.env.PYTHONPATH].filter(Boolean).join(require("node:path").delimiter)};
const migrated = spawnSync(process.env.ITHEURASIA_PYTHON || "python", ["-m", "alembic", "upgrade", "head"], {cwd:catalog,env:migrationEnv,stdio:"inherit"});
if (migrated.error || migrated.status !== 0) throw migrated.error || Error("Migration failed");
process.env.ITHEURASIA_PUBLIC_URL = "http://127.0.0.1:3418/itheurasia-demo";
process.env.ITHEURASIA_GOOGLE_ENABLED = "1";
process.env.GOOGLE_CLIENT_ID = "security-test.apps.googleusercontent.com";
process.env.GOOGLE_CLIENT_SECRET = "test-only-never-sent";
delete process.env.ITHEURASIA_DEMO_PROTECTED;
delete process.env.ITHEURASIA_MAIL;
delete process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH;
const originalLoad = Module._load;
Module._load = function (id, parent, main) {
  if (id === "server-only") return {};
  if (id.startsWith("@/")) return originalLoad.call(this, join(source, id.slice(2)), parent, main);
  return originalLoad.call(this, id, parent, main);
};
require.extensions[".ts"] = function (module, filename) {
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
  });
  module._compile(compiled.outputText, filename);
};
const oauth = require(join(source, "lib/google-oauth.ts"));
const auth = require(join(source, "lib/server-demo-db.ts"));
const startRoute = require(join(source, "app/api/auth/google/start/route.ts"));
const callbackRoute = require(join(source, "app/api/auth/google/callback/route.ts"));
const { SignJWT, generateKeyPair } = requireSource("jose");
const root = process.env.ITHEURASIA_PUBLIC_URL;
const request = (path = "/start", cookies = "") => new Request(root + "/api/auth/google" + path, { headers: { cookie: cookies } });
let checks = 0;
function rejects(fn, error) { assert.throws(fn, new RegExp(error)); checks++; }
function consume(start, browserCookie = start.cookie.split(";")[0]) {
  const state = new URL(start.url).searchParams.get("state");
  return oauth.consumeGoogleFlow(request("/callback?state=" + state, browserCookie));
}
function flow(intent = "register", role = "investor", session = "") {
  return consume(oauth.startGoogle(request("/start", session), intent, role, "en"));
}
function localAccount(email, role = "investor") {
  const pending = auth.enroll("Local Account", email, "StrongPass7825", role);
  return auth.verify(new Request(root, { headers: { cookie: `${auth.pendingCookie}=${pending}` } }), "123456");
}
const identity = (subject, email) => ({ subject, email, name: "Google User", authoritativeEmail: true });
async function main() {
  delete process.env.ITHEURASIA_GOOGLE_ENABLED;
  assert.equal(oauth.googleAvailable(), false); checks++;
  rejects(() => oauth.startGoogle(request(), "login", "investor", "en"), "googleUnavailable");
  process.env.ITHEURASIA_GOOGLE_ENABLED = "1";
  for (const publicUrl of ["http://evil.example/itheurasia-demo", "https://ok.example/wrong", "https://u:p@ok.example/itheurasia-demo"]) {
    process.env.ITHEURASIA_PUBLIC_URL = publicUrl; assert.equal(oauth.googleAvailable(), false); checks++;
  }
  process.env.ITHEURASIA_PUBLIC_URL = root;
  assert.equal(oauth.googleConfig().redirectUri, root + "/api/auth/google/callback"); checks++;
  for (const [intent, role, locale] of [["link", "investor", "en"], ["register", "admin", "en"], ["register", "founder", "//evil.example"]]) {
    rejects(() => oauth.startGoogle(request(), intent, role, locale), "google");
  }
  const start = oauth.startGoogle(request(), "register", "founder", "kk");
  const params = new URL(start.url).searchParams;
  assert.equal(new URL(start.url).origin, "https://accounts.google.com");
  assert.equal(params.get("scope"), "openid email profile");
  assert.equal(params.get("code_challenge_method"), "S256");
  assert.ok(start.cookie.includes("HttpOnly; SameSite=Lax"));
  assert.ok(!start.url.includes(process.env.GOOGLE_CLIENT_SECRET)); checks += 5;
  rejects(() => consume(start, "itheurasia_google_flow=wrong-browser"), "googleFailed");
  const saved = consume(start);
  assert.equal(saved.role, "founder"); assert.equal(saved.locale, "kk");
  assert.equal(require("node:crypto").createHash("sha256").update(saved.verifier).digest("base64url"), params.get("code_challenge")); checks += 3;
  rejects(() => consume(start), "googleFailed");
  const expired = oauth.startGoogle(request(), "login", "investor", "en");
  auth.demoDb().prepare("UPDATE google_flows SET expires_at=0").run();
  rejects(() => consume(expired), "googleFailed");
  const replaced = oauth.startGoogle(request(), "login", "investor", "en");
  oauth.startGoogle(request("/start", replaced.cookie.split(";")[0]), "login", "investor", "en");
  rejects(() => consume(replaced), "googleFailed");

  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const now = Math.floor(Date.now() / 1000);
  const claims = { sub: "google-subject-1", email: "member@gmail.com", email_verified: true, name: "Google User", nonce: "nonce-1",
    iss: "https://accounts.google.com", aud: process.env.GOOGLE_CLIENT_ID, iat: now, exp: now + 300 };
  async function signed(overrides) { return new SignJWT({ ...claims, ...overrides }).setProtectedHeader({ alg: "RS256" }).sign(privateKey); }
  const good = await signed({});
  assert.equal((await oauth.verifyGoogleToken(good, "nonce-1", async () => publicKey)).subject, claims.sub); checks++;
  for (const overrides of [{ aud: "other-client" }, { iss: "https://evil.example" }, { exp: now - 1 }, { email_verified: false }, { nonce: "wrong" },
    { azp: "other-client" }, { aud: [claims.aud, "other-client"] }, { sub: "" }, { iat: now + 100 }, { email: 123 }]) {
    await assert.rejects(() => signed(overrides).then(token => oauth.verifyGoogleToken(token, "nonce-1", async () => publicKey))); checks++;
  }
  const otherKeys = await generateKeyPair("RS256");
  await assert.rejects(() => oauth.verifyGoogleToken(good, "nonce-1", async () => otherKeys.publicKey)); checks++;

  const founder = oauth.finishGoogle(identity("new-founder", "founder@gmail.com"), saved);
  const founderRequest = new Request(root, { headers: { cookie: `${auth.sessionCookie}=${founder.session}` } });
  assert.equal(auth.sessionUser(founderRequest).role, "founder"); checks++;
  assert.equal(auth.authenticate("founder@gmail.com", ""), null); checks++;
  // The stable sub wins even when Google email changes, and role cannot be changed by a login.
  const again = oauth.finishGoogle(identity("new-founder", "changed@gmail.com"), flow("login"));
  assert.equal(again.role, "founder"); checks++;
  rejects(() => oauth.finishGoogle(identity("missing", "new@gmail.com"), flow("login")), "googleRegistrationRequired");
  rejects(() => oauth.finishGoogle({ ...identity("third-party", "user@example.org"), authoritativeEmail: false }, flow()), "googleEmailUnsupported");
  rejects(() => oauth.finishGoogle({ ...identity("bad-name", "badname@gmail.com"), name: "https://spam.com" }, flow()), "googleProfileInvalid");
  const local = localAccount("member@gmail.com");
  const localCookie = `${auth.sessionCookie}=${local.session}`;
  rejects(() => oauth.finishGoogle(identity("existing-email", "member@gmail.com"), flow()), "googleLinkRequired");
  rejects(() => oauth.startGoogle(request("/start", localCookie), "register", "investor", "en"), "googleSignOutFirst");
  const mismatch = flow("link", "investor", localCookie);
  rejects(() => oauth.finishGoogle(identity("other-email", "other@gmail.com"), mismatch), "googleEmailMismatch");
  const linked = oauth.finishGoogle(identity("existing-email", "member@gmail.com"), flow("link", "investor", localCookie));
  assert.equal(auth.sessionUser(new Request(root, { headers: { cookie: localCookie } })), null); checks++;
  const linkedCookie = `${auth.sessionCookie}=${linked.session}`;
  assert.equal(auth.sessionUser(new Request(root, { headers: { cookie: linkedCookie } })).id, local.user.id); checks++;
  rejects(() => oauth.finishGoogle(identity("different-sub", "member@gmail.com"), flow("link", "investor", linkedCookie)), "googleAccountConflict");
  const revokedFlow = flow("link", "investor", linkedCookie);
  auth.revokeSession(new Request(root, { headers: { cookie: linkedCookie } }));
  rejects(() => oauth.finishGoogle(identity("existing-email", "member@gmail.com"), revokedFlow), "googleLinkRequired");
  const admin = auth.loginPreset("admin"), preset = auth.loginPreset("investor");
  for (const account of [admin, preset]) rejects(() => oauth.startGoogle(request("/start", `${auth.sessionCookie}=${account.session}`), "link", "investor", "en"), "googleLinkRequired");
  auth.enroll("Pending User", "pending@gmail.com", "StrongPass7825", "investor");
  rejects(() => oauth.finishGoogle(identity("pending-sub", "pending@gmail.com"), flow()), "googleLinkRequired");

  let response = await startRoute.POST(new Request(root + "/api/auth/google/start", { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json" }, body: JSON.stringify({ intent: "login", role: "investor", locale: "en" }) }));
  assert.equal(response.status, 403); checks++;
  response = await startRoute.POST(new Request(root + "/api/auth/google/start", { method: "POST", headers: { origin: new URL(root).origin, "content-type": "application/json" }, body: JSON.stringify({ intent: "register", role: "admin", locale: "en" }) }));
  assert.equal(response.status, 400); checks++;
  response = await callbackRoute.GET(request("/callback?state=unknown&code=untrusted"));
  assert.equal(response.status, 303); assert.match(response.headers.get("location"), /googleError=googleFailed/); checks += 2;
  const cancelled = oauth.startGoogle(request(), "login", "investor", "en");
  const cancelledState = new URL(cancelled.url).searchParams.get("state");
  response = await callbackRoute.GET(request("/callback?state=" + cancelledState + "&error=access_denied", cancelled.cookie.split(";")[0]));
  assert.match(response.headers.get("location"), /\/en\/login\?googleError=googleCancelled$/); checks++;
  rejects(() => consume(cancelled), "googleFailed");
  process.env.ITHEURASIA_PUBLIC_URL = "https://abitek.su:18443/itheurasia-demo";
  assert.match(oauth.flowCookie("value", 600), /; Secure$/); checks++;
  assert.match(auth.cookieHeader(new Request(process.env.ITHEURASIA_PUBLIC_URL), auth.sessionCookie, "value", 600), /SameSite=Strict.*; Secure$/); checks++;
  console.log(`Google OAuth security checks: ${checks} passed. Isolated DB: ${runDir}`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
