// Registration and company API checks against a new, retained SQLite database.
const assert = require("node:assert/strict");
const { readFileSync, mkdtempSync, mkdirSync } = require("node:fs");
const { join, resolve, dirname } = require("node:path");
const Module = require("node:module");
const { spawnSync } = require("node:child_process");
const source = resolve(process.env.ITHEURASIA_TEST_DEMO_SOURCE || join(__dirname, "itheurasia-demo"));
const requireSource = Module.createRequire(join(source, "package.json"));
const ts = requireSource("typescript");
const work = resolve(__dirname, "../work/email-company-tests");
mkdirSync(work, { recursive: true });
const runDir = mkdtempSync(join(work, "run-"));
process.env.ITHEURASIA_SERVER_DEMO = "1";
process.env.ITHEURASIA_DEMO_DB_PATH = join(runDir, "test.sqlite");
const catalog = join(__dirname, "project-catalog");
const deps = [join(catalog, ".deps"), join(__dirname, "work-catalog", ".deps")].find(path => require("node:fs").existsSync(path));
const migrationEnv = {...process.env, PYTHONPATH:[deps, process.env.PYTHONPATH].filter(Boolean).join(require("node:path").delimiter)};
const migrated = spawnSync(process.env.ITHEURASIA_PYTHON || "python", ["-m", "alembic", "upgrade", "head"], {cwd:catalog,env:migrationEnv,stdio:"inherit"});
if (migrated.error || migrated.status !== 0) throw migrated.error || Error("Migration failed");
process.env.ITHEURASIA_PUBLIC_URL = "http://127.0.0.1:3418/itheurasia-demo";
delete process.env.ITHEURASIA_GOOGLE_ENABLED;
delete process.env.ITHEURASIA_DEMO_PROTECTED;
delete process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH;
const originalLoad = Module._load;
Module._load = function (id, parent, main) {
  if (id === "server-only") return {};
  if (id.startsWith("@/")) return originalLoad.call(this, join(source, id.slice(2)), parent, main);
  return originalLoad.call(this, id, parent, main);
};
require.extensions[".ts"] = function (module, filename) {
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
  });
  module._compile(compiled.outputText, filename);
};

