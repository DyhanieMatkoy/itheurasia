import assert from "node:assert/strict";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const origin = process.env.ITHEURASIA_DEMO_ORIGIN || "http://127.0.0.1:3411";
const root = origin + "/itheurasia-demo";
const password = process.env.ITHEURASIA_DEMO_PASSWORD;
const browser = await chromium.launch({ executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });
const context = await browser.newContext({
  locale: "ru-RU",
  ...(password ? { httpCredentials: { username: "demo", password, origin } } : {}),
});
const page = await context.newPage();
const main = page.locator("main");
const title = "Тестовый проект Евразии";
const revisionTitle = "Тестовый проект Евразии обновлён";
const returned = "Уточните описание рынка.";
const rejected = "Проект не подходит для текущего набора.";
const close = new Date(Date.now() + 40 * 86400_000).toISOString().slice(0, 10);
page.setDefaultTimeout(12_000);

async function role(name, route) {
  await page.goto(root + "/login", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: new RegExp(`${name}$`, "i") }).click();
  await page.waitForURL(new RegExp(`/app/${route}$`));
}

async function next() {
  await main.getByRole("button", { name: /Далее/ }).click();
}

async function submitProject(name) {
  await page.locator("#project-name").fill(name);
  await page.locator("#project-short").fill("Краткое описание тестового проекта.");
  await next();
  await page.locator("#project-long").fill("В рамках пилота команда изучает потребности компаний в совместной логистике и ведёт переговоры с участниками рынка.");
  await next();
  await page.locator("#project-close").fill(close);
  await next();
  await next();
  await main.getByRole("button", { name: /Отправить на модерацию/ }).click();
}

async function openQueue() {
  await page.goto(root + "/app/admin/moderation", { waitUntil: "domcontentloaded" });
}

