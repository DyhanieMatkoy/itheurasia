import nodemailer from "nodemailer";
import { claimLeadMail, finishLeadMail, pilotDb } from "./pilot-db";

export function startPilot() {
  pilotDb();
  const { SMTP_USER, SMTP_PASS, SMTP_TO, SMTP_HOST = "smtp.mail.ru", PILOT_PUBLIC_ORIGIN } = process.env;
  if (!SMTP_USER || !SMTP_PASS || !SMTP_TO || !PILOT_PUBLIC_ORIGIN) return;

  const mailer = nodemailer.createTransport({
    host: SMTP_HOST, port: Number(process.env.SMTP_PORT || 465), secure: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
  });
  let active = false;
  const checkQueue = async () => {
    if (active) return;
    active = true;
    try {
      const lead = claimLeadMail();
      if (!lead) return;
      const attempts = lead.attempts + 1;
      try {
        const result = await mailer.sendMail({
          from: { name: "ITHEurasia", address: SMTP_USER }, to: SMTP_TO,
          subject: `[ITHEurasia] Новая заявка ${lead.id}`,
          text: `Заявка ${lead.id} сохранена. Открыть очередь: ${PILOT_PUBLIC_ORIGIN}/itheurasia/operator`,
          messageId: `<lead.${lead.id}@${new URL(PILOT_PUBLIC_ORIGIN).hostname}>`,
        });
        if (!result.accepted.length) throw new Error("Recipient not accepted");
        finishLeadMail(lead.id, "sent", attempts, Date.now());
      } catch (error) {
        const code = error && typeof error === "object" && "responseCode" in error
          ? Number(error.responseCode) : 0;
        const failed = attempts >= 8 || code >= 500;
        const delay = Math.min(60 * 2 ** (attempts - 1), 3600) * 1000;
        finishLeadMail(lead.id, failed ? "failed" : "pending", attempts, Date.now() + delay);
        console.error(`ITHEurasia SMTP attempt failed for ${lead.id} (${code || "connection"})`);
      }
    } catch (error) {
      console.error("ITHEurasia queue error", error instanceof Error ? error.name : "Unknown error");
    } finally {
      active = false;
    }
  };
  void checkQueue();
  setInterval(() => void checkQueue(), 5_000).unref();
}
