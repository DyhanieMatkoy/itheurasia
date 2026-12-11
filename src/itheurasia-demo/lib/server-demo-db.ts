import "server-only";
import { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DEMO_USERS, PROJECTS } from "./data";
import type { Role } from "./types";

export type ServerUser = { id: string; name: string; email: string; role: Role; avatar: string; contractor?: boolean };
let instance: DatabaseSync | undefined;
const seedPassword = "EurasiaDemo2026";
export const sessionCookie = "itheurasia_demo_session";
export const pendingCookie = "itheurasia_demo_pending";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const isProtectedDemo = () => process.env.ITHEURASIA_DEMO_PROTECTED === "1";
export const mailEnabled = () => process.env.ITHEURASIA_MAIL === "1";
export const operatorRestricted = () => isProtectedDemo() || mailEnabled();
const protectedTokenHash = (value: string) => isProtectedDemo()
  ? hash("protected:" + process.env.ITHEURASIA_DEMO_OPERATOR_PASSWORD + ":" + value)
  : hash(value);
function secretMatches(value: string, expected: string) {
  return timingSafeEqual(Buffer.from(hash(value), "hex"), Buffer.from(hash(expected), "hex"));
}
const token = () => randomBytes(32).toString("base64url");
function passwordHash(password: string, salt: string) { return scryptSync(password, salt, 64).toString("hex"); }
function db() {
  if (instance) return instance;
  if (process.env.ITHEURASIA_SERVER_DEMO !== "1") throw new Error("server demo mode is disabled");
  const configured = process.env.ITHEURASIA_DEMO_DB_PATH;
  if (!configured) throw new Error("ITHEURASIA_DEMO_DB_PATH is required");
  const path = resolve(configured); mkdirSync(dirname(path), { recursive: true });
  const connection = new DatabaseSync(path);
  connection.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS demo_users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, role TEXT NOT NULL, avatar TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL, verified INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS contractor_memberships (user_id TEXT PRIMARY KEY REFERENCES demo_users(id));
    CREATE TABLE IF NOT EXISTS demo_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES demo_users(id), expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS demo_pending (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES demo_users(id), expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS demo_projects (id TEXT PRIMARY KEY, founder_id TEXT NOT NULL, status TEXT NOT NULL, revision INTEGER NOT NULL, project_json TEXT NOT NULL, deleted_at TEXT, deleted_by TEXT);
    CREATE TABLE IF NOT EXISTS demo_project_reviews (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES demo_projects(id), revision INTEGER NOT NULL, decision TEXT NOT NULL, reason TEXT NOT NULL, actor_id TEXT NOT NULL REFERENCES demo_users(id), actor_name TEXT NOT NULL, at TEXT NOT NULL, project_name TEXT NOT NULL, UNIQUE(project_id,revision));
    CREATE TABLE IF NOT EXISTS catalog_subscriptions (investor_id TEXT PRIMARY KEY REFERENCES demo_users(id), start_at TEXT NOT NULL, end_at TEXT NOT NULL, price_kopecks INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS catalog_price_rules (id TEXT PRIMARY KEY, version INTEGER NOT NULL UNIQUE, scope TEXT NOT NULL, target TEXT NOT NULL, kopecks INTEGER NOT NULL, starts TEXT NOT NULL, ends TEXT NOT NULL, active INTEGER NOT NULL, author_id TEXT NOT NULL REFERENCES demo_users(id), created_at TEXT NOT NULL, disabled_by TEXT REFERENCES demo_users(id), disabled_at TEXT);
    CREATE TABLE IF NOT EXISTS catalog_orders (id TEXT PRIMARY KEY, investor_id TEXT NOT NULL REFERENCES demo_users(id), project_id TEXT NOT NULL, project_name TEXT NOT NULL, kopecks INTEGER NOT NULL, rule_id TEXT NOT NULL REFERENCES catalog_price_rules(id), rule_version INTEGER NOT NULL, scope TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL, UNIQUE(investor_id,project_id));
    CREATE TABLE IF NOT EXISTS service_requests (id TEXT PRIMARY KEY, investor_id TEXT NOT NULL REFERENCES demo_users(id), project_id TEXT NOT NULL, project_name TEXT NOT NULL, kind TEXT NOT NULL, service TEXT NOT NULL, text TEXT NOT NULL, city TEXT NOT NULL, plot TEXT NOT NULL, sample_price TEXT NOT NULL, grade TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, operation_key TEXT NOT NULL, fingerprint TEXT NOT NULL, UNIQUE(investor_id, operation_key));
    CREATE TABLE IF NOT EXISTS request_messages (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES service_requests(id), sender_id TEXT NOT NULL REFERENCES demo_users(id), text TEXT NOT NULL, created_at TEXT NOT NULL, operation_key TEXT NOT NULL, fingerprint TEXT NOT NULL, UNIQUE(request_id, sender_id, operation_key));
    CREATE TABLE IF NOT EXISTS request_actions (request_id TEXT NOT NULL REFERENCES service_requests(id), actor_id TEXT NOT NULL REFERENCES demo_users(id), operation_key TEXT NOT NULL, fingerprint TEXT NOT NULL, PRIMARY KEY(request_id,actor_id,operation_key));
    CREATE TABLE IF NOT EXISTS request_status_history (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES service_requests(id), actor_id TEXT NOT NULL REFERENCES demo_users(id), from_status TEXT, to_status TEXT NOT NULL, created_at TEXT NOT NULL);`);
  connection.exec(`
    CREATE TABLE IF NOT EXISTS app_mail (
      id TEXT PRIMARY KEY, recipient TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL,
      kind TEXT NOT NULL, expires_at INTEGER NOT NULL, next_at INTEGER NOT NULL,
      state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS app_email_challenges (
      pending_hash TEXT PRIMARY KEY REFERENCES demo_pending(token_hash) ON DELETE CASCADE,
      last_sent INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS app_migrations (id TEXT PRIMARY KEY);
  `);
  if (mailEnabled()) {
    connection.exec(`BEGIN IMMEDIATE;
      DELETE FROM demo_sessions WHERE user_id IN (SELECT id FROM demo_users WHERE role='admin')
        AND NOT EXISTS (SELECT 1 FROM app_migrations WHERE id='mail_operator_access');
      INSERT OR IGNORE INTO app_migrations VALUES ('mail_operator_access');
      COMMIT;`);
  }
  const columns = connection.prepare("PRAGMA table_info(service_requests)").all();
  if (!columns.some(column => column.name === "updated_at")) connection.exec("ALTER TABLE service_requests ADD COLUMN updated_at TEXT NOT NULL DEFAULT ''");
  connection.exec("UPDATE service_requests SET updated_at=created_at WHERE updated_at=''");
  for (const user of DEMO_USERS) {
    const salt = randomBytes(16).toString("hex");
    connection.prepare("INSERT OR IGNORE INTO demo_users (id,name,email,role,avatar,salt,password_hash,verified) VALUES (?,?,?,?,?,?,?,1)")
      .run(user.id, user.name, user.email.toLowerCase(), user.role, user.avatar, salt, passwordHash(seedPassword, salt));
  }
  const seedProject = connection.prepare("INSERT OR IGNORE INTO demo_projects (id,founder_id,status,revision,project_json) VALUES (?,?,?,?,?)");
  for (const project of PROJECTS) seedProject.run(project.id, project.founderId, project.status, 0, JSON.stringify(project));
  instance = connection; return connection;
}
function asUser(row: Record<string, unknown> | undefined): ServerUser | null {
  return row ? { id: String(row.id), name: String(row.name), email: String(row.email), role: row.role as Role, avatar: String(row.avatar), contractor: !!db().prepare("SELECT 1 FROM contractor_memberships WHERE user_id=?").get(String(row.id)) } : null;
}
function cookie(request: Request, name: string) {
  const part = (request.headers.get("cookie") || "").split(";").map(v => v.trim()).find(v => v.startsWith(`${name}=`));
  return part?.slice(name.length + 1) || "";
}
export function cookieHeader(request: Request, name: string, value: string, seconds: number) {
  const secure = isProtectedDemo() || new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  return `${name}=${value}; Path=${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? "; Secure" : ""}`;
}
export async function readDemoJson(request: Request, limit = 16_000) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new Error("invalidBody");
  if (Number(request.headers.get("content-length") || 0) > limit) throw new Error("bodyTooLarge");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("invalidBody");
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) { await reader.cancel(); throw new Error("bodyTooLarge"); }
    chunks.push(value);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new Error("invalidBody"); }
}
export function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (isProtectedDemo()) return Boolean(origin && origin === process.env.ITHEURASIA_DEMO_ORIGIN);
  const host = request.headers.get("host");
  try { return Boolean(origin && host && new URL(origin).host === host && ["http:", "https:"].includes(new URL(origin).protocol)); }
  catch { return false; }
}
export function sessionUser(request: Request) {
  const raw = cookie(request, sessionCookie); if (!raw) return null;
  const row = db().prepare("SELECT u.id,u.name,u.email,u.role,u.avatar FROM demo_sessions s JOIN demo_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.verified=1").get(protectedTokenHash(raw), Date.now());
  return asUser(row);
}
export function pendingEmail(request: Request) {
  const raw = cookie(request, pendingCookie); if (!raw) return null;
  const row = db().prepare("SELECT u.email FROM demo_pending p JOIN demo_users u ON u.id=p.user_id WHERE p.token_hash=? AND p.expires_at>? AND u.verified=0").get(protectedTokenHash(raw), Date.now());
  return row ? String(row.email) : null;
}
function createSession(userId: string) {
  const value = token(); db().prepare("INSERT INTO demo_sessions VALUES (?,?,?)").run(protectedTokenHash(value), userId, Date.now()+7*86400_000); return value;
}
export function authenticate(email: string, password: string) {
  const row = db().prepare("SELECT * FROM demo_users WHERE email=? AND verified=1").get(email.trim().toLowerCase());
  if (!row) return null;
  if (operatorRestricted() && DEMO_USERS.some(user => user.id === row.id) && (row.role === "admin" || isProtectedDemo())) {
    const operator = process.env.ITHEURASIA_DEMO_OPERATOR_PASSWORD;
    if (row.role !== "admin" || !operator || !secretMatches(password, operator)) return null;
    return { user: asUser(row)!, session: createSession(String(row.id)) };
  }
  const a = Buffer.from(passwordHash(password, String(row.salt)), "hex"); const b = Buffer.from(String(row.password_hash), "hex");
  if (a.length !== b.length || !timingSafeEqual(a,b)) return null;
  return { user: asUser(row)!, session: createSession(String(row.id)) };
}
export function loginPreset(role: Role) {
  const preset = DEMO_USERS.find(user => user.role === role); if (!preset) throw new Error("invalid");
  const row = db().prepare("SELECT * FROM demo_users WHERE id=? AND verified=1").get(preset.id);
  return { user: asUser(row)!, session: createSession(preset.id) };
}
function codeFor(pending: string) {
  const digest = createHmac("sha256", pending).update("registration-email").digest();
  return String(digest.readUInt32BE() % 1_000_000).padStart(6, "0");
}
function queueVerification(database: DatabaseSync, address: string, pending: string, expiry: number) {
  const code = codeFor(pending);
  database.prepare("INSERT INTO app_mail (id,recipient,subject,body,kind,expires_at,next_at) VALUES (?,?,?,?,?,?,?)")
    .run(randomUUID(), address, "ITHEurasia — код подтверждения / verification code",
      `Код подтверждения / Verification code: ${code}

Код действителен 10 минут. Если вы не регистрировались, проигнорируйте это письмо.
The code is valid for 10 minutes. If you did not sign up, ignore this email.`,
      "verification", expiry, Date.now());
}
export function queueOperatorNotice(database: DatabaseSync, requestId: string, reply = false) {
  const recipient = process.env.SMTP_TO;
  if (!mailEnabled() || !recipient) return;
  const subject = reply ? "ITHEurasia — новое сообщение по заявке" : "ITHEurasia — новая заявка";
  const body = `Заявка: ${requestId}
Открыть очередь: ${process.env.ITHEURASIA_PUBLIC_URL}/app/admin/requests`;
  database.prepare("INSERT INTO app_mail (id,recipient,subject,body,kind,expires_at,next_at) VALUES (?,?,?,?,?,?,?)")
    .run(randomUUID(), recipient, subject, body, "operator", Date.now() + 86400_000, Date.now());
}
export function resendVerification(request: Request) {
  if (!mailEnabled()) return true;
  const raw = cookie(request, pendingCookie);
  if (!raw) return false;
  const database = db();
  const pendingHash = protectedTokenHash(raw);
  const now = Date.now();
  database.exec("BEGIN IMMEDIATE");
  try {
    const row = database.prepare(`SELECT u.email,p.expires_at,c.last_sent,c.attempts FROM demo_pending p
      JOIN demo_users u ON u.id=p.user_id JOIN app_email_challenges c ON c.pending_hash=p.token_hash
      WHERE p.token_hash=? AND p.expires_at>? AND u.verified=0`).get(pendingHash,now);
    if (!row || Number(row.attempts) >= 5 || Number(row.last_sent) > now - 60_000) {
      database.exec("ROLLBACK");
      return false;
    }
    database.prepare("UPDATE app_email_challenges SET last_sent=? WHERE pending_hash=?").run(now,pendingHash);
    queueVerification(database,String(row.email),raw,Number(row.expires_at));
    database.exec("COMMIT");
    return true;
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
export function enroll(name: string, email: string, password: string, role: "investor" | "founder") {
  const database = db(); const address = email.trim().toLowerCase(); const now = Date.now();
  database.exec("BEGIN IMMEDIATE");
  try {
    const old = database.prepare("SELECT id,verified FROM demo_users WHERE email=?").get(address);
    if (old && Number(old.verified) === 1) throw new Error("accountExists");
    if (mailEnabled() && database.prepare("SELECT 1 FROM app_mail WHERE recipient=? AND kind='verification' AND next_at>? LIMIT 1").get(address, now-60_000)) throw new Error("mailCooldown");
    if (old) { database.prepare("DELETE FROM demo_pending WHERE user_id=?").run(String(old.id)); database.prepare("DELETE FROM demo_users WHERE id=?").run(String(old.id)); }
    const id = randomUUID(), salt = randomBytes(16).toString("hex"), pending = token();
    const avatar = DEMO_USERS.find(user => user.role === role)?.avatar || "";
    database.prepare("INSERT INTO demo_users VALUES (?,?,?,?,?,?,?,0)").run(id,name.trim(),address,role,avatar,salt,passwordHash(password,salt));
    database.prepare("INSERT INTO demo_pending VALUES (?,?,?)").run(protectedTokenHash(pending),id,now+600_000);
    if (mailEnabled()) {
      database.prepare("INSERT INTO app_email_challenges (pending_hash,last_sent) VALUES (?,?)").run(protectedTokenHash(pending),now);
      queueVerification(database,address,pending,now+600_000);
    }
    database.exec("COMMIT"); return pending;
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
export function verify(request: Request, code: string) {
  const raw = cookie(request,pendingCookie);
  const expected = isProtectedDemo() ? process.env.ITHEURASIA_DEMO_VERIFY_CODE : "123456";
  if (!raw || (!mailEnabled() && (!expected || !secretMatches(code, expected)))) return null;
  const database = db(); database.exec("BEGIN IMMEDIATE");
  try {
    const row = database.prepare("SELECT u.* FROM demo_pending p JOIN demo_users u ON u.id=p.user_id WHERE p.token_hash=? AND p.expires_at>? AND u.verified=0").get(protectedTokenHash(raw),Date.now());
    if (!row) { database.exec("ROLLBACK"); return null; }
    if (mailEnabled()) {
      const updated = database.prepare("UPDATE app_email_challenges SET attempts=attempts+1 WHERE pending_hash=? AND attempts<5").run(protectedTokenHash(raw));
      if (!updated.changes || !secretMatches(code, codeFor(raw))) {
        database.exec("COMMIT");
        return null;
      }
    }
    database.prepare("UPDATE demo_users SET verified=1 WHERE id=?").run(String(row.id));
    database.prepare("DELETE FROM demo_pending WHERE user_id=?").run(String(row.id));
    const session = createSession(String(row.id)); database.exec("COMMIT"); return { user: asUser(row)!, session };
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
export function revokeSession(request: Request) { const raw = cookie(request,sessionCookie); if (raw) db().prepare("DELETE FROM demo_sessions WHERE token_hash=?").run(protectedTokenHash(raw)); }
export function cancelPending(request: Request) { const raw = cookie(request,pendingCookie); if (raw) db().prepare("DELETE FROM demo_pending WHERE token_hash=?").run(protectedTokenHash(raw)); }
export { db as demoDb, hash as digest };
