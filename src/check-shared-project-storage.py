"""Exercise shared catalogue storage on temporary databases; no HTTP server is started.

Run: <python> src/check-shared-project-storage.py
Requires project-catalog dependencies (or src/work-catalog/.deps) and the local Node runtime.
"""
import os
from contextlib import closing
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
DEMO_SOURCE = Path(os.environ.get("ITHEURASIA_TEST_DEMO_SOURCE", ROOT / "itheurasia-demo")).resolve()
CATALOG = ROOT / "project-catalog"
WORK = ROOT / "work-catalog"
NODE = ROOT / "local-runtime/node_modules/node/bin/node.exe"


def run(args, cwd=None, env=None):
    subprocess.run(args, cwd=cwd, env=env, check=True, creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)


def project_phase():
    sys.path.insert(0, str(CATALOG))
    import main
    from sqlalchemy import text
    with main.engine.connect() as db:
        industry = db.execute(text("SELECT id FROM catalog_industries LIMIT 1")).scalar_one()
    fields = main.ProjectFields(name="Audit Project", industry=industry, country="RU", stage="seed",
        shortDesc="test", longDesc="test", pitchDeckUrl="", targetAmount=1, minTicket=1,
        equityOffered=1, roundCloseDate="2027-01-01")
    result = main.save_project("audit-project", "audit-user", main.Save(revision=None, fields=fields, submit=False))
    assert result["entry"]["project"]["founderId"] == "audit-user"
    main.engine.dispose()


def verify_phase():
    sys.path.insert(0, str(CATALOG))
    import main
    assert main.projects("audit-user", "audit-project")["entries"][0]["project"]["id"] == "audit-project"
    with main.engine.connect() as db:
        assert main.actor(db, "audit-user", "founder")["name"] == "Updated from Node"
    main.engine.dispose()


def work_phase():
    sys.path.insert(0, str(WORK))
    import main
    document = main.DocumentInput.model_validate_json((WORK / "example-estimate.json").read_text(encoding="utf-8"))
    result = main.attach_document("audit-project", document)
    assert main.list_documents("audit-project")["documents"][0]["id"] == result["id"]
    assert not main.list_documents("other-project")["documents"]
    assert main.search(main.Filter(project_ids=["audit-project"], work_type="finishing"))["projects"][0]["id"] == "audit-project"
    with main.engine.connect() as db:
        tables = {row[0] for row in db.exec_driver_sql("SELECT name FROM sqlite_master WHERE type='table'")}
        assert not {"projects", "demo_projects"} & tables
        assert db.exec_driver_sql("SELECT project_id FROM estimate_documents").scalar_one() == "audit-project"
    main.engine.dispose()


def main():
    if len(sys.argv) > 1:
        {"project": project_phase, "verify": verify_phase, "work": work_phase}[sys.argv[1]]()
        return
    env = os.environ.copy()
    deps = CATALOG / ".deps" if (CATALOG / ".deps").is_dir() else WORK / ".deps"
    env["PYTHONPATH"] = str(deps) + os.pathsep + env.get("PYTHONPATH", "")
    with tempfile.TemporaryDirectory(prefix="itheurasia-storage-") as temp:
        temp = Path(temp)
        fresh, populated, work = (temp / name for name in ("fresh.sqlite", "populated.sqlite", "work.sqlite"))
        env["ITHEURASIA_DEMO_DB_PATH"] = str(fresh)
        run([sys.executable, "-m", "alembic", "upgrade", "head"], CATALOG, env)
        env["ITHEURASIA_DEMO_DB_PATH"] = str(populated)
        run([sys.executable, "-m", "alembic", "upgrade", "0002_application_schema"], CATALOG, env)
        with closing(sqlite3.connect(populated)) as db, db:
            db.execute("INSERT INTO demo_users VALUES (?,?,?,?,?,?,?,?)", ("audit-user", "Audit Founder", "audit@example.test", "founder", "", "salt", "hash", 1))
            count = db.execute("SELECT count(*) FROM demo_projects").fetchone()[0]
            assert count > 0
        for _ in range(2):
            run([sys.executable, "-m", "alembic", "upgrade", "head"], CATALOG, env)
        with closing(sqlite3.connect(populated)) as db, db:
            assert db.execute("SELECT count(*) FROM demo_projects").fetchone()[0] == count
            assert db.execute("SELECT id FROM demo_users WHERE id='audit-user'").fetchone()[0] == "audit-user"
            assert db.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
        run([sys.executable, __file__, "project"], env=env)
        js = temp / "check.cjs"
        js.write_text(r'''const fs=require('fs'),path=require('path');
const root=process.argv[2],tmp=process.argv[3],ts=require(path.join(root,'node_modules/typescript'));
for(const name of ['data','server-demo-db']) {const input=fs.readFileSync(path.join(root,'lib',name+'.ts'),'utf8').replace('import "server-only";','');fs.writeFileSync(path.join(tmp,name+'.js'),ts.transpileModule(input,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)}
const db=require(path.join(tmp,'server-demo-db.js')).demoDb();const row=db.prepare('select id,founder_id,project_json from demo_projects where id=?').get('audit-project');if(row.founder_id!=='audit-user'||JSON.parse(row.project_json).name!=='Audit Project')throw Error('project identity mismatch');db.prepare('update demo_users set name=? where id=?').run('Updated from Node','audit-user');db.close();''', encoding="utf-8")
        env["ITHEURASIA_SERVER_DEMO"] = "1"
        run([str(NODE), str(js), str(DEMO_SOURCE), str(temp)], env=env)
        run([sys.executable, __file__, "verify"], env=env)
        env["WORK_CATALOG_DATABASE_URL"] = "sqlite:///" + work.as_posix()
        run([sys.executable, "-m", "alembic", "upgrade", "head"], WORK, env)
        run([sys.executable, __file__, "work"], env=env)
        print(f"OK: fresh and populated migrations, {count} preserved projects, shared demoDb/Python identity, work catalogue link (function-level; no HTTP)")


if __name__ == "__main__":
    main()
