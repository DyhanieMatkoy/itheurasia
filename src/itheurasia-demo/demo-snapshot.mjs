import { chmodSync, closeSync, existsSync, fsyncSync, mkdtempSync, openSync, renameSync, rmSync, statSync } from "node:fs";
import { createReadStream, createWriteStream } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { DatabaseSync, backup } from "node:sqlite";

process.umask(0o077);
const [action, file] = process.argv.slice(2);
if (!["backup", "restore"].includes(action) || !file) throw new Error("Usage: demo-snapshot.mjs backup|restore DB");
const database = resolve(file);
const work = mkdtempSync(join(dirname(database), ".snapshot-"));
const snapshot = join(work, "snapshot.sqlite");

function open(path, readOnly = false) {
  return new DatabaseSync(path, { readOnly, timeout: 5000 });
}
function validate(db) {
  const count = db.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE type='table' AND name IN ('demo_users','demo_sessions','demo_projects')").get().n;
  if (count !== 3 || db.prepare("PRAGMA quick_check").get().quick_check !== "ok" ||
      db.prepare("PRAGMA foreign_key_check").get()) throw new Error("Invalid demo database");
}
function sync(path, flags) {
  const fd = openSync(path, flags);
  try { fsyncSync(fd); } finally { closeSync(fd); }
}

try {
  if (action === "backup") {
    const source = open(database, true);
    try { await backup(source, snapshot); } finally { source.close(); }
    const copy = open(snapshot);
    try {
      copy.exec("PRAGMA journal_mode=DELETE");
      validate(copy);
    } finally { copy.close(); }
    await pipeline(createReadStream(snapshot), process.stdout);
  } else {
    await pipeline(process.stdin, createWriteStream(snapshot, { flags: "wx", mode: 0o600 }));
    if (statSync(snapshot).size === 0) throw new Error("Empty snapshot");
    const incoming = open(snapshot, true);
    try {
      validate(incoming);
      if (incoming.prepare("PRAGMA journal_mode").get().journal_mode !== "delete") throw new Error("Snapshot must be standalone (DELETE journal mode)");
    } finally { incoming.close(); }
    if (existsSync(database)) {
      const current = open(database);
      try {
        validate(current);
        if (current.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get().busy !== 0 ||
            current.prepare("PRAGMA journal_mode=DELETE").get().journal_mode !== "delete") throw new Error("Demo database is busy");
      } finally { current.close(); }
    }
    for (const suffix of ["-wal", "-shm", "-journal"]) {
      if (existsSync(database + suffix)) throw new Error("Live database sidecar still present: " + suffix);
    }
    chmodSync(snapshot, 0o600);
    sync(snapshot, "r+");
    renameSync(snapshot, database);
    if (process.platform !== "win32") sync(dirname(database), "r");
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
