"""Exercise JSON document endpoints over HTTP on an isolated work-catalog DB."""
import copy
import json
import os
from pathlib import Path
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

src = Path(__file__).resolve().parent
catalog = src / "work-catalog"
deps = catalog / ".deps"
with tempfile.TemporaryDirectory(prefix="itheurasia-document-import-") as temporary:
    database = Path(temporary) / "work.sqlite"
    env = {**os.environ, "WORK_CATALOG_DATABASE_URL":"sqlite:///" + database.as_posix(),
           "PYTHONPATH":os.pathsep.join(filter(None, [str(deps), os.environ.get("PYTHONPATH")]))}
    flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=catalog, env=env,
                   check=True, creationflags=flags)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    base = f"http://127.0.0.1:{port}"

    def call(path, body=None):
        data = body if isinstance(body, bytes) else json.dumps(body).encode() if body is not None else None
        request = Request(base + path, data=data, headers={"Content-Type":"application/json"})
        try:
            with urlopen(request, timeout=3) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            with error:
                return error.code, json.load(error)

    with (Path(temporary) / "server.log").open("w+", encoding="utf-8") as log:
        process = subprocess.Popen([sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1",
                                    "--port", str(port), "--log-level", "warning"], cwd=catalog, env=env,
                                   stdout=log, stderr=log, creationflags=flags)
        try:
            path = "/v1/projects/land-import-test/documents"
            for attempt in range(60):
                assert process.poll() is None, "work-catalog stopped during startup"
                try:
                    assert call(path)[0] == 200
                    break
                except (URLError, TimeoutError):
                    time.sleep(0.1)
            else:
                raise RuntimeError("work-catalog startup timeout")
            document = json.loads((catalog / "example-estimate.json").read_text(encoding="utf-8"))
            status, response = call(path, document)
            assert status == 201, response
            saved = call(path)[1]["documents"]
            assert len(saved) == 1 and saved[0]["id"] == response["id"]
            assert not call("/v1/projects/other-land/documents")[1]["documents"]
            invalid = copy.deepcopy(document)
            invalid["lines"][0]["quantity"] = "-1"
            assert call(path, invalid)[0] == 422
            assert call(path, b"{broken")[0] == 422
            assert call(path)[1]["documents"] == saved, "failed import preserved saved document"
            db = sqlite3.connect(database)
            try:
                assert db.execute("SELECT project_id FROM estimate_documents").fetchone()[0] == "land-import-test"
            finally:
                db.close()
            print("PASS real HTTP JSON import, project identity/isolation, invalid structure/JSON, saved data preserved (no browser)")
        except BaseException:
            log.flush(); log.seek(0); print(log.read(), file=sys.stderr)
            raise
        finally:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill(); process.wait(timeout=5)
