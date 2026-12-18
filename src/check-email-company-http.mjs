import assert from "node:assert/strict";

// Run only against an isolated server with mail disabled. Test accounts are retained.
const root = process.env.ITHEURASIA_EMAIL_COMPANY_TEST_URL;
if (!root) throw new Error("Set ITHEURASIA_EMAIL_COMPANY_TEST_URL to an isolated test server");
const email = "email-company-http@example.org";
const password = "CompanyTest2026!";
async function call(path, body, cookie = "", method = "POST") {
  return fetch(root + path, {method, headers:{origin:new URL(root).origin, "Content-Type":"application/json", cookie},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), redirect:"manual"});
}
const auth = (body, cookie) => call("/api/demo/auth", body, cookie);
const cookieOf = (response, name) => response.headers.getSetCookie().find(value => value.startsWith(name + "=")).split(";")[0];
const company = {entityType:"legal", name:"Тестовая компания HTTP", inn:"1234567890", kpp:"123456789", ogrn:"1234567890123",
  legalAddress:"Юридический адрес", postalAddress:"Почтовый адрес", representativeName:"Иван Иванов", representativePosition:"Директор"};

if (process.env.ITHEURASIA_EMAIL_COMPANY_PERSISTED !== "1") {
  const registered = await auth({action:"register", name:"HTTP Test", email, password, confirm:password, role:"founder"});
  assert.equal(registered.status,200);
  assert.equal((await auth({action:"login",email,password})).status,401);
  const pending = cookieOf(registered,"itheurasia_demo_pending");
  assert.equal((await auth({action:"verify",code:"000000"},pending)).status,400);
  assert.equal((await auth({action:"verify",code:"123456"},pending)).status,200);
  assert.equal((await auth({action:"register",name:"HTTP Test",email,password,confirm:password,role:"founder"})).status,409);
}
const logged = await auth({action:"login",email,password});
assert.equal(logged.status,200);
const session = cookieOf(logged,"itheurasia_demo_session");
assert.equal((await call("/api/demo/company",undefined,"","GET")).status,401);
if (process.env.ITHEURASIA_EMAIL_COMPANY_PERSISTED !== "1") {
  for (const field of Object.keys(company)) assert.equal((await call("/api/demo/company",{...company,[field]:""},session,"PUT")).status,400,field);
  assert.equal((await call("/api/demo/company",company,session,"PUT")).status,200);
}
const saved = await call("/api/demo/company",undefined,session,"GET");
assert.equal(saved.status,200);
assert.deepEqual((await saved.json()).company,company);
const page = await fetch(root + "/app/founder/company", {headers:{cookie:session}});
assert.equal(page.status,200);
assert.ok((await page.text()).includes("/_next/static/"));
assert.equal((await auth({action:"logout"},session)).status,200);
assert.equal((await call("/api/demo/company",undefined,session,"GET")).status,401);
console.log("PASS HTTP registration, login, required company fields, storage, page, logout" + (process.env.ITHEURASIA_EMAIL_COMPANY_PERSISTED === "1" ? "; persisted after container restart" : ""));