try {
  await role("Фаундер", "founder");
  await page.goto(root + "/app/founder/projects/new");
  await page.locator("#project-name").fill(title);
  await main.getByRole("button", { name: "Сохранить черновик" }).click();
  await main.getByRole("heading", { name: title }).waitFor();
  const projectPath = new URL(page.url()).pathname.replace("/itheurasia-demo", "");
  const id = projectPath.split("/").at(-1);
  await page.reload();
  await main.getByText("Черновик", { exact: true }).waitFor();

  await role("Инвестор", "investor");
  await page.goto(root + `/app/investor/projects/${id}`);
  await main.getByRole("button", {name: "Включить тестовый доступ"}).or(main.getByText("Нет данных")).first().waitFor();
  if (await main.getByRole("button", {name: "Включить тестовый доступ"}).count()) await main.getByRole("button", {name: "Включить тестовый доступ"}).click();
  await main.getByText("Нет данных").waitFor();

  await role("Фаундер", "founder");
  await page.goto(root + projectPath);
  await main.getByRole("link", { name: "Редактировать проект" }).click();
  assert.equal(await page.locator("#project-name").inputValue(), title);
  await submitProject(title);
  await main.getByText("На модерации", { exact: true }).waitFor();

  await role("Администратор", "admin");
  await openQueue();
  let project = main.locator("article").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  await project.getByRole("button", { name: "Запросить правки" }).click();
  await project.locator("textarea").fill(returned);
  await project.getByRole("button", { name: "Запросить правки" }).click();
  await project.waitFor({ state: "detached" });
  await main.getByRole("button", { name: "История решений" }).click();
  await main.getByText(returned, { exact: true }).waitFor();

  await role("Фаундер", "founder");
  await page.goto(root + projectPath);
  await main.getByText(returned, { exact: true }).waitFor();
  await main.getByRole("link", { name: "Редактировать проект" }).click();
  await submitProject(revisionTitle);
  await main.getByText("На модерации", { exact: true }).waitFor();

  await role("Инвестор", "investor");
  await page.goto(root + `/app/investor/projects/${id}`);
  await main.getByText("Нет данных").waitFor();

  await role("Администратор", "admin");
  await openQueue();
  project = main.locator("article").filter({ has: page.getByRole("heading", { name: revisionTitle, exact: true }) });
  await project.getByRole("button", { name: "Одобрить и опубликовать" }).click();
  await project.waitFor({ state: "detached" });
  await main.getByRole("button", { name: "История решений" }).click();
  await main.getByText(returned, { exact: true }).waitFor();
  await main.getByRole("heading", { name: revisionTitle }).waitFor();

  await role("Инвестор", "investor");
  await page.goto(root + "/app/investor/catalog");
  await main.getByPlaceholder("Поиск").fill(revisionTitle);
  await main.getByRole("link", { name: new RegExp(revisionTitle) }).click();
  await page.waitForURL(`**/app/investor/projects/${id}`);
  await main.getByRole("heading", { name: revisionTitle }).waitFor();
  const amountInput = main.locator('input[type="number"]');
  const invest = main.getByRole("button", {name: /Подтвердить инвестицию/});
  await amountInput.fill("1"); await invest.click();
  await main.getByText(/Введите целую сумму/).waitFor();
  await amountInput.fill("999999999"); await invest.click();
  await main.getByText(/Введите целую сумму/).waitFor();
  await amountInput.fill("50000"); await invest.click();
  await main.getByText(/Тестовая заявка сохранена/).waitFor();
  assert.equal(await invest.isDisabled(), true);
  await page.reload();
  await main.getByText(/Заявка на этот проект уже есть/).waitFor();
  await page.goto(root + "/app/investor/deals");
  await main.getByText(revisionTitle, {exact: true}).waitFor();
  await page.goto(root + "/app/investor");
  assert.ok(await main.getByText(revisionTitle, {exact: true}).count() >= 1);
  const savedDeals = await page.evaluate(() => JSON.parse(localStorage.getItem("itheurasia-demo-deals-v1")));
  assert.equal(savedDeals.filter(d => d.projectId === id).length, 1);
  await page.goto(root + `/app/investor/projects/${id}`);
  await main.getByRole("link", {name: /Сообщения/}).click();
  await main.getByRole("heading", {name: revisionTitle}).waitFor();
  assert.equal(await main.getByRole("button", {name: "Отправить"}).isDisabled(), true);
  await main.getByLabel("Сообщение").fill("Вопрос по проекту");
  await main.getByRole("button", {name: "Отправить"}).click();
  await main.getByText("Вопрос по проекту", {exact:true}).waitFor();
  await page.waitForFunction(() => !!localStorage.getItem("itheurasia-demo-chat-v1"));
  await page.reload(); await main.getByText("Вопрос по проекту", {exact:true}).waitFor();
  await role("Фаундер", "founder");
  await page.goto(root + "/app/founder/chat");
  await main.getByLabel("Поиск диалогов").fill("НЕСУЩЕСТВУЮЩИЙ");
  await main.getByText("Диалоги не найдены").waitFor();
  await main.getByLabel("Поиск диалогов").fill(revisionTitle.toUpperCase());
  await main.getByText("Непрочитанных: 1").waitFor();
  await main.getByRole("button", {name: new RegExp(revisionTitle)}).click();
  await main.getByText("Вопрос по проекту", {exact:true}).waitFor();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("itheurasia-demo-chat-v1"))[0].messages[0].readAt);
  await main.getByLabel("Сообщение").fill("Ответ фаундера");
  await main.getByRole("button", {name: "Отправить"}).click();
  await main.getByLabel("История сообщений").getByText("Ответ фаундера", {exact:true}).waitFor();
  await role("Инвестор", "investor");
  await page.goto(root + "/app/investor/chat");
  await main.getByRole("button", {name: new RegExp(revisionTitle)}).click();
  await main.getByText("Ответ фаундера", {exact:true}).waitFor();
  await main.getByText(/Прочитано/).waitFor();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("itheurasia-demo-chat-v1"))[0].messages[1].readAt);
  await page.goto(root + "/en/app/investor/chat");
  await main.getByRole("heading", {name: "Messages"}).waitFor();
  await main.getByLabel("Search conversations").fill(revisionTitle.toUpperCase());
  await main.getByRole("button", {name: new RegExp(revisionTitle)}).click();
  await main.getByLabel("Message history").getByText("Ответ фаундера", {exact:true}).waitFor();
  await main.getByText(/Read/).waitFor();
  await page.goto(root + "/ru/app/investor/chat");
  await page.goto(root + "/register?role=investor");
  const registration = page.locator("form").first();
  await registration.locator("input").nth(0).fill("Второй инвестор");
  await registration.locator("input").nth(1).fill(`other-investor-${Date.now()}@example.invalid`);
  await registration.locator("input").nth(2).fill("PilotDemo286351");
  await registration.locator("input").nth(3).fill("PilotDemo286351");
  await registration.locator('button[type="submit"]').click();
  await page.waitForURL(/\/verify$/);
  for (let i = 0; i < 6; i++) await page.locator('input[inputmode="numeric"]').nth(i).fill(String(i + 1));
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(/\/app\/investor$/);
  await page.goto(root + "/app/investor/deals");
  assert.equal(await main.getByText(revisionTitle, {exact:true}).count(), 0);
  await page.goto(root + "/app/investor/chat");
  assert.equal(await main.getByText("Вопрос по проекту", {exact:true}).count(), 0);
  assert.equal(await main.getByRole("button", {name: new RegExp(revisionTitle)}).count(), 0);
  await page.goto(root + `/app/investor/projects/${id}`);
  await main.getByRole("button", {name: "Включить тестовый доступ"}).click();
  assert.equal(await main.getByRole("button", {name: /Подтвердить инвестицию/}).isDisabled(), false);
  await page.goto(root + `/en/app/investor/projects/${id}`);
  await main.getByText("This is a test request; no money will be transferred.").waitFor();
  await main.locator('input[type="number"]').fill("1");
  await main.getByRole("button", {name: /Confirm investment/}).click();
  await main.getByText("Enter a whole amount between the minimum contribution and the project target.").waitFor();
  await page.goto(root + "/ru/app/investor");

  await role("Фаундер", "founder");
  await page.goto(root + "/app/founder/projects/new");
  const declineTitle = "Тестовый отклоняемый проект";
  await submitProject(declineTitle);
  const open = main.getByRole("link", { name: /Открыть проект/ });
  const declinedPath = (await open.getAttribute("href")).replace("/itheurasia-demo", "");
  await role("Администратор", "admin");
  await openQueue();
  const decline = main.locator("article").filter({ has: page.getByRole("heading", { name: declineTitle, exact: true }) });
  await decline.getByRole("button", { name: "Отклонить" }).click();
  await decline.locator("textarea").fill(rejected);
  await decline.getByRole("button", { name: "Отклонить" }).click();
  await decline.waitFor({ state: "detached" });
  await role("Фаундер", "founder");
  await page.goto(root + declinedPath);
  await main.getByText(rejected, { exact: true }).waitFor();
  assert.equal(await main.getByRole("link", { name: "Редактировать проект" }).count(), 0);
  await page.goto(root + "/app/founder");
  const search = main.getByRole("textbox", {name: "Поиск проектов"});
  await search.fill("НЕСУЩЕСТВУЮЩИЙ ПРОЕКТ");
  await main.getByText("Проекты не найдены.").waitFor();
  await search.fill(revisionTitle.toUpperCase());
  await main.getByRole("link", {name: new RegExp(revisionTitle)}).waitFor();
  await main.getByRole("button", {name: `Удалить проект: ${revisionTitle}`}).click();
  await main.getByRole("button", {name: "Отмена"}).click();
  assert.equal(await main.getByRole("link", {name: new RegExp(revisionTitle)}).count(), 1);
  await main.getByRole("button", {name: `Удалить проект: ${revisionTitle}`}).click();
  await main.getByRole("button", {name: "Подтвердить удаление"}).click();
  await main.getByText("Проекты не найдены.").waitFor();
  await page.reload();
  await main.getByRole("textbox", {name: "Поиск проектов"}).fill(revisionTitle);
  await main.getByText("Проекты не найдены.").waitFor();
  await page.goto(root + projectPath);
  await main.getByText("Нет данных").waitFor();
  await role("Инвестор", "investor");
  await page.goto(root + `/app/investor/projects/${id}`);
  await main.getByText("Нет данных").waitFor();
  await page.goto(root + "/app/investor/deals");
  await main.getByText(revisionTitle, {exact: true}).waitFor();
  await page.goto(root + "/app/investor");
  assert.ok(await main.getByText(revisionTitle, {exact: true}).count() >= 1);
  await page.goto(root + "/app/investor/chat");
  await main.getByRole("button", {name: new RegExp(revisionTitle)}).click();
  await main.getByText("Ответ фаундера", {exact:true}).waitFor();
  console.log("Project workflow, search, deletion, persistence and related history passed");
} finally {
  await browser.close();
}


