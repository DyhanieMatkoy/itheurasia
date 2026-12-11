import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";

const local = process.env.ITHEURASIA_PILOT_ORIGIN || "http://127.0.0.1:3000";
const base = "/itheurasia";
const origin = process.env.PILOT_PUBLIC_ORIGIN;
const auth = "Basic " + Buffer.from("operator:" + process.env.PILOT_OPERATOR_PASSWORD).toString("base64");
const db = new DatabaseSync(process.env.PILOT_DB_PATH);
const idOfTest = () => db.prepare("SELECT id FROM leads WHERE contact = ?").get("pilot-check@example.invalid")?.id;

const request = (path, options) => fetch(local + base + path, { redirect: "manual", ...options });
const get = (path, headers) => request(path, { headers });
const postLead = (data, originValue = origin) => request("/api/leads", {
  method: "POST",
  headers: { "content-type": "application/json", origin: originValue },
  body: JSON.stringify(data),
});
const operator = (fields) => request("/operator", {
  method: "POST",
  headers: { authorization: auth, origin },
  body: new URLSearchParams(fields),
});

if (process.argv.includes("after-restart")) {
  const id = idOfTest();
  assert.ok(id);
  const queue = await get("/operator", { authorization: auth });
  assert.equal(queue.status, 200);
  assert.ok((await queue.text()).includes(id));
  assert.equal((await operator({ action: "delete-lead", id })).status, 303);
  assert.ok(idOfTest(), "Unreviewed leads must not be deleted");
  assert.equal((await operator({ action: "review-lead", id })).status, 303);
  assert.equal((await operator({ action: "delete-lead", id })).status, 303);
  assert.equal(idOfTest(), undefined);
  console.log("Data persisted after container recreation; review and deletion work");
} else {
  const home = await get("", { "accept-language": "ru" });
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /\/itheurasia\/projects\/p-1/);
  const asset = html.match(/"([^"]+\/_next\/[^"]+\.css)"/)?.[1];
  assert.ok(asset);
  assert.equal((await fetch(local + asset)).status, 200);
  assert.equal((await get("/login")).status, 404);
  assert.equal((await get("/app/admin")).status, 404);
  assert.equal((await get("/register")).status, 404);
  assert.equal((await get("/app/investor/catalog")).status, 307);
  assert.equal((await get("/operator")).status, 401);
  const card = await get("/projects/p-1");
  assert.equal(card.status, 200);
  assert.match(await card.text(), /Оставить заявку/);

  const lead = {
    requestId: randomUUID(), projectId: "p-1", name: "Проверка пилота",
    contact: "pilot-check@example.invalid", message: "<script>synthetic</script>",
    consent: true, invite: process.env.PILOT_INVITE_CODE,
  };
  assert.equal((await postLead({ ...lead, invite: "incorrect" })).status, 403);
  assert.equal((await postLead({ ...lead, consent: false })).status, 400);
  assert.equal((await postLead(lead, "https://example.invalid")).status, 403);
  assert.equal((await postLead({ ...lead, projectId: "unpublished" })).status, 404);
  const attempts = await Promise.all([postLead(lead), postLead(lead)]);
  assert.deepEqual(attempts.map((r) => r.status), [201, 201]);
  const [first, repeated] = await Promise.all(attempts.map((r) => r.json()));
  assert.equal(first.id, repeated.id);
  assert.equal((await postLead({ ...lead, message: "Other content" })).status, 409);

  const admitted = await get("/operator", { authorization: auth });
  assert.equal(admitted.status, 200);
  const queue = await admitted.text();
  assert.ok(queue.includes(lead.contact));
  assert.ok(queue.includes("&lt;script&gt;synthetic&lt;/script&gt;"));
  const form = await operator({ action: "add-project", title: "Тестовая карточка", summary: "Описание тестовой карточки для проверки." });
  assert.equal(form.status, 303);
  const project = db.prepare("SELECT id FROM projects WHERE title = ?").get("Тестовая карточка");
  assert.equal((await get("/projects/" + project.id)).status, 200);
  assert.equal((await operator({ action: "hide-project", id: project.id })).status, 303);
  assert.equal((await get("/projects/" + project.id)).status, 404);
  assert.equal((await operator({ action: "show-project", id: project.id })).status, 303);
  assert.equal((await get("/projects/" + project.id)).status, 200);

  const state = db.prepare("SELECT attempts, mail_status, mail_due_at FROM leads WHERE id = ?");
  for (let i = 0; i < 16 && !state.get(first.id).attempts; i++) await sleep(500);
  const mail = state.get(first.id);
  assert.equal(mail.attempts, 1);
  assert.equal(mail.mail_status, "pending");
  assert.ok(mail.mail_due_at > Date.now(), "SMTP failure must leave a retry scheduled");
  console.log("Catalog, invitation, idempotency, operator actions and SMTP retry verified");
}
db.close();
