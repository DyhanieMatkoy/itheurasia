import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { request as httpsRequest } from "node:https";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";

const publicOrigin = new URL(process.env.PILOT_PUBLIC_ORIGIN || "http://127.0.0.1:3410");
const password = process.env.PILOT_OPERATOR_PASSWORD || "local-operator";
const invite = process.env.PILOT_INVITE_CODE || "local-pilot";
const db = new DatabaseSync(process.env.PILOT_DB_PATH || new URL("./itheurasia-local/data/pilot-local.sqlite", import.meta.url).pathname.replace(/^\/(?=[A-Z]:)/i, ""));
const remote = publicOrigin.protocol === "https:";
const auth = "Basic " + Buffer.from("operator:" + password).toString("base64");
const contact = `smtp-smoke-${randomUUID()}@example.invalid`;
const base = "/itheurasia";

async function send(path, method, headers = {}, body) {
  const allHeaders = { Origin: publicOrigin.origin, ...headers };
  if (!remote) {
    const r = await fetch(publicOrigin.origin + base + path, { method, headers: allHeaders, body, redirect: "manual", signal: AbortSignal.timeout(10_000) });
    return { status: r.status, text: await r.text() };
  }
  return new Promise((resolve, reject) => {
    const req = httpsRequest({
      hostname: "192.168.0.39", port: 8443, servername: publicOrigin.hostname,
      method, path: base + path, timeout: 10_000,
      headers: { Host: publicOrigin.host, ...allHeaders },
    }, (response) => {
      let text = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { text += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, text }));
      response.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("Request timed out")));
    req.on("error", reject);
    req.end(body);
  });
}

const existing = db.prepare("SELECT id, mail_status, attempts FROM leads WHERE contact = ?");
try {
  const id = db.prepare("SELECT id FROM projects WHERE active = 1 ORDER BY example LIMIT 1").get().id;
  const created = await send("/api/leads", "POST", { "content-type": "application/json" }, JSON.stringify({
    requestId: randomUUID(), projectId: id, name: remote ? "Проверка SMTP (прод)" : "Проверка SMTP (локально)",
    contact, message: "", consent: true, invite,
  }));
  assert.equal(created.status, 201);
  const receipt = JSON.parse(created.text).id;
  for (let attempt = 0; attempt < 30; attempt++) {
    const status = existing.get(contact);
    if (status?.mail_status === "sent" || status?.attempts) break;
    await sleep(1000);
  }
  const saved = existing.get(contact);
  assert.equal(saved?.mail_status, "sent", `SMTP notification state: ${saved?.mail_status}, attempts: ${saved?.attempts}`);
  assert.equal(saved.id, receipt);
  const queue = await send("/operator", "GET", { authorization: auth });
  assert.equal(queue.status, 200);
  assert.ok(queue.text.includes(receipt) && queue.text.includes("SMTP принял"));
  console.log(`${remote ? "Production" : "Local"}: SMTP accepted [ITHEurasia] Новая заявка ${receipt}`);
} finally {
  const saved = existing.get(contact);
  try {
    if (saved) {
      for (const action of ["review-lead", "delete-lead"]) {
        const change = await send("/operator", "POST", {
          authorization: auth, "content-type": "application/x-www-form-urlencoded",
        }, new URLSearchParams({ action, id: saved.id }).toString());
        assert.equal(change.status, 303);
      }
    }
    assert.equal(existing.get(contact), undefined);
  } finally {
    if (existing.get(contact)) db.prepare("DELETE FROM leads WHERE contact = ?").run(contact);
    db.close();
  }
}
