"""Persist company details without modifying existing accounts."""
from alembic import op

revision = "0003_company_profiles"
down_revision = "0002_application_schema"


def upgrade():
    op.get_bind().exec_driver_sql("""CREATE TABLE company_profiles (
        user_id TEXT PRIMARY KEY REFERENCES demo_users(id),
        details TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )""")


def downgrade():
    raise RuntimeError("The test catalogue migration is forward-only")
