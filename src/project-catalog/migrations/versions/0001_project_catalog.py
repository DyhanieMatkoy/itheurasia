"""Adopt existing project and review rows and seed the industry dictionary."""

import json
from pathlib import Path

from alembic import op
from sqlalchemy import text

revision = "0001_project_catalog"
down_revision = None


def upgrade():
    db = op.get_bind()
    db.exec_driver_sql("""
        CREATE TABLE IF NOT EXISTS demo_projects (
            id TEXT PRIMARY KEY, founder_id TEXT NOT NULL, status TEXT NOT NULL,
            revision INTEGER NOT NULL, project_json TEXT NOT NULL, deleted_at TEXT, deleted_by TEXT
        )
    """)
    db.exec_driver_sql("""
        CREATE TABLE IF NOT EXISTS demo_project_reviews (
            id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES demo_projects(id),
            revision INTEGER NOT NULL, decision TEXT NOT NULL, reason TEXT NOT NULL,
            actor_id TEXT NOT NULL REFERENCES demo_users(id), actor_name TEXT NOT NULL,
            at TEXT NOT NULL, project_name TEXT NOT NULL, UNIQUE(project_id,revision)
        )
    """)
    db.exec_driver_sql("""
        CREATE TABLE catalog_industries (
            id TEXT PRIMARY KEY, names TEXT NOT NULL, color TEXT NOT NULL, icon TEXT NOT NULL,
            position INTEGER NOT NULL, archived INTEGER NOT NULL DEFAULT 0,
            revision INTEGER NOT NULL DEFAULT 1
        )
    """)
    seed = json.loads((Path(__file__).parents[1] / "catalog_seed.json").read_text(encoding="utf-8"))
    db.execute(text("""
        INSERT OR IGNORE INTO demo_projects (id,founder_id,status,revision,project_json)
        VALUES (:id,:founderId,:status,0,:project_json)
    """), [
        dict(id=p["id"], founderId=p["founderId"], status=p["status"], project_json=json.dumps(p, ensure_ascii=False))
        for p in seed["projects"]
    ])
    industries = seed["industries"]
    known_ids = {row["id"] for row in industries}
    locales = industries[0]["names"]
    references = {
        row[0] for row in db.exec_driver_sql("SELECT json_extract(project_json,'$.industry') FROM demo_projects")
        if isinstance(row[0], str) and row[0]
    }
    if db.exec_driver_sql("SELECT 1 FROM sqlite_master WHERE name='catalog_price_rules' AND type='table'").scalar():
        references.update(row[0] for row in db.exec_driver_sql("SELECT target FROM catalog_price_rules WHERE scope='section'"))
    rows = [dict(row, names=json.dumps(row["names"], ensure_ascii=False), archived=0) for row in industries]
    for industry_id in sorted(references - known_ids):
        rows.append(dict(
            id=industry_id, names=json.dumps(dict.fromkeys(locales, industry_id), ensure_ascii=False),
            color="#888888", icon="FolderKanban", position=len(rows), archived=1,
        ))
    db.execute(text("""
        INSERT INTO catalog_industries (id,names,color,icon,position,archived)
        VALUES (:id,:names,:color,:icon,:position,:archived)
    """), rows)


def downgrade():
    raise RuntimeError("The test catalogue migration is forward-only")
