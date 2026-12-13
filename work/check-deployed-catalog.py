import json
from pathlib import Path
import sys
import paramiko

credentials = json.loads(Path(r"F:\dev26\generals\filthraid\Tools\deploy.local.json").read_text(encoding="utf-8"))
client = paramiko.SSHClient()
client.load_system_host_keys()
client.set_missing_host_key_policy(paramiko.RejectPolicy())
client.connect("192.168.0.39", username=credentials["ssh_user"], password=credentials["ssh_password"], allow_agent=False, look_for_keys=False, timeout=10)
source = """
const {DatabaseSync} = require("node:sqlite");
const db = new DatabaseSync("/app/data/app.sqlite", {readOnly:true});
const revision = db.prepare("SELECT version_num FROM project_catalog_version").get().version_num;
if (revision !== "0002_application_schema") throw Error("Unexpected Alembic revision: " + revision);
console.log("Alembic revision:", revision);
for (const name of ["demo_users","demo_projects","demo_project_reviews","catalog_orders","service_requests"]) {
  console.log(name, db.prepare("SELECT count(*) AS n FROM " + name).get().n);
}
db.close();
(async () => {
  const origin="http://127.0.0.1:3000", root=origin+"/itheurasia";
  const industries=await fetch(root+"/api/demo/industries");
  if (!industries.ok || !(await industries.json()).industries.length) throw Error("industries unavailable");
  const login=await fetch(root+"/api/demo/auth",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action:"login",email:"founder@eurasia.io",password:"EurasiaDemo2026"})});
  if (!login.ok) throw Error("founder login failed " + login.status);
  const cookie=login.headers.get("set-cookie").split(";")[0];
  const identity=await login.json();
  if (identity.user.role !== "founder") throw Error("wrong user role");
  const projects=await fetch(root+"/api/demo/projects",{headers:{cookie}});
  if (!projects.ok) throw Error("projects unavailable " + projects.status);
  console.log("Founder login and project API:", projects.status, (await projects.json()).entries.length);
  const logout=await fetch(root+"/api/demo/auth",{method:"POST",headers:{origin,cookie,"content-type":"application/json"},body:JSON.stringify({action:"logout"})});
  if (!logout.ok) throw Error("logout failed");
  const session=await fetch(root+"/api/demo/auth",{headers:{cookie}});
  if ((await session.json()).user !== null) throw Error("session still active");
  console.log("Session logout: passed");
  const admin=await fetch(root+"/api/demo/auth",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action:"login",email:"admin@eurasia.io",password:process.env.ITHEURASIA_DEMO_OPERATOR_PASSWORD})});
  if (!admin.ok || (await admin.json()).user.role !== "admin") throw Error("operator login failed " + admin.status);
  const adminCookie=admin.headers.get("set-cookie").split(";")[0];
  const operatorProjects=await fetch(root+"/api/demo/projects",{headers:{cookie:adminCookie}});
  if (!operatorProjects.ok) throw Error("operator projects failed");
  const end=await fetch(root+"/api/demo/auth",{method:"POST",headers:{origin,cookie:adminCookie,"content-type":"application/json"},body:JSON.stringify({action:"logout"})});
  if (!end.ok) throw Error("operator logout failed");
  console.log("Operator login, catalogue and logout: passed");
})().catch(error=>{console.error(error.message);process.exitCode=1});
"""
try:
    stdin, stdout, stderr = client.exec_command("docker exec -i itheurasia-app node", timeout=45)
    stdin.write(source)
    stdin.channel.shutdown_write()
    print(stdout.read().decode("utf-8", errors="replace"), end="")
    errors = stderr.read().decode("utf-8", errors="replace")
    if errors:
        print(errors, file=sys.stderr, end="")
    code = stdout.channel.recv_exit_status()
    if code:
        raise SystemExit(code)
finally:
    client.close()