process.env.ITHEURASIA_MAIL='1';
const auth=require(join(source,'lib/server-demo-db.ts'));
const route=require(join(source,'app/api/demo/auth/route.ts'));
const companyRoute=require(join(source,'app/api/demo/company/route.ts'));
const db=auth.demoDb();
const {createHmac}=require('node:crypto');
const root='http://localhost:3418/itheurasia-demo';
const request=(path,body,cookie='',method='POST')=>new Request(root+path,{method,headers:{host:'localhost:3418',origin:'http://localhost:3418','content-type':'application/json',cookie},...(body===undefined?{}:{body:JSON.stringify(body)})});
async function post(body,cookie=''){return route.POST(request('/api/demo/auth',body,cookie));}
const pendingCookie=r=>r.headers.getSetCookie().find(c=>c.startsWith(auth.pendingCookie+'=')).split(';')[0];
const sessionCookie=r=>r.headers.getSetCookie().find(c=>c.startsWith(auth.sessionCookie+'=')).split(';')[0];
const codeFor=c=>String(createHmac('sha256',c.slice(c.indexOf('=')+1)).update('registration-email').digest().readUInt32BE()%1000000).padStart(6,'0');
const input=(email,role='founder')=>({action:'register',name:'Email Test',email,password:'StrongPass7825',confirm:'StrongPass7825',role});
(async()=>{
 const presets=db.prepare('SELECT * FROM demo_users ORDER BY id').all();
 assert.equal((await post({...input('invalid'),confirm:'other'})).status,400);
 assert.equal((await post({...input('email@example.org'),role:'admin'})).status,400);
 const registration=await post(input(' Email@example.org ')); assert.equal(registration.status,200);
 const pending=pendingCookie(registration),code=codeFor(pending);
 assert.equal(auth.pendingEmail(request('',undefined,pending,'GET')),'email@example.org');
 assert.equal((await post({action:'login',email:'email@example.org',password:'StrongPass7825'})).status,401);
 const queued=db.prepare('SELECT * FROM app_mail').get(); assert.ok(queued.body.includes(code));
 assert.equal((await post({action:'verify',code:code==='000000'?'999999':'000000'},pending)).status,400);
 assert.equal((await post({action:'verify',code})).status,400);
 assert.equal((await post({action:'resend'},pending)).status,429);
 db.prepare('UPDATE app_email_challenges SET last_sent=?').run(Date.now()-61000);
 assert.equal((await post({action:'resend'},pending)).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM app_mail').get().n,2);
 const verified=await post({action:'verify',code},pending); assert.equal(verified.status,200);
 const session=sessionCookie(verified);
 assert.ok(auth.sessionUser(request('',undefined,session,'GET')));
 assert.equal((await post({action:'verify',code},pending)).status,400);
 assert.equal((await post(input('EMAIL@example.org'))).status,409);
 assert.equal((await post({action:'login',email:'EMAIL@example.org',password:'wrong'})).status,401);
 const login=await post({action:'login',email:'EMAIL@example.org',password:'StrongPass7825'}); assert.equal(login.status,200);
 assert.equal((await post({action:'logout'},sessionCookie(login))).status,200);
 assert.equal(auth.sessionUser(request('',undefined,sessionCookie(login),'GET')),null);
 const data={entityType:'legal',name:'ООО Тест',inn:'1234567890',kpp:'123456789',ogrn:'1234567890123',legalAddress:'Адрес регистрации',postalAddress:'Почтовый адрес',representativeName:'Иван Иванов',representativePosition:'Директор'};
 const put=(body,cookie=session)=>companyRoute.PUT(request('/api/demo/company',body,cookie,'PUT'));
 assert.equal((await put(data,'')).status,401);
 for(const field of Object.keys(data)){assert.equal((await put({...data,[field]:''})).status,400,field);}
 assert.equal((await put(data)).status,200);
 assert.deepEqual((await (await companyRoute.GET(request('',undefined,session,'GET'))).json()).company,data);
 assert.equal((await put({...data,entityType:'individual',kpp:'',ogrn:''})).status,200);
 const other=await post(input('other@example.org','investor')),otherPending=pendingCookie(other);
 const otherVerified=await post({action:'verify',code:codeFor(otherPending)},otherPending);
 assert.equal((await (await companyRoute.GET(request('',undefined,sessionCookie(otherVerified),'GET'))).json()).company,null);
 const expired=await post(input('expired@example.org')),expiredPending=pendingCookie(expired);
 db.prepare('UPDATE demo_pending SET expires_at=0').run();
 assert.equal((await post({action:'verify',code:codeFor(expiredPending)},expiredPending)).status,400);
 const blocked=await post(input('blocked@example.org')),blockedPending=pendingCookie(blocked),blockedCode=codeFor(blockedPending);
 for(let i=0;i<5;i++) assert.equal((await post({action:'verify',code:blockedCode==='000000'?'999999':'000000'},blockedPending)).status,400);
 assert.equal((await post({action:'verify',code:blockedCode},blockedPending)).status,400);
 assert.equal((await post({action:'cancel'},blockedPending)).status,200);
 const again=await post(input('expired@example.org'));assert.equal(again.status,429);
 db.prepare('UPDATE app_mail SET next_at=0').run();
 assert.equal((await post(input('expired@example.org'))).status,200);
 for(const preset of presets) assert.deepEqual(db.prepare('SELECT * FROM demo_users WHERE id=?').get(preset.id),preset);
 assert.equal((await post({action:'preset',role:'investor'})).status,200);
 assert.equal((await post({action:'preset',role:'founder'})).status,200);
 console.log('PASS email registration lifecycle, mail queue, resend, expiry, attempt limit, duplicate account, sessions, preset accounts preserved; company required fields, storage, update, user isolation, legal/individual');
 console.log('Isolated database retained:',process.env.ITHEURASIA_DEMO_DB_PATH);
})().catch(error=>{console.error(error);process.exitCode=1;});
