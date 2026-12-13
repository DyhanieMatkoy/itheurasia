import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const origin = process.env.ITHEURASIA_DEMO_ORIGIN || "http://127.0.0.1:3411";
const root = origin + "/itheurasia-demo";
const api = root + "/api/demo";
const browser = await chromium.launch({executablePath:process.env.ITHEURASIA_TEST_CHROMIUM});
const id = "test-" + randomUUID();
const projectId = randomUUID();
const draftId = randomUUID();
const locales = ["ru", "en", "kk", "zh", "uz", "tg", "hy", "be"];
const names = {ru:"Тестовая энергетика",en:"Test Energy",kk:"Энергетика",zh:"能源",uz:"Energetika",tg:"Энергетика",hy:"Էներգետիկա",be:"Энергетыка"};

async function json(response, expected = 200) {
  const data = await response.json();
  assert.equal(response.status(), expected, JSON.stringify(data));
  return data;
}

function post(context, route, data, claimedOrigin = origin) {
  return context.request.post(api + route, {headers:{origin:claimedOrigin}, data});
}
function get(context, route) {
  return context.request.get(api + route);
}
async function preset(context, role) {
  return (await json(await post(context, "/auth", {action:"preset", role}))).user;
}

try {
  const admin = await browser.newContext({locale:"en-US"});
  const founder = await browser.newContext({locale:"en-US"});
  const investor = await browser.newContext({locale:"en-US"});
  const guest = await browser.newContext();
  const owner = await preset(founder, "founder");
  await preset(investor, "investor");
  await preset(admin, "admin");
  const create = {action:"create", id, names};
  await json(await post(guest, "/industries", create), 401);
  await json(await post(founder, "/industries", create), 403);
  await json(await post(investor, "/industries", create), 403);
  await json(await post(admin, "/industries", create, "http://example.invalid"), 403);
  await json(await post(admin, "/industries", {...create, names:{ru:names.ru}}), 400);

  const page = await admin.newPage();
  await page.goto(root + "/en/app/admin/content");
  await page.getByRole("button", {name:"Add industry", exact:true}).click();
  let form = page.locator("main form");
  await form.getByLabel("ID", {exact:true}).fill(id);
  for (const locale of locales) await form.getByLabel("Name (" + locale.toUpperCase() + ")", {exact:true}).fill(names[locale]);
  await form.getByRole("button", {name:"Save", exact:true}).click();
  await page.getByText("Changes saved", {exact:true}).waitFor();
  let row = page.locator("main li").filter({hasText:id});
  await row.getByText(names.en, {exact:true}).waitFor();
  await row.getByRole("button", {name:"Edit", exact:true}).click();
  names.en = "Renewable Test Energy";
  form = page.locator("main form");
  await form.getByLabel("Name (EN)", {exact:true}).fill(names.en);
  await form.getByRole("button", {name:"Save", exact:true}).click();
  await row.getByText(names.en, {exact:true}).waitFor();

  const industryList = async () => (await json(await get(guest, "/industries"))).industries;
  const industry = async () => (await industryList()).find(item => item.id === id);
  assert.deepEqual((await industry()).names, names);
  await json(await post(admin, "/industries", create), 409);
  await json(await post(admin, "/industries", {action:"update", id, names, revision:1}), 409);

  const fields = {
    name:"Catalog integration project", industry:id, country:"Russia", stage:"seed",
    shortDesc:"Independent test of the project catalogue.", longDesc:"The company develops renewable energy equipment for the industrial market.",
    pitchDeckUrl:"", targetAmount:1_000_000, minTicket:1000, equityOffered:10,
    roundCloseDate:new Date(Date.now() + 40 * 86400_000).toISOString().slice(0,10),
  };
  const save = (id, revision, submit = false, values = fields) => ({action:"save", id, revision, fields:values, submit});
  const project = (await json(await post(founder, "/projects", save(projectId, null, true)))).entry.project;
  assert.equal(project.id, projectId);
  assert.equal(project.founderId, owner.id);
  assert.equal(project.industry, id);
  const draft = {...fields, name:"Catalogue archive test draft"};
  await json(await post(founder, "/projects", save(draftId, null, false, draft)));
  await json(await post(admin, "/projects", {action:"review",id:projectId,revision:1,decision:"approved",comment:"Operator only"}));
  await json(await post(investor, "/monetization", {action:"trial"}));
  // The menu runs the existing pricing scenario first on the same isolated test database.
  const state = await json(await get(admin, "/monetization?view=state"));
  for (const rule of state.rules.filter(rule => rule.scope === "catalog" && rule.active)) {
    await json(await post(admin, "/monetization", {action:"disableRule", id:rule.id}));
  }
  const price = {action:"addRule",scope:"section",target:id,kopecks:5300,from:new Date().toISOString().slice(0,10),to:""};
  const rule = (await json(await post(admin, "/monetization", price))).rule;
  const order = (await json(await post(investor, "/monetization", {
    action:"confirm",projectId,ruleId:rule.id,ruleVersion:rule.version,
  }))).order;

  const verifyWorks = process.env.ITHEURASIA_TEST_WORK_CATALOG === "1";
  if (verifyWorks) {
    const document = JSON.parse(readFileSync(new URL("./work-catalog/example-estimate.json", import.meta.url), "utf8"));
    await json(await post(founder, "/work-catalog", {action:"attach", projectId, document}), 201);
    await json(await post(investor, "/auth", {action:"enableContractor"}));
    const catalogue = await json(await get(investor, "/work-catalog?workType=finishing"));
    assert.ok(catalogue.projects.some(project => project.id === projectId));
  }

  await row.getByRole("button", {name:"Archive", exact:true}).click();
  const prompt = page.getByText(/Linked projects and rules will be kept/).locator("..");
  await prompt.getByRole("button", {name:"Archive", exact:true}).click();
  await row.getByText("Archived", {exact:true}).waitFor();
  assert.equal((await industry()).archived, true);
  assert.equal((await json(await post(founder, "/projects", save(randomUUID(), null)), 409)).error, "invalidIndustry");
  await json(await post(founder, "/projects", save(draftId, 1, false, draft)));
  await json(await post(admin, "/monetization", price), 400);
  const detail = (await json(await get(investor, "/monetization?view=catalog&id=" + projectId))).project;
  assert.equal(detail.industry, id);
  assert.equal("moderationComment" in detail, false);
  const quote = await json(await get(investor, "/monetization?view=quote&id=" + projectId));
  assert.equal(quote.quote.id, rule.id);
  assert.equal(quote.order.id, order.id);
  if (verifyWorks) {
    const documents = await json(await get(founder, "/work-catalog?projectId=" + projectId));
    assert.ok(documents.documents.length > 0);
    const results = await json(await get(investor, "/work-catalog?workType=finishing"));
    assert.ok(results.projects.some(project => project.id === projectId));
  }
  const investorPage = await investor.newPage();
  await investorPage.goto(root + "/en/app/investor/catalog");
  await investorPage.getByRole("button", {name:"Filter", exact:true}).click();
  const sectionFilter = investorPage.locator("select").filter({has:investorPage.locator(`option[value="${id}"]`)});
  await sectionFilter.selectOption(id);
  await investorPage.getByText(fields.name, {exact:true}).waitFor();

  await row.getByRole("button", {name:"Restore", exact:true}).click();
  await row.getByRole("button", {name:"Archive", exact:true}).waitFor();
  assert.equal((await industry()).archived, false);
  await page.getByRole("button", {name:"Catalog", exact:true}).click();
  await page.getByText(fields.name, {exact:true}).waitFor();

  console.log("Project catalogue: operator UI, 8 names, roles, revisions, archive, investor filter, quotes and orders" +
    (verifyWorks ? ", estimates and contractor search" : ""));
} finally {
  await browser.close();
}
