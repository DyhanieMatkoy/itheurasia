import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const origin = "http://127.0.0.1:3410";
const root = origin + "/itheurasia";
const folder = fileURLToPath(new URL("./guide-images/", import.meta.url));
const browser = await chromium.launch({ executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });
const contact = "guide-preview@example.invalid";
const screenshot = (locator, filename) => locator.screenshot({
  path: folder + filename, animations: "disabled", scale: "css",
});

try {
  await mkdir(folder, { recursive: true });
  const context = await browser.newContext({ locale: "ru-RU", viewport: { width: 1260, height: 1000 } });
  const page = await context.newPage();
  await page.goto(root + "/projects");
  await page.evaluate(() => document.fonts.ready);
  await screenshot(page.locator("main"), "catalog.png");
  await page.getByRole("link", { name: /Киностудия/ }).click();
  await page.getByRole("heading", { name: "Оставить заявку" }).waitFor();
  const lead = page.getByRole("region", { name: "Оставить заявку" });
  await screenshot(lead, "lead-form.png");
  await page.getByLabel("Имя", { exact: true }).fill("Участник пилота");
  await page.getByLabel("Email или телефон").fill(contact);
  await page.getByLabel("Комментарий").fill("Хотел бы обсудить проект на встрече.");
  await page.getByLabel("Код приглашения").fill("local-pilot");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await page.getByRole("status").filter({ hasText: "Заявка принята" }).waitFor();
  await screenshot(lead, "receipt.png");

  const privileged = await browser.newContext({
    locale: "ru-RU", viewport: { width: 1260, height: 1000 },
    httpCredentials: { username: "operator", password: "local-operator", origin },
  });
  const admin = await privileged.newPage();
  await admin.goto(root + "/operator");
  const queue = admin.locator("article").filter({ hasText: contact });
  await screenshot(queue, "queue.png");
  await screenshot(admin.locator("section").filter({ has: admin.getByRole("heading", { name: "Каталог" }) }).locator("form").first(), "publish.png");
  await queue.getByRole("button", { name: "Отметить обработанной" }).click();
  await queue.getByRole("button", { name: "Удалить обработанную заявку" }).click();
  await queue.waitFor({ state: "detached" });

  // Observe the browser-generated request and cancel it before it reaches the server.
  const noJs = await browser.newContext({ javaScriptEnabled: false, locale: "ru-RU" });
  const staticPage = await noJs.newPage();
  await staticPage.goto(root + "/projects/p-1");
  await staticPage.getByLabel("Имя", { exact: true }).fill("Синтетический тест");
  await staticPage.getByLabel("Email или телефон").fill("audit-synthetic@example.invalid");
  await staticPage.getByLabel("Код приглашения").fill("audit-dummy-invite");
  await staticPage.getByRole("checkbox").check();
  let observed;
  await staticPage.route(
    (url) => url.pathname.endsWith("/projects/p-1") && url.searchParams.has("invite"),
    async (route) => {
      observed = new URL(route.request().url());
      assert.equal(route.request().method(), "GET");
      await route.fulfill({ status: 204 });
    },
  );
  await staticPage.getByRole("button", { name: "Отправить заявку" }).click();
  assert.equal(observed?.searchParams.get("invite"), "audit-dummy-invite");
  assert.equal(observed?.searchParams.get("contact"), "audit-synthetic@example.invalid");
  console.log("Guide screenshots captured. Browser fallback reproduced GET with synthetic contact and invite; request intercepted.");
} finally {
  await browser.close();
}
