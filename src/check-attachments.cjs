const assert = require('node:assert/strict');
const {readFileSync,mkdtempSync,mkdirSync} = require('node:fs');
const {join,resolve,delimiter} = require('node:path');
const {spawnSync} = require('node:child_process');
const Module = require('node:module');
const source = resolve(process.env.ITHEURASIA_TEST_DEMO_SOURCE || join(__dirname,'itheurasia-demo'));
const ts = Module.createRequire(join(source,'package.json'))('typescript');
const work=resolve(__dirname,'../work/attachment-tests'); mkdirSync(work,{recursive:true});
const dir=mkdtempSync(join(work,'run-'));
process.env.ITHEURASIA_SERVER_DEMO='1'; process.env.ITHEURASIA_DEMO_DB_PATH=join(dir,'test.sqlite');
process.env.ITHEURASIA_PUBLIC_URL='http://127.0.0.1:3418/itheurasia-demo';
delete process.env.ITHEURASIA_DEMO_PROTECTED; delete process.env.ITHEURASIA_MAIL; delete process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH;
const catalog=join(__dirname,'project-catalog');
const env={...process.env,PYTHONPATH:[join(__dirname,'work-catalog/.deps'),process.env.PYTHONPATH].filter(Boolean).join(delimiter)};
function migrate(target){const p=spawnSync(process.env.ITHEURASIA_PYTHON||'python',['-m','alembic','upgrade',target],{cwd:catalog,env,stdio:'inherit',windowsHide:true});if(p.error||p.status!==0)throw p.error||Error('migration failed');}
migrate('0003_company_profiles');
const {DatabaseSync}=require('node:sqlite');
let old=new DatabaseSync(process.env.ITHEURASIA_DEMO_DB_PATH);
const before=old.prepare('SELECT * FROM demo_projects ORDER BY id').all(); assert.ok(before.length); old.close();
migrate('head');
const originalLoad=Module._load;
Module._load=function(id,parent,main){if(id==='server-only')return {}; if(id.startsWith('@/'))return originalLoad.call(this,join(source,id.slice(2)),parent,main); return originalLoad.call(this,id,parent,main);};
require.extensions['.ts']=function(module,filename){const c=ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}});module._compile(c.outputText,filename);};
const auth=require(join(source,'lib/server-demo-db.ts'));
const login=require(join(source,'app/api/demo/auth/route.ts'));
const attachments=require(join(source,'app/api/demo/attachments/route.ts'));
const db=auth.demoDb(); assert.deepEqual(db.prepare('SELECT * FROM demo_projects ORDER BY id').all(),before);
const root='http://localhost:3418/itheurasia-demo';
function req(path,method='GET',cookie='',body){return new Request(root+path,{method,headers:{host:'localhost:3418',origin:'http://localhost:3418',cookie,...(typeof body==='string'?{'content-type':'application/json'}:{})},...(body===undefined?{}:{body})});}
async function preset(role){const r=await login.POST(req('/api/demo/auth','POST','',JSON.stringify({action:'preset',role}))); assert.equal(r.status,200); return r.headers.getSetCookie().find(c=>c.startsWith(auth.sessionCookie+'=')).split(';')[0];}
(async()=>{
 const founder=await preset('founder'), investor=await preset('investor'), admin=await preset('admin');
 const user=auth.sessionUser(req('/','GET',founder));
 const project=db.prepare('SELECT id FROM demo_projects WHERE founder_id=? AND deleted_at IS NULL LIMIT 1').get(user.id); assert.ok(project);
 db.prepare("INSERT INTO demo_projects (id,founder_id,status,revision,project_json) SELECT 'test-second',founder_id,status,revision,project_json FROM demo_projects WHERE id=?").run(project.id);
 const q='?projectId='+encodeURIComponent(project.id), q2='?projectId=test-second', path='/api/demo/attachments';
 const counts=()=>[db.prepare('SELECT count(*) n FROM demo_users').get().n,db.prepare('SELECT count(*) n FROM demo_projects').get().n];
 const initialCounts=counts();
 assert.deepEqual((await (await attachments.GET(req(path+q,'GET',founder))).json()).files,[]);
 const examples=[['документ.pdf','application/pdf',Buffer.from('%PDF-1.4 test')],['фото.jpg','image/jpeg',Buffer.from([255,216,255,217])],['图.png','image/png',Buffer.from([137,80,78,71,13,10,26,10])]];
 for(const [name,type,bytes] of examples){const form=new FormData();form.set('file',new File([bytes],name,{type}));assert.equal((await attachments.POST(req(path+q,'POST',founder,form))).status,200);}
 let files=(await (await attachments.GET(req(path+q,'GET',founder))).json()).files; assert.equal(files.length,3);
 for(const [name,type,bytes] of examples){const file=files.find(x=>x.filename===name);assert.ok(file);const response=await attachments.GET(req(path+q+'&id='+file.id,'GET',founder));assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),type);assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);}
 const personalForm=new FormData(); personalForm.set('file',new File(['personal'],'документ.pdf',{type:'application/pdf'})); assert.equal((await attachments.POST(req(path,'POST',founder,personalForm))).status,200);
 const personal=(await (await attachments.GET(req(path,'GET',founder))).json()).files; assert.equal(personal.length,1); assert.equal(Buffer.from(await (await attachments.GET(req(path+'?id='+personal[0].id,'GET',founder))).arrayBuffer()).toString(),'personal');
 const secondForm=new FormData(); secondForm.set('file',new File(['second'],'документ.pdf',{type:'application/pdf'})); assert.equal((await attachments.POST(req(path+q2,'POST',founder,secondForm))).status,200);
 const second=(await (await attachments.GET(req(path+q2,'GET',founder))).json()).files; assert.equal(second.length,1); assert.equal((await attachments.GET(req(path+q2+'&id='+files[0].id,'GET',founder))).status,404); assert.equal((await attachments.GET(req(path+q+'&id='+second[0].id,'GET',founder))).status,404);
 assert.equal((await (await attachments.GET(req(path+q,'GET',admin))).json()).files.length,3);
 assert.equal((await attachments.GET(req(path+q+'&id='+files[0].id,'GET',admin))).status,200);
 assert.equal((await attachments.GET(req(path+'?id='+personal[0].id,'GET',admin))).status,404);
 const adminForm=new FormData(); adminForm.set('file',new File(['no'],'x.pdf',{type:'application/pdf'})); assert.notEqual((await attachments.POST(req(path+q,'POST',admin,adminForm))).status,200); assert.notEqual((await attachments.DELETE(req(path+q+'&id='+files[0].id,'DELETE',admin))).status,204);
 const fresh=await preset('founder'); assert.equal((await (await attachments.GET(req(path+q,'GET',fresh))).json()).files.length,3);
 assert.notEqual((await attachments.GET(req(path+q,'GET',investor))).status,200);
 assert.equal((await attachments.GET(req(path+'?id='+files[0].id,'GET',founder))).status,404);
 assert.notEqual((await attachments.GET(req(path+'?projectId=nonexistent&id='+files[0].id,'GET',founder))).status,200);
 assert.equal((await attachments.GET(req(path+'?id='+files[0].id,'GET',investor))).status,404);
 const bads=[new File([], 'empty.pdf',{type:'application/pdf'}),new File(['bad'],'bad.txt',{type:'text/plain'}),new File([new Uint8Array(10*1024*1024+1)],'large.pdf',{type:'application/pdf'})];
 for(const bad of bads){const form=new FormData();form.set('file',bad);assert.equal((await attachments.POST(req(path+q,'POST',fresh,form))).status,400);}
 assert.equal((await attachments.POST(req(path+q,'POST',fresh,new FormData()))).status,400);
 assert.equal((await attachments.POST(req(path+q,'POST',fresh,'not multipart'))).status,400);
 const malformed=new Request(root+path+q,{method:'POST',headers:{host:'localhost:3418',origin:'http://localhost:3418',cookie:fresh,'content-type':'multipart/form-data; boundary=broken'},body:'--broken\r\ninvalid'}); assert.equal((await attachments.POST(malformed)).status,400);
 assert.deepEqual(counts(),initialCounts);
 for(const file of files){assert.equal((await attachments.DELETE(req(path+q+'&id='+file.id,'DELETE',fresh))).status,204);assert.equal((await attachments.GET(req(path+q+'&id='+file.id,'GET',fresh))).status,404);}
 // Keep one attachment to verify a second upgrade head does not alter it.
 const form=new FormData();form.set('file',new File(['kept'],'сохранён.pdf',{type:'application/pdf'}));assert.equal((await attachments.POST(req(path+q,'POST',fresh,form))).status,200);
 const kept=(await (await attachments.GET(req(path+q,'GET',fresh))).json()).files[0]; migrate('head');
 assert.equal(Buffer.from(await (await attachments.GET(req(path+q+'&id='+kept.id,'GET',fresh))).arrayBuffer()).toString(),'kept');
 console.log('PASS isolated attachment route handlers, migration, persistence, isolation, validation; database:',process.env.ITHEURASIA_DEMO_DB_PATH);
})().catch(error=>{console.error(error);process.exitCode=1;});

