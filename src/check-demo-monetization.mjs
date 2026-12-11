import assert from "node:assert/strict";
import {chromium} from "./local-runtime/node_modules/playwright/index.mjs";
const root=(process.env.ITHEURASIA_DEMO_ORIGIN||"http://127.0.0.1:3411")+"/itheurasia-demo";
const browser=await chromium.launch({executablePath:process.env.ITHEURASIA_TEST_CHROMIUM});const context=await browser.newContext({locale:"ru-RU"});const page=await context.newPage();const main=page.locator("main");page.setDefaultTimeout(15000);
async function role(name,role){await page.goto(root+"/ru/login");await page.getByRole("button",{name:new RegExp(`${name}$`,"i")}).click();await page.waitForURL(new RegExp(`/app/${role}$`));}
async function go(path){await page.goto(root+path,{waitUntil:"domcontentloaded"});}
try{
 await role("Инвестор","investor");await go("/app/investor/catalog");
 const activate=main.getByRole("button",{name:"Включить тестовый доступ"});const catalog=main.getByRole("heading",{name:/Каталог/});await activate.or(catalog).first().waitFor();if(await activate.count())await activate.click();await catalog.waitFor();
 await go("/app/investor/projects/p-1");await main.getByText("Цену необходимо уточнить у оператора.").waitFor();
 await role("Администратор","admin");await go("/app/admin/content");await main.getByRole("button",{name:"Цены"}).click();
 await main.getByLabel("Цена, ₽").fill("500");await main.getByLabel("Начало").fill("2020-01-01");await main.getByRole("button",{name:"Сохранить правило"}).click();await main.getByText("Правило сохранено.").waitFor();
 await main.getByRole("button",{name:"Сохранить правило"}).click();await main.getByText(/Период пересекается/).waitFor();
 await role("Инвестор","investor");await go("/app/investor/projects/p-1");await main.getByText(/500.00/).waitFor();await main.getByRole("button",{name:"Подтвердить тестовый заказ"}).click();await main.getByText(/не оплачен/).waitFor();await page.reload();await main.getByText(/500.00/).waitFor();
 let record=await (await page.request.get(root+"/api/demo/monetization?view=quote&id=p-1")).json();assert.equal(record.order.kopecks,50000);assert.equal(record.order.ruleVersion,1);
 await role("Администратор","admin");await go("/app/admin/content");await main.getByRole("button",{name:"Цены"}).click();await main.getByRole("button",{name:"Отключить правило #1"}).click();await main.getByLabel("Цена, ₽").fill("700");await main.getByLabel("Начало").fill("2020-01-01");await main.getByRole("button",{name:"Сохранить правило"}).click();await main.getByText("Правило сохранено.").waitFor();
 await role("Инвестор","investor");await go("/app/investor/projects/p-1");await main.getByText(/500.00/).waitFor();record=await (await page.request.get(root+"/api/demo/monetization?view=quote&id=p-1")).json();assert.equal(record.order.kopecks,50000);
 await go("/en/app/investor/projects/p-1");await main.getByRole("heading",{name:"Test project review"}).waitFor();await main.getByText(/unpaid/).waitFor();await main.getByRole("link",{name:/Request materials or research/}).click();await main.getByRole("heading",{name:"Requests to operator"}).waitFor();
 console.log("Server-backed catalog, trial, pricing rule, test order and English UI passed");
}finally{await browser.close();}
