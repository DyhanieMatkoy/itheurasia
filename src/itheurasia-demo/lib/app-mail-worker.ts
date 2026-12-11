import { createTransport } from "nodemailer";
import { demoDb, mailEnabled } from "./server-demo-db";

export function startMailWorker() {
  if (!mailEnabled()) return;
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !SMTP_TO) {
    console.error("ITHEurasia mail: missing SMTP configuration");
    return;
  }
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
  });
  let busy = false;
  async function sendNext() {
    if (busy) return;
    busy = true;
    try {
      const db = demoDb();
      const now = Date.now();
      db.prepare("UPDATE app_mail SET state='expired', body='' WHERE state='pending' AND expires_at<=?").run(now);
      const item = db.prepare("SELECT * FROM app_mail WHERE state='pending' AND next_at<=? ORDER BY next_at, rowid LIMIT 1").get(now);
      if (!item) return;
      try {
        const result = await transport.sendMail({
          from: {name: "ITHEurasia", address: SMTP_USER!},
          to: String(item.recipient), subject: String(item.subject), text: String(item.body),
        });
        if (!result.accepted.length) throw new Error("recipient rejected");
        db.prepare("UPDATE app_mail SET state='sent', body='' WHERE id=?").run(String(item.id));
      } catch (error) {
        const attempt = Number(item.attempts) + 1;
        const state = attempt >= 5 ? "failed" : "pending";
        db.prepare("UPDATE app_mail SET attempts=?, next_at=?, state=?, body=CASE WHEN ?='failed' THEN '' ELSE body END WHERE id=?")
          .run(attempt, Date.now() + 15000 * 2 ** (attempt - 1), state, state, String(item.id));
        console.error("ITHEurasia mail attempt failed", error && typeof error === "object" && "code" in error ? error.code : "unknown");
      }
    } catch { console.error("ITHEurasia mail queue unavailable"); }
    finally { busy = false; }
  }
  void sendNext();
  setInterval(sendNext, 2000).unref();
}
