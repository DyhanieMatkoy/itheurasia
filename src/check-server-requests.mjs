import { startTestProjectCatalog } from "./test-project-catalog-server.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const src = dirname(fileURLToPath(import.meta.url));
const standalone = process.env.ITHEURASIA_TEST_STANDALONE || join(src,"itheurasia-demo/.next/standalone");
const directory = resolve(process.env.ITHEURASIA_DEMO_TEST_DIR || join(src,".tui-cmd","server-tests",randomUUID()));
mkdirSync(directory,{recursive:true});
const origin="http://127.0.0.1:3414", root=origin+"/itheurasia-demo", endpoint=root+"/api/demo/requests";
const env={...process.env,ITHEURASIA_SERVER_DEMO:"1",ITHEURASIA_DEMO_DB_PATH:join(directory,"demo.sqlite"),HOSTNAME:"127.0.0.1",PORT:"3414",NODE_ENV:"production"};
let server, projectCatalog;
async function start() {
  await new Promise((resolve,reject) => {const socket=createServer();socket.once("error",reject);socket.listen(3414,"127.0.0.1",()=>socket.close(resolve));});
  server=spawn(process.execPath,["server.js"],{cwd:standalone,env,stdio:"ignore",windowsHide:true});
  for(let i=0;i<80;i++){if(server.exitCode!==null)throw Error("Server exited");try{if((await fetch(root+"/login")).ok)return;}catch{}await delay(250);}
  throw Error("Server did not start");
}
async function stop() {
  if(!server || server.exitCode!==null || server.signalCode!==null)return;
  const exited=new Promise(resolve=>server.once("exit",resolve)); server.kill();
  await Promise.race([exited,delay(5000)]);
  if(server.exitCode===null && server.signalCode===null)throw Error("Server did not stop");
}
const browser=await chromium.launch({executablePath:process.env.ITHEURASIA_TEST_CHROMIUM});
const contexts=[];
async function context(){const ctx=await browser.newContext({locale:"ru-RU"});contexts.push(ctx);return ctx;}
async function register(ctx,email) {
  const p=await ctx.newPage();p.setDefaultTimeout(15000);await p.goto(root+"/register?role=investor");
  const form=p.locator("form").first();await form.locator("input").nth(0).fill("Тестовый инвестор");await form.locator("input").nth(1).fill(email);await form.locator("input").nth(2).fill("PilotDemo286351");await form.locator("input").nth(3).fill("PilotDemo286351");await form.locator('button[type="submit"]').click();
  await p.waitForURL(/\/verify$/);for(let i=0;i<6;i++)await p.locator('input[inputmode="numeric"]').nth(i).fill(String(i+1));await p.locator('form button[type="submit"]').click();await p.waitForURL(/\/app\/investor$/);return p;
}
async function post(ctx,body){return ctx.request.post(endpoint,{headers:{origin},data:body});}
try {
  projectCatalog = await startTestProjectCatalog(env.ITHEURASIA_DEMO_DB_PATH);
  env.ITHEURASIA_PROJECT_CATALOG_URL = projectCatalog.url;
  await start();
  const unauth=await context();assert.equal((await unauth.request.get(endpoint)).status(),401);
  const attackerPage=await unauth.newPage(); await attackerPage.goto(root+"/login");
  await attackerPage.evaluate(() => localStorage.setItem("itheurasia-demo-session",JSON.stringify({id:"u-adm-1",role:"admin"})));
  assert.equal((await unauth.request.get(endpoint)).status(),401);
  const suffix=randomUUID();const investor=await context();const page=await register(investor,`person-${suffix}@example.invalid`);
  await page.evaluate(() => localStorage.setItem("itheurasia-demo-monetization-v1",JSON.stringify({requests:[{id:"untrusted",projectName:"OLD BROWSER RECORD"}]})));
  assert.equal((await (await investor.request.get(endpoint)).json()).requests.length,0);
  const other=await context();await register(other,`other-${suffix}@example.invalid`);
  const operator=await context();const op=await operator.newPage();await op.goto(root+"/login");await op.getByRole("button",{name:/Администратор$/i}).click();await op.waitForURL(/\/app\/admin$/);
  await page.goto(root+"/app/investor/catalog");await page.getByRole("button",{name:"Включить тестовый доступ"}).click(); await page.getByRole("heading",{name:/Каталог/}).waitFor();
  await page.goto(root+"/app/investor/requests?project=p-1");
  await page.getByLabel("Город").fill("Астрахань");await page.getByLabel("Участок").fill("Участок 42");await page.getByLabel("Текст запроса").fill("Нужны материалы по участку");await page.getByRole("button",{name:"Отправить запрос"}).click();await page.getByText("Заявка отправлена оператору.").waitFor();
  const mine=(await (await investor.request.get(endpoint)).json()).requests;assert.equal(mine.length,1);const requestId=mine[0].id;
  await page.route("**/api/demo/requests", route => route.request().method()==="POST" ? route.abort() : route.continue());
  await page.getByLabel("Ответ по заявке").fill("Повтор после сбоя");await page.getByRole("button",{name:"Отправить ответ"}).click();await page.getByText(/Не удалось подтвердить сохранение/).waitFor();
  assert.equal(await page.getByLabel("Ответ по заявке").inputValue(),"Повтор после сбоя");
  await page.unroute("**/api/demo/requests");await page.getByRole("button",{name:"Отправить ответ"}).click();await page.getByLabel("Переписка по заявке").getByText("Повтор после сбоя").waitFor();
  assert.equal((await other.request.get(endpoint+"?id="+requestId)).status(),404);
  assert.equal((await post(other,{action:"reply",id:requestId,text:"foreign",operationKey:randomUUID()})).status(),404);
  assert.equal((await post(investor,{action:"status",id:requestId,status:"Выполнена",operationKey:randomUUID()})).status(),403);
  assert.equal((await post(investor,{action:"status",id:requestId,status:"Выполнена",operationKey:randomUUID(),role:"admin"})).status(),400);
  assert.equal((await unauth.request.post(endpoint,{headers:{origin},data:{action:"reply",id:requestId,text:"x",operationKey:randomUUID()}})).status(),401);
  assert.equal((await investor.request.post(endpoint,{headers:{origin:"https://attacker.invalid"},data:{action:"reply",id:requestId,text:"x",operationKey:randomUUID()}})).status(),403);
  const message={action:"reply",id:requestId,text:"Уточните марку",operationKey:randomUUID()};assert.equal((await post(operator,message)).status(),200);assert.equal((await post(operator,message)).status(),200);assert.equal((await post(operator,{...message,text:"другой текст"})).status(),409);
  const status={action:"status",id:requestId,status:"Нужно уточнение",operationKey:randomUUID()};assert.equal((await post(operator,status)).status(),200);assert.equal((await post(operator,status)).status(),200);
  assert.equal((await post(operator,{action:"grade",id:requestId,grade:"М300",operationKey:randomUUID()})).status(),200);
  const create={action:"create",operationKey:randomUUID(),projectId:"p-1",projectName:"Silk Road Film Studios",kind:"research",service:"Экспертиза",text:"Провести экспертизу",city:"",plot:"",samplePrice:"",grade:""};
  const first=await post(investor,create);const second=await post(investor,create);assert.equal(first.status(),200);assert.equal((await first.json()).id,(await second.json()).id);
  const separate=await context();const secondPage=await separate.newPage();await secondPage.goto(root+"/login");const login=secondPage.locator("form").first();await login.locator('input[type="email"]').fill(`person-${suffix}@example.invalid`);await login.locator('input[type="password"]').fill("PilotDemo286351");await login.locator('button[type="submit"]').click();await secondPage.waitForURL(/\/app\/investor$/);await secondPage.goto(root+"/app/investor/requests");await secondPage.getByRole("button",{name:/Silk Road.*Материалы/}).click();await secondPage.getByText("Уточните марку").waitFor();await secondPage.getByText(/М300/).waitFor();
  await secondPage.route("**/api/demo/requests", route => route.abort());
  await secondPage.reload(); await secondPage.getByText(/Не удалось загрузить заявки/).waitFor();
  await secondPage.unroute("**/api/demo/requests"); await secondPage.getByRole("button",{name:"Повторить"}).click();
  await secondPage.getByRole("button",{name:/Silk Road.*Материалы/}).waitFor();
  const before=await (await investor.request.get(endpoint+"?id="+requestId)).json();assert.equal(before.requests[0].messages.length,2);assert.equal(before.requests[0].history.length,2);assert.ok(before.requests[0].updatedAt);
  await stop();await start();
  const after=await (await separate.request.get(endpoint+"?id="+requestId)).json();assert.equal(after.requests[0].grade,"М300");assert.equal(after.requests[0].messages[0].text,"Повтор после сбоя");assert.equal(after.requests[0].messages[1].text,"Уточните марку");assert.equal(after.requests[0].history.length,2);assert.equal((await (await separate.request.get(endpoint)).json()).requests.length,2);
  await stop(); env.ITHEURASIA_SERVER_DEMO=""; await start();
  assert.equal((await unauth.request.post(root+"/api/demo/auth",{headers:{origin},data:{action:"preset",role:"admin"}})).status(),503);
  console.log("Server accounts, two investors, operator, repeated actions, cross-browser login, authorization, disabled mode and restart passed");
} finally {await browser.close();try { await stop(); } finally { await projectCatalog?.stop(); }}
