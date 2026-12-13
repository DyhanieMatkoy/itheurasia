"""Copy an application SQLite database and apply its Alembic migrations."""
import argparse
from contextlib import closing
import os
from pathlib import Path
import sqlite3

from alembic import command
from alembic.config import Config


def main():
    parser = argparse.ArgumentParser(description="Copy a SQLite application database and upgrade its schema")
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    source = args.source.resolve(strict=True)
    target = args.destination.resolve()
    if source == target or target.exists():
        parser.error("Destination must be a new file distinct from the source")
    target.parent.mkdir(parents=True, exist_ok=True)
    # Reserve the name first so concurrent imports cannot overwrite one another.
    with target.open("xb"):
        pass
    try:
        with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True)) as src:
            with closing(sqlite3.connect(target)) as dst:
                src.backup(dst)
        os.environ["ITHEURASIA_DEMO_DB_PATH"] = str(target)
        command.upgrade(Config(str(Path(__file__).with_name("alembic.ini"))), "head")
        with closing(sqlite3.connect(target)) as db:
            if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise RuntimeError("SQLite integrity check failed")
            violations = db.execute("PRAGMA foreign_key_check").fetchall()
            if violations:
                raise RuntimeError(f"Foreign key violations: {len(violations)}")
        print(f"Migrated database: {target}")
    except Exception:
        # Keep the new database for inspection after a failure.
        print(f"Incomplete destination retained: {target}")
        raise


if __name__ == "__main__":
    main()
