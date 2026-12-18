import "server-only";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { DEMO_USERS } from "./data";
import { cookie, demoDb, digest, sessionCookie, sessionUser, createSession } from "./server-demo-db";
import { validateEmail, validateFreeText } from "./validation";

const random = () => randomBytes(32).toString("base64url");
export const googleCookie = "itheurasia_google_flow";
const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"), { timeoutDuration: 10_000 });
export const basePath = () => process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo";
export function googleConfig() {
  if (process.env.ITHEURASIA_GOOGLE_ENABLED !== "1") throw Error("googleUnavailable");
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const publicUrl = new URL(process.env.ITHEURASIA_PUBLIC_URL || "");
  if (!clientId?.endsWith(".apps.googleusercontent.com") || !clientSecret || publicUrl.search || publicUrl.hash || publicUrl.username || publicUrl.password ||
      publicUrl.pathname.replace(/\/$/, "") !== basePath() ||
      (publicUrl.protocol !== "https:" && !(publicUrl.protocol === "http:" && ["localhost", "127.0.0.1"].includes(publicUrl.hostname)))) throw Error("googleUnavailable");
  const root = publicUrl.origin + basePath();
  return { clientId, clientSecret, origin: publicUrl.origin, root, redirectUri: root + "/api/auth/google/callback" };
}
export function googleAvailable() { try { googleConfig(); return true; } catch { return false; } }
function database() {
  return demoDb();
}
export function flowCookie(value: string, seconds: number) {
  const config = googleConfig();
  // Only the transient OAuth cookie is Lax, so Google can return via a top-level GET.
  return `${googleCookie}=${value}; Path=${basePath()}/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=${seconds}${config.origin.startsWith("https:") ? "; Secure" : ""}`;
}
export function startGoogle(request: Request, intent: string, role: string, locale: string) {
  const config = googleConfig();
  if (!["login", "register", "link"].includes(intent) || !["investor", "founder"].includes(role) ||
      !["ru", "en", "kk", "zh", "uz", "tg", "hy", "be", "hi", "tk", "ar"].includes(locale)) throw Error("googleFailed");
  const user = sessionUser(request);
  if (intent === "link" && (!user || user.role === "admin" || DEMO_USERS.some(u => u.id === user.id))) throw Error("googleLinkRequired");
  // Avoid silently replacing an authenticated account with another account.
  if (intent !== "link" && user) throw Error("googleSignOutFirst");
  const db = database(), state = random(), browser = random(), nonce = random(), verifier = random();
  db.prepare("DELETE FROM google_flows WHERE expires_at<=?").run(Date.now());
  const previous = cookie(request, googleCookie);
  if (previous) db.prepare("DELETE FROM google_flows WHERE browser_hash=?").run(digest(previous));
  // Persist the session hash rather than depending on Strict cookies on the cross-site callback.
  // Use the same hash scheme as the session table (including protected demo pepper).
  const rawSession = cookie(request, sessionCookie);
  const sessionHash = process.env.ITHEURASIA_DEMO_PROTECTED === "1"
    ? digest("protected:" + process.env.ITHEURASIA_DEMO_OPERATOR_PASSWORD + ":" + rawSession) : digest(rawSession);
  db.prepare("INSERT INTO google_flows VALUES (?,?,?,?,?,?,?,?,?,?)").run(digest(state), digest(browser), nonce, verifier,
    intent, role, locale, intent === "link" ? sessionHash : null, intent === "link" ? user!.id : null, Date.now() + 600_000);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri, response_type: "code",
    scope: "openid email profile", state, nonce, code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256", prompt: "select_account" }).toString();
  return { url: url.href, cookie: flowCookie(browser, 600) };
}
export type GoogleFlow = { nonce: string; verifier: string; intent: string; role: "investor" | "founder"; locale: string; session_hash: string | null; user_id: string | null };
export function consumeGoogleFlow(request: Request): GoogleFlow {
  const params = new URL(request.url).searchParams;
  const state = params.get("state"), browser = cookie(request, googleCookie);
  if (!state || state.length > 200 || !browser || browser.length > 200) throw Error("googleFailed");
  const db = database();
  // DELETE RETURNING is atomic across processes. Even an unsuccessful exchange consumes the flow.
  const row = db.prepare("DELETE FROM google_flows WHERE state_hash=? AND browser_hash=? AND expires_at>? RETURNING *")
    .get(digest(state), digest(browser), Date.now());
  if (!row) throw Error("googleFailed");
  return row as unknown as GoogleFlow;
}
export async function verifyGoogleToken(idToken: string, nonce: string, key: JWTVerifyGetKey = keys) {
  const { payload } = await jwtVerify(idToken, key, { algorithms: ["RS256"], audience: googleConfig().clientId,
    issuer: ["https://accounts.google.com", "accounts.google.com"], requiredClaims: ["sub", "iat", "exp", "nonce", "email", "email_verified"], maxTokenAge: "10m" });
  if (payload.nonce !== nonce || payload.email_verified !== true || typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 255 ||
      typeof payload.email !== "string" || payload.email.length > 254 ||
      (Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== googleConfig().clientId) ||
      (payload.azp !== undefined && payload.azp !== googleConfig().clientId)) throw Error("googleFailed");
  return { subject: payload.sub, email: payload.email.trim().toLowerCase(),
    name: typeof payload.name === "string" ? payload.name.trim() : "", authoritativeEmail: payload.email.toLowerCase().endsWith("@gmail.com") || (typeof payload.hd === "string" && !!payload.hd) };
}
export async function exchangeGoogle(code: string, flow: GoogleFlow) {
  const config = googleConfig();
  const response = await fetch("https://oauth2.googleapis.com/token", { method: "POST", redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(10_000), headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: config.clientId, client_secret: config.clientSecret,
      redirect_uri: config.redirectUri, grant_type: "authorization_code", code_verifier: flow.verifier }) });
  if (!response.ok) throw Error("googleFailed");
  const data = await response.json();
  if (typeof data.id_token !== "string" || data.id_token.length > 32_000) throw Error("googleFailed");
  return verifyGoogleToken(data.id_token, flow.nonce);
}
export function finishGoogle(identity: Awaited<ReturnType<typeof verifyGoogleToken>>, flow: GoogleFlow) {
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const linked = db.prepare("SELECT user_id FROM google_identities WHERE subject=?").get(identity.subject);
    let userId: string;
    if (flow.intent === "link") {
      const current = db.prepare("SELECT u.* FROM demo_sessions s JOIN demo_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.user_id=? AND s.expires_at>? AND u.verified=1")
        .get(flow.session_hash, flow.user_id, Date.now());
      if (!current || current.role === "admin" || DEMO_USERS.some(u => u.id === current.id)) throw Error("googleLinkRequired");
      if (String(current.email).toLowerCase() !== identity.email) throw Error("googleEmailMismatch");
      if (linked && linked.user_id !== current.id) throw Error("googleAccountConflict");
      const previous = db.prepare("SELECT subject FROM google_identities WHERE user_id=?").get(String(current.id));
      if (previous && previous.subject !== identity.subject) throw Error("googleAccountConflict");
      userId = String(current.id);
      db.prepare("INSERT OR IGNORE INTO google_identities VALUES (?,?,?)").run(identity.subject, userId, Date.now());
    } else if (linked) {
      userId = String(linked.user_id);
    } else {
      // Email alone never grants access to an existing account, including pending registrations.
      if (db.prepare("SELECT id FROM demo_users WHERE email=?").get(identity.email)) throw Error("googleLinkRequired");
      if (flow.intent !== "register") throw Error("googleRegistrationRequired");
      // Google is not authoritative for consumer accounts with third-party email addresses.
      if (!identity.authoritativeEmail) throw Error("googleEmailUnsupported");
      if (!validateEmail(identity.email).ok || !validateFreeText(identity.name, { minLength: 2, maxLength: 80 }).ok) throw Error("googleProfileInvalid");
      userId = randomUUID();
      const salt = randomBytes(16).toString("hex");
      // No usable local password; password authentication compares against a 64-byte scrypt hash.
      db.prepare("INSERT INTO demo_users VALUES (?,?,?,?,?,?,?,1)").run(userId, identity.name, identity.email, flow.role, "", salt, "");
      db.prepare("INSERT INTO google_identities VALUES (?,?,?)").run(identity.subject, userId, Date.now());
    }
    const user = db.prepare("SELECT role,verified FROM demo_users WHERE id=?").get(userId);
    if (!user || Number(user.verified) !== 1 || user.role === "admin" || DEMO_USERS.some(u => u.id === userId)) throw Error("googleFailed");
    if (flow.session_hash) db.prepare("DELETE FROM demo_sessions WHERE token_hash=?").run(flow.session_hash);
    const session = createSession(userId);
    db.exec("COMMIT");
    return { session, role: String(user.role) };
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}
