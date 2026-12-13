from alembic import context

from database import engine


with engine.connect() as connection:
    connection.exec_driver_sql("BEGIN IMMEDIATE")
    context.configure(
        connection=connection,
        version_table="project_catalog_version",
        transactional_ddl=True,
    )
    context.run_migrations()
    connection.commit()
