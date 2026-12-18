import assert from "node:assert/strict";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

// Run against an isolated, migrated demo database with the project catalogue running.
const origin = process.env.ITHEURASIA_DEMO_ORIGIN || "http://127.0.0.1:3411";
const root = origin + "/itheurasia-demo";
const browser = await chromium.launch({ executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: "en-US" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const check = async () => {
      await page.waitForTimeout(300);
      const state = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }));
      assert.equal(state.theme, "eurasia", page.url());
      assert.ok(state.scroll <= state.width, `${page.url()}: ${state.scroll} > ${state.width}`);
    };
    await page.goto(root + "/en");
    await page.getByRole("button", { name: "Colour theme" }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Eurasia", exact: true }).filter({ visible: true }).click();
    await check();
    await page.getByRole("button", { name: "Colour theme" }).filter({ visible: true }).click();
    const item = page.getByRole("button", { name: "Aqua · light" }).filter({ visible: true });
    const rect = await item.boundingBox();
    assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width, "palette menu is clipped");
    await page.goto(root + "/en/register?role=founder");
    await check();
    const form = page.locator("form").first();
    await form.locator("input").nth(0).fill("Palette Test");
    await form.locator("input").nth(1).fill(`palette-${width}-${Date.now()}@example.invalid`);
    await form.locator("input").nth(2).fill("PilotDemo286351");
    await form.locator("input").nth(3).fill("PilotDemo286351");
    await form.locator('button[type="submit"]').click();
    await page.waitForURL(/\/verify$/);
    await check();
    const digits = page.locator('input[inputmode="numeric"]');
    for (let i = 0; i < 6; i++) await digits.nth(i).fill(String(i + 1));
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL(/\/app\/founder$/);
    await check();
    await page.reload();
    await check();
    await page.getByRole("button", { name: "Palette Test", exact: true }).click();
    await page.getByRole("button", { name: "Colour theme" }).click();
    await page.getByRole("button", { name: "Original", exact: true }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "original");
    await page.goto(root + "/en");
    assert.equal(await page.locator(".standard-home").evaluate((el) => getComputedStyle(el).display), "block");
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("Eurasia palette: mobile/desktop menu, registration, persistence and switching verified");
} finally {
  await browser.close();
}
