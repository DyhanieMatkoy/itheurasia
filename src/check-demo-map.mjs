import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const root = "http://127.0.0.1:3411/itheurasia-demo";
const text = await readFile(new URL("../outputs/ITHEurasia-demo-screen-map.md", import.meta.url), "utf8");
const rows = [...text.matchAll(/^\| \*\*(D-\d\d) [^*]+\*\* \| `([^\x60]+)` \|/gm)];
assert.deepEqual(rows.map((match) => match[1]), Array.from({ length: 18 }, (_, i) => `D-${String(i + 1).padStart(2, "0")}`));
const browser = await chromium.launch({ executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });

try {
  const anonymous = await browser.newPage({ viewport: { width: 390, height: 850 }, locale: "ru-RU" });
  for (const [, id, path] of rows.slice(0, 4)) {
    assert.equal((await anonymous.goto(root + (path === "/" ? "" : path), { waitUntil: "domcontentloaded" })).status(), 200, id);
    await anonymous.getByRole("heading", { level: 1 }).first().waitFor();
  }
  await anonymous.goto(root);
  assert.ok(await anonymous.getByRole("link", { name: "Войти", exact: true }).isVisible());
  await anonymous.getByRole("link", { name: "Разместить проект", exact: true }).click();
  await anonymous.waitForURL(/\/register\?role=founder$/);
  const founder = anonymous.getByRole("button", { name: /Фаундер/ });
  await founder.waitFor();
  assert.equal(await founder.getAttribute("aria-pressed"), "true");
  await anonymous.close();
  for (const [role, label] of [["founder", "Фаундер"], ["investor", "Инвестор"], ["admin", "Администратор"]]) {
    const page = await browser.newPage({ locale: "ru-RU" });
    await page.goto(root + "/login");
    await page.getByRole("button", { name: new RegExp(`${label}$`, "i") }).click();
    await page.waitForURL(new RegExp(`/app/${role}$`));
    for (const [, id, route] of rows.filter((match) => match[2].startsWith(`/app/${role}`))) {
      const path = route.replace("[id]", "p-1");
      assert.equal((await page.goto(root + path, { waitUntil: "domcontentloaded" })).status(), 200, id);
      await page.locator("main > div").first().waitFor();
      assert.ok(page.url().endsWith(path), id);
    }
    await page.close();
  }
  console.log("All 18 map routes rendered. Mobile login and founder registration shortcut verified.");
} finally {
  await browser.close();
}
