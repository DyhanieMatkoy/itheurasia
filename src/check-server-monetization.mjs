import { startTestProjectCatalog } from "./test-project-catalog-server.mjs";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {spawn} from "node:child_process";
import {DatabaseSync} from "node:sqlite";
import {mkdirSync} from "node:fs";
import {createServer} from "node:net";
import {dirname,join,resolve} from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {fileURLToPath} from "node:url";
import {chromium} from "./local-runtime/node_modules/playwright/index.mjs";
const src=dirname(fileURLToPath(import.meta.url));
const standalone=process.env.ITHEURASIA_TEST_STANDALONE||join(src,"itheurasia-demo/.next/standalone");
const dir=resolve(process.env.ITHEURASIA_MONETIZATION_TEST_DIR||join(src,".tui-cmd","monetization-tests",randomUUID()));mkdirSync(dir,{recursive:true});
const dbPath=join(dir,"demo.sqlite"),origin="http://127.0.0.1:3414",root=origin+"/itheurasia-demo",api=root+"/api/demo/monetization",auth=root+"/api/demo/auth";
const env={...process.env,ITHEURASIA_SERVER_DEMO:"1",ITHEURASIA_DEMO_DB_PATH:dbPath,HOSTNAME:"127.0.0.1",PORT:"3414",NODE_ENV:"production"};let server, projectCatalog;
async function start(){await new Promise((ok,fail)=>{const s=createServer();s.once("error",fail);s.listen(3414,"127.0.0.1",()=>s.close(ok));});server=spawn(process.execPath,["server.js"],{cwd:standalone,env,stdio:"ignore",windowsHide:true});for(let i=0;i<80;i++){if(server.exitCode!==null)throw Error("server exited");try{if((await fetch(root+"/login")).ok)return;}catch{}await delay(250);}throw Error("server unavailable");}
async function stop(){if(!server||server.exitCode!==null||server.signalCode!==null)return;const done=new Promise(ok=>server.once("exit",ok));server.kill();await Promise.race([done,delay(5000)]);if(server.exitCode===null&&server.signalCode===null)throw Error("server did not stop");}
const browser=await chromium.launch({executablePath:process.env.ITHEURASIA_TEST_CHROMIUM});
async function ctx(){return browser.newContext({locale:"en-US"});}
async function post(context,url,body){return context.request.post(url,{headers:{origin},data:body});}
async function user(context,n){const email=`mono-${n}-${randomUUID()}@example.invalid`,password="PilotDemo286351";let r=await post(context,auth,{action:"register",name:"Demo Participant",email,password,confirm:password,role:"investor"});assert.equal(r.status(),200);r=await post(context,auth,{action:"verify",code:"123456"});assert.equal(r.status(),200);return {email,password,user:(await r.json()).user};}
async function get(context,view,id){return context.request.get(api+`?view=${view}`+(id?`&id=${id}`:""));}
async function makeRule(admin,scope,target,kopecks){const r=await post(admin,api,{action:"addRule",scope,target,kopecks,from:"2020-01-01",to:""});assert.equal(r.status(),200);return (await r.json()).rule;}
try{
 projectCatalog = await startTestProjectCatalog(env.ITHEURASIA_DEMO_DB_PATH); env.ITHEURASIA_PROJECT_CATALOG_URL = projectCatalog.url;
 await start();const unauth=await ctx(),investor=await ctx(),second=await ctx(),third=await ctx(),admin=await ctx();
 assert.equal((await get(unauth,"catalog")).status(),401);
 const a=await user(investor,"a");await user(second,"b");await user(third,"c");assert.equal((await post(admin,auth,{action:"preset",role:"admin"})).status(),200);
 const browserPage=await investor.newPage();await browserPage.goto(root+"/login");
 await browserPage.evaluate(()=>localStorage.setItem("itheurasia-demo-monetization-v1",JSON.stringify({subscriptions:[{investorId:"anything",start:"2000-01-01",end:"2999-01-01"}]})));
 assert.equal((await get(investor,"catalog")).status(),403);assert.equal((await get(investor,"catalog","p-1")).status(),403);assert.equal((await (await get(investor,"state")).json()).subscription,null);
 assert.equal((await post(investor,api,{action:"trial"})).status(),200);assert.equal((await post(second,api,{action:"trial"})).status(),200);assert.equal((await post(third,api,{action:"trial"})).status(),200);
 const sub=(await (await get(investor,"state")).json()).subscription;assert.equal(sub.priceKopecks,10000);assert.equal((await (await post(investor,api,{action:"trial"})).json()).subscription.start,sub.start);
 assert.equal((await get(investor,"catalog","not-published-browser-draft")).status(),404);assert.equal((await get(investor,"quote","not-published-browser-draft")).status(),404);assert.equal((await post(investor,api,{action:"addRule",scope:"catalog",target:"*",kopecks:1,from:"2020-01-01",to:""})).status(),403);
 assert.equal((await post(admin,api,{action:"addRule",scope:"lot",target:"not-published-browser-draft",kopecks:1,from:"2020-01-01",to:""})).status(),400);
 const lot=await makeRule(admin,"lot","p-1",90000),section=await makeRule(admin,"section","culture",70000),catalog=await makeRule(admin,"catalog","*",50000);
 assert.equal((await post(admin,api,{action:"addRule",scope:"catalog",target:"*",kopecks:1,from:"2021-01-01",to:""})).status(),409);
 let q=(await (await get(investor,"quote","p-1")).json()).quote;assert.equal(q.kopecks,50000);assert.equal(q.id,catalog.id);
 assert.equal((await post(investor,api,{action:"confirm",projectId:"p-1",ruleId:q.id,ruleVersion:q.version,kopecks:1,role:"admin"})).status(),400);
 const confirm={action:"confirm",projectId:"p-1",ruleId:q.id,ruleVersion:q.version};const pair=await Promise.all([post(investor,api,confirm),post(investor,api,confirm)]);assert.ok(pair.every(r=>r.status()===200));const [o1,o2]=await Promise.all(pair.map(r=>r.json()));assert.equal(o1.order.id,o2.order.id);assert.equal(o1.order.kopecks,50000);
 assert.equal((await (await get(second,"quote","p-1")).json()).order,null);
 const secondPage=await second.newPage();await secondPage.goto(root+"/en/app/investor/projects/p-1");await secondPage.getByText(/500.00/).waitFor();
 assert.equal((await post(admin,api,{action:"disableRule",id:catalog.id})).status(),200);assert.equal((await post(second,api,confirm)).status(),409);
 await secondPage.getByRole("button",{name:"Confirm test order"}).click();await secondPage.getByText(/The price has changed/).waitFor();await secondPage.getByText(/700.00/).waitFor();
 q=(await (await get(second,"quote","p-1")).json()).quote;assert.equal(q.id,section.id);await secondPage.getByRole("button",{name:"Confirm test order"}).click();await secondPage.getByText(/unpaid/).waitFor();
 assert.equal((await post(admin,api,{action:"disableRule",id:section.id})).status(),200);q=(await (await get(third,"quote","p-1")).json()).quote;assert.equal(q.id,lot.id);
 assert.equal((await post(admin,api,{action:"disableRule",id:lot.id})).status(),200);assert.equal((await (await get(third,"quote","p-1")).json()).quote,null);
 await stop();await start();let restored=await (await get(investor,"quote","p-1")).json();assert.equal(restored.order.kopecks,50000);assert.equal(restored.order.ruleVersion,catalog.version);assert.equal((await (await get(investor,"state")).json()).subscription.start,sub.start);
 const db=new DatabaseSync(dbPath);db.prepare("UPDATE catalog_subscriptions SET end_at=? WHERE investor_id=?").run("2000-01-01T00:00:00.000Z",a.user.id);db.close();
 assert.equal((await get(investor,"catalog")).status(),403);assert.equal((await get(investor,"catalog","p-1")).status(),403);assert.equal((await get(investor,"quote","p-1")).status(),403);assert.equal((await (await post(investor,api,{action:"trial"})).json()).active,false);
 console.log("Server subscription, role checks, catalogue, pricing priority, conflicts, concurrency and restart passed");
}finally{await browser.close();try { await stop(); } finally { await projectCatalog?.stop(); }}
