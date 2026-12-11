import assert from "node:assert/strict";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const origin = "http://127.0.0.1:3410";
const operator = origin + "/itheurasia/operator";
const browser = await chromium.launch({ executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });

try {
  for (const policy of ["no-referrer", "same-origin"]) {
    const page = await browser.newPage({
      httpCredentials: { username: "operator", password: "local-operator", origin },
    });
    let seenOrigin;
    await page.route(operator, async (route) => {
      if (route.request().method() === "POST") {
        seenOrigin = (await route.request().allHeaders()).origin;
        // Inspect only the browser's headers; don't publish the synthetic form.
        await route.fulfill({ status: 204 });
      } else {
        const response = await route.fetch({
          headers: { authorization: "Basic " + Buffer.from("operator:local-operator").toString("base64") },
        });
        await route.fulfill({ response, headers: { ...response.headers(), "referrer-policy": policy } });
      }
    });
    await page.goto(operator);
    await page.getByLabel("Название").fill("Синтетический тест");
    await page.getByLabel("Описание").fill("Публикация этого проекта перехватывается тестом.");
    await page.getByRole("button", { name: "Опубликовать проект" }).click();
    assert.equal(seenOrigin, policy === "no-referrer" ? "null" : origin);
    console.log(`${policy}: Origin ${seenOrigin}; POST intercepted`);
    await page.close();
  }
} finally {
  await browser.close();
}
