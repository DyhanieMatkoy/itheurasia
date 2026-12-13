import {spawn} from "node:child_process";
import {resolve} from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {startTestProjectCatalog} from "../../src/test-project-catalog-server.mjs";
const database=resolve("work/catalog-verify/new-filled.sqlite");
const catalog=await startTestProjectCatalog(database);
const origin="http://127.0.0.1:3467", root=origin+"/itheurasia-demo";
const env={...process.env,ITHEURASIA_DEMO_DB_PATH:database,ITHEURASIA_SERVER_DEMO:"1",ITHEURASIA_PROJECT_CATALOG_URL:catalog.url,HOSTNAME:"127.0.0.1",PORT:"3467",NODE_ENV:"production"};
const app=spawn(process.execPath,["server.js"],{cwd:resolve("src/.tui-cmd/demo-20261212200815-46d2ea29/source/.next/standalone"),env,stdio:"ignore",windowsHide:true});
try {
 for(let i=0;i<80;i++){try{if((await fetch(root+"/login")).ok)break;}catch{}await delay(200);}
 const response=await fetch(root+"/api/demo/auth",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action:"preset",role:"founder"})});
 if(!response.ok)throw Error("login "+response.status+" "+await response.text());
 const body=await response.json(),cookie=response.headers.get("set-cookie").split(";")[0];
 const projects=await fetch(root+"/api/demo/projects",{headers:{cookie}});
 if(!projects.ok)throw Error("projects "+projects.status);
 const entries=(await projects.json()).entries;
 if(!entries.length)throw Error("No existing projects");
 console.log("Login and existing projects on copied database:",body.user.role,entries.length);
} finally {app.kill();await catalog.stop();}
