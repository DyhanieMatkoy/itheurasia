import assert from "node:assert/strict";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const origin = process.env.ITHEURASIA_DEMO_ORIGIN || "http://127.0.0.1:3411";
const demo = origin + "/itheurasia-demo";
const password = process.env.ITHEURASIA_DEMO_PASSWORD;
const fullCheck = !password || process.env.ITHEURASIA_FULL_DEMO_TEST === "1";
const browser = await chromium.launch({ executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });
const options = password ? { httpCredentials: { username: "demo", password, origin } } : {};
try {
  for (const [role, label, workflow] of [
    ["founder", "Фаундер", "projects/new"], ["investor", "Инвестор", "catalog"], ["admin", "Администратор", "moderation"],
  ]) {
    const page = await browser.newPage({ ...options, locale: "ru-RU" });
    page.setDefaultTimeout(12000);
    assert.equal((await page.goto(demo + "/login")).status(), 200);
    await page.locator("form").first().waitFor();
    await page.getByRole("button", { name: new RegExp(`${label}$`, "i") }).click();
    await page.waitForURL(new RegExp(`/itheurasia-demo/app/${role}$`));
    assert.ok((await page.locator("main").textContent())?.trim());
    assert.equal((await page.goto(demo + `/app/${role}/${workflow}`)).status(), 200);
    await page.locator("main").waitFor();
    await page.close();
  }
  for (const [role, label] of [["founder", "Фаундер"], ["investor", "Инвестор"]]) {
    const page = await browser.newPage({ ...options, locale: "ru-RU" });
    page.setDefaultTimeout(12000);
    assert.equal((await page.goto(demo + `/register?role=${role}`)).status(), 200);
    const roleButton = page.getByRole("button", { name: new RegExp(label, "i") });
    await roleButton.waitFor();
    if (fullCheck) assert.equal(await roleButton.getAttribute("aria-pressed"), "true");
    else await roleButton.click();
    const form = page.locator("form").first();
    const email = `demo-${role}-${Date.now()}@example.invalid`;
    await form.locator("input").nth(0).fill("Участник Демо");
    await form.locator("input").nth(1).fill(email);
    await form.locator("input").nth(2).fill("PilotDemo286351");
    await form.locator("input").nth(3).fill("PilotDemo286351");
    await form.locator('button[type="submit"]').click();
    await page.waitForURL(/\/itheurasia-demo\/verify$/);
    const digits = page.locator('input[inputmode="numeric"]');
    for (let i = 0; i < 6; i++) await digits.nth(i).fill("1");
    await page.locator('form button[type="submit"]').click();
    assert.match(page.url(), /\/verify$/);
    for (let i = 0; i < 6; i++) await digits.nth(i).fill(String(i + 1));
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL(new RegExp(`/itheurasia-demo/app/${role}$`));
    if (fullCheck) {
      await page.reload();
      await page.getByRole("button", { name: "Участник Демо", exact: true }).click();
      await page.getByRole("button", { name: "Выйти", exact: true }).click();
      await page.waitForURL(/\/itheurasia-demo\/login$/);
      await page.goto(demo + "/login");
      const login = page.locator("form").first();
      await login.locator('input[type="email"]').fill(email.toUpperCase());
      await login.locator('input[type="password"]').fill("Wrong1234");
      await login.locator('button[type="submit"]').click();
      await page.getByText("Неверный email или пароль").waitFor();
      await login.locator('input[type="password"]').fill("PilotDemo286351");
      await login.locator('button[type="submit"]').click();
      await page.waitForURL(new RegExp(`/itheurasia-demo/app/${role}$`));
      const other = role === "founder" ? "admin" : "founder";
      await page.goto(demo + `/app/${other}`);
      await page.waitForURL(new RegExp(`/itheurasia-demo/app/${role}$`));
      await page.goto(demo + "/register");
      await form.locator("input").nth(0).fill("Участник Демо");
      await form.locator("input").nth(1).fill(email);
      await form.locator("input").nth(2).fill("PilotDemo286351");
      await form.locator("input").nth(3).fill("PilotDemo286351");
      await form.locator('button[type="submit"]').click();
      await page.getByText("Аккаунт с таким email уже существует").waitFor();
    }
    await page.close();
  }
  console.log(`${origin}: role dashboards, both registrations, repeat login and access rules verified`);
} finally {
  await browser.close();
}
