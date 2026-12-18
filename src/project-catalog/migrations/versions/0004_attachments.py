"""Store pilot attachments in the existing application database."""
from alembic import op
revision = "0004_attachments"
down_revision = "0003_company_profiles"
def upgrade():
    op.get_bind().exec_driver_sql("""CREATE TABLE attachments (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES demo_users(id),
        project_id TEXT REFERENCES demo_projects(id), filename TEXT NOT NULL,
        content_type TEXT NOT NULL, content BLOB NOT NULL, created_at TEXT NOT NULL
    )""")
def downgrade():
    raise RuntimeError("The test catalogue migration is forward-only")
