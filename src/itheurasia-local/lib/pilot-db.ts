import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { exampleProjects } from "./pilot-examples";

type Project = {
  id: string;
  title: string;
  summary: string;
  example: number;
  active: number;
};

type Lead = {
  id: string;
  project_title: string;
  name: string;
  contact: string;
  message: string;
  created_at: number;
  reviewed: number;
  mail_status: "pending" | "sent" | "failed";
  attempts: number;
};

let connection: DatabaseSync | undefined;

export function pilotDb() {
  if (connection) return connection;
  const file = resolve(process.env.PILOT_DB_PATH || "data/pilot.sqlite");
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  try {
    db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;");
    db.exec("BEGIN IMMEDIATE");
    const version = Number(db.prepare("PRAGMA user_version").get()?.user_version);
    if (version === 0) {
      db.exec(`
        CREATE TABLE projects (
          id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, summary TEXT NOT NULL,
          example INTEGER NOT NULL DEFAULT 0 CHECK (example IN (0, 1)),
          active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
        ) STRICT;
        CREATE TABLE leads (
          id TEXT PRIMARY KEY NOT NULL, request_id TEXT UNIQUE NOT NULL,
          project_id TEXT NOT NULL REFERENCES projects(id), name TEXT NOT NULL,
          contact TEXT NOT NULL, message TEXT NOT NULL, created_at INTEGER NOT NULL,
          reviewed INTEGER NOT NULL DEFAULT 0 CHECK (reviewed IN (0, 1)),
          mail_status TEXT NOT NULL DEFAULT 'pending' CHECK (mail_status IN ('pending', 'sent', 'failed')),
          attempts INTEGER NOT NULL DEFAULT 0, mail_due_at INTEGER NOT NULL
        ) STRICT;
        CREATE INDEX leads_created ON leads(created_at);
        CREATE INDEX leads_mail_due ON leads(mail_status, mail_due_at);
        PRAGMA user_version = 1;
      `);
      const insert = db.prepare("INSERT INTO projects (id, title, summary, example) VALUES (?, ?, ?, 1)");
      for (const project of exampleProjects) insert.run(project.id, project.title, project.summary);
    } else if (version !== 1) {
      throw new Error("Unsupported ITHEurasia database version");
    }
    db.exec("COMMIT");
    connection = db;
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function listProjects(all = false) {
  return pilotDb().prepare(all
    ? "SELECT * FROM projects ORDER BY active DESC, example, title"
    : "SELECT * FROM projects WHERE active = 1 ORDER BY example, title").all() as Project[];
}

export function getProject(id: string) {
  return pilotDb().prepare("SELECT * FROM projects WHERE id = ? AND active = 1").get(id) as Project | undefined;
}

export function addProject(title: string, summary: string) {
  pilotDb().prepare("INSERT INTO projects (id, title, summary) VALUES (?, ?, ?)").run(randomUUID(), title, summary);
}

export function setProjectActive(id: string, active: boolean) {
  pilotDb().prepare("UPDATE projects SET active = ? WHERE id = ?").run(Number(active), id);
}

export function recordLead(input: { requestId: string; projectId: string; name: string; contact: string; message: string }) {
  const db = pilotDb();
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    const previous = db.prepare("SELECT id, project_id, name, contact, message FROM leads WHERE request_id = ?").get(input.requestId);
    let result: { id: string } | { error: "conflict" | "missing" | "limit" };
    if (previous) {
      result = previous.project_id === input.projectId && previous.name === input.name &&
        previous.contact === input.contact && previous.message === input.message
        ? { id: String(previous.id) } : { error: "conflict" };
    } else if (!getProject(input.projectId)) {
      result = { error: "missing" };
    } else if (Number(db.prepare("SELECT count(*) AS total FROM leads WHERE created_at > ?").get(now - 3_600_000)?.total) >= 30) {
      result = { error: "limit" };
    } else {
      const id = randomUUID();
      db.prepare(`INSERT INTO leads (id, request_id, project_id, name, contact, message, created_at, mail_due_at)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, input.requestId, input.projectId, input.name, input.contact, input.message, now, now);
      result = { id };
    }
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function listLeads(page: number) {
  return pilotDb().prepare(`SELECT leads.*, projects.title AS project_title FROM leads
    JOIN projects ON projects.id = leads.project_id
    ORDER BY reviewed, created_at DESC LIMIT 51 OFFSET ?`).all((page - 1) * 50) as Lead[];
}

export function reviewLead(id: string) {
  pilotDb().prepare("UPDATE leads SET reviewed = 1 WHERE id = ?").run(id);
}

export function deleteReviewedLead(id: string) {
  pilotDb().prepare("DELETE FROM leads WHERE id = ? AND reviewed = 1").run(id);
}

export function retryLeadMail(id: string) {
  pilotDb().prepare("UPDATE leads SET mail_status = 'pending', attempts = 0, mail_due_at = ? WHERE id = ? AND mail_status = 'failed'")
    .run(Date.now(), id);
}

export function claimLeadMail() {
  const now = Date.now();
  return pilotDb().prepare(`UPDATE leads SET mail_due_at = ? WHERE id = (
    SELECT id FROM leads WHERE mail_status = 'pending' AND mail_due_at <= ? ORDER BY mail_due_at LIMIT 1
  ) RETURNING id, attempts`).get(now + 300_000, now) as { id: string; attempts: number } | undefined;
}

export function finishLeadMail(id: string, status: Lead["mail_status"], attempts: number, due: number) {
  pilotDb().prepare("UPDATE leads SET mail_status = ?, attempts = ?, mail_due_at = ? WHERE id = ?")
    .run(status, attempts, due, id);
}
