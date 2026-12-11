import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { request } from "node:https";
import { DatabaseSync } from "node:sqlite";

const publicOrigin = new URL(process.env.PILOT_PUBLIC_ORIGIN);
const authorization = "Basic " + Buffer.from("operator:" + process.env.PILOT_OPERATOR_PASSWORD).toString("base64");
const contact = `pilot-smoke-${randomUUID()}@example.invalid`;
const db = new DatabaseSync(process.env.PILOT_DB_PATH);
assert.ok(!process.env.SMTP_TO, "This smoke test assumes email delivery is off");

function send(path, { method = "GET", headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: "192.168.0.39", port: 8443, servername: publicOrigin.hostname,
      method, path: "/itheurasia" + path, timeout: 8000,
      headers: { Host: publicOrigin.host, Origin: publicOrigin.origin, ...headers },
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

const projectId = db.prepare("SELECT id FROM projects WHERE active = 1 ORDER BY example LIMIT 1").get().id;
let stored;
try {
  const result = await send("/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      requestId: randomUUID(), projectId, name: "Проверка после релиза",
      contact, message: "", consent: true, invite: process.env.PILOT_INVITE_CODE,
    }),
  });
  assert.equal(result.status, 201);
  const id = JSON.parse(result.text).id;
  const queue = await send("/operator", { headers: { authorization } });
  assert.equal(queue.status, 200);
  assert.ok(queue.text.includes(id) && queue.text.includes(contact));
} finally {
  stored = db.prepare("SELECT id FROM leads WHERE contact = ?").get(contact);
  try {
    if (stored) {
      for (const action of ["review-lead", "delete-lead"]) {
        const result = await send("/operator", {
          method: "POST",
          headers: { authorization, "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ action, id: stored.id }).toString(),
        });
        assert.equal(result.status, 303);
      }
    }
    assert.equal(db.prepare("SELECT id FROM leads WHERE contact = ?").get(contact), undefined);
  } finally {
    // Keep the production queue clean if the HTTP cleanup itself breaks.
    db.prepare("DELETE FROM leads WHERE contact = ?").run(contact);
    db.close();
  }
}
assert.ok(stored, "No persisted lead");
console.log("Production HTTPS → form API → SQLite → operator passed; synthetic lead removed");
