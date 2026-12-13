import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { delimiter, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL(".", import.meta.url));

export async function startTestProjectCatalog(database, source = join(src, "project-catalog")) {
  const localDeps = [join(src, "project-catalog", ".deps"), join(src, "work-catalog", ".deps")].find(existsSync);
  const env = {
    ...process.env,
    ITHEURASIA_DEMO_DB_PATH: database,
    PYTHONPATH: [localDeps, process.env.PYTHONPATH].filter(Boolean).join(delimiter),
  };
  const python = process.env.ITHEURASIA_PYTHON || "python";
  const options = {cwd:source, env, windowsHide:true};
  const migration = spawnSync(python, ["-m", "alembic", "upgrade", "head"], {...options, stdio:"inherit"});
  if (migration.error) throw migration.error;
  if (migration.status !== 0) throw Error("Project catalogue migration failed");

  const port = await new Promise((resolve, reject) => {
    const socket = createServer();
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", () => {
      const {port} = socket.address();
      socket.close(() => resolve(port));
    });
  });
  const url = `http://127.0.0.1:${port}`;
  const child = spawn(python, ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", String(port), "--log-level", "warning"], {
    ...options, stdio:"inherit",
  });
  let error;
  child.once("error", failure => { error = failure; });
  const stop = async () => {
    if (error || child.exitCode !== null || child.signalCode !== null) return;
    const exited = new Promise(resolve => child.once("exit", resolve));
    child.kill();
    await Promise.race([exited, delay(4000, undefined, {ref:false})]);
  };
  try {
    for (let attempt = 0; attempt < 60; attempt++) {
      if (error || child.exitCode !== null) throw error || Error("Project catalogue exited");
      try {
        if ((await fetch(url + "/health", {signal:AbortSignal.timeout(1000)})).ok) return {url, stop};
      } catch {
        // Wait for uvicorn to bind the test socket.
      }
      await delay(150);
    }
    throw Error("Project catalogue did not start");
  } catch (failure) {
    await stop();
    throw failure;
  }
}
