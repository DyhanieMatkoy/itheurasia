from pathlib import Path
from os import getenv

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


sqlite_file = Path(__file__).resolve().parents[1] / "data" / "work-catalog.sqlite"
url = getenv("WORK_CATALOG_DATABASE_URL", f"sqlite:///{sqlite_file.as_posix()}")
engine = create_engine(url)
if engine.dialect.name == "sqlite":
    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")
