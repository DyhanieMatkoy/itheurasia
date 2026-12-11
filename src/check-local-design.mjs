import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const origin = "http://127.0.0.1:3410";
const root = origin + "/itheurasia";
const output = fileURLToPath(new URL("../outputs/", import.meta.url));
const browser = await chromium.launch({ headless: true, executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });

async function checkSurface(page) {
  const result = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    gradients: Array.from(document.querySelectorAll("*")).some((node) =>
      [null, "::before", "::after"].some((pseudo) => getComputedStyle(node, pseudo).backgroundImage.includes("gradient"))),
  }));
  assert.ok(result.scroll <= result.viewport, JSON.stringify(result));
  assert.equal(result.gradients, false);
}

try {
  await mkdir(output, { recursive: true });
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "ru-RU" });
  const page = await desktop.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  assert.equal((await page.goto(root)).status(), 200);
  await page.getByRole("heading", { name: "Проекты Евразии" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await checkSurface(page);
  await page.screenshot({ path: output + "itheurasia-local.png", fullPage: true, animations: "disabled" });

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: "ru-RU",
  });
  const phone = await mobile.newPage();
  assert.equal((await phone.goto(root)).status(), 200);
  await checkSurface(phone);
  await phone.screenshot({ path: fileURLToPath(new URL("./itheurasia-mobile.png", import.meta.url)), fullPage: true, animations: "disabled" });
  await phone.getByRole("link", { name: /Киностудия/ }).click();
  await phone.getByRole("heading", { name: /Киностудия/ }).waitFor();
  await checkSurface(phone);

  await page.getByRole("link", { name: /Киностудия/ }).click();
  await page.getByRole("heading", { name: "Оставить заявку" }).waitFor();
  await checkSurface(page);
  await page.screenshot({ path: fileURLToPath(new URL("./itheurasia-project.png", import.meta.url)), fullPage: true, animations: "disabled" });
  await page.getByRole("combobox", { name: "Язык сайта" }).selectOption("en");
  await page.waitForURL(/\/en\/projects\/p-1$/);
  await page.getByRole("heading", { name: "Send an inquiry" }).waitFor();
  const contact = `layout-${randomUUID()}@example.invalid`;
  await page.getByLabel("Name", { exact: true }).fill("Проверка локального дизайна");
  await page.getByLabel("Email or phone").fill(contact);
  await page.getByLabel("Invitation code").fill("local-pilot");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send inquiry" }).click();
  await page.getByRole("status").filter({ hasText: "Inquiry received" }).waitFor();

  const operator = await browser.newContext({
    viewport: { width: 1440, height: 900 }, locale: "ru-RU",
    httpCredentials: { username: "operator", password: "local-operator", origin },
  });
  const queue = await operator.newPage();
  assert.equal((await queue.goto(root + "/operator")).status(), 200);
  const item = queue.locator("article").filter({ hasText: contact });
  await item.waitFor();
  await checkSurface(queue);
  for (const name of ["Отметить обработанной", "Удалить обработанную заявку"]) {
    const [post] = await Promise.all([
      queue.waitForResponse((response) => response.url() === root + "/operator" && response.request().method() === "POST"),
      item.getByRole("button", { name }).click(),
    ]);
    assert.equal(post.status(), 303, "Operator submission failed");
  }
  await item.waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log("Desktop and mobile rendering, language switch, inquiry and operator queue passed");
} finally {
  await browser.close();
}
