import os
from pathlib import Path

from sqlalchemy import URL, create_engine, event

path = Path(os.environ["ITHEURASIA_DEMO_DB_PATH"]).resolve()
path.parent.mkdir(parents=True, exist_ok=True)
engine = create_engine(URL.create("sqlite", database=str(path)), connect_args={"timeout": 5})


@event.listens_for(engine, "connect")
def configure_sqlite(connection, _record):
    connection.execute("PRAGMA foreign_keys=ON")
