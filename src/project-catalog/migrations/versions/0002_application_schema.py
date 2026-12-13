"""Adopt the application and authentication tables into Alembic."""
from alembic import op

revision = "0002_application_schema"
down_revision = "0001_project_catalog"


def upgrade():
    db = op.get_bind()
    statements = [
        """CREATE TABLE IF NOT EXISTS demo_users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, role TEXT NOT NULL, avatar TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL, verified INTEGER NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS contractor_memberships (user_id TEXT PRIMARY KEY REFERENCES demo_users(id))""",
        """CREATE TABLE IF NOT EXISTS demo_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES demo_users(id), expires_at INTEGER NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS demo_pending (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES demo_users(id), expires_at INTEGER NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS catalog_subscriptions (investor_id TEXT PRIMARY KEY REFERENCES demo_users(id), start_at TEXT NOT NULL, end_at TEXT NOT NULL, price_kopecks INTEGER NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS catalog_price_rules (id TEXT PRIMARY KEY, version INTEGER NOT NULL UNIQUE, scope TEXT NOT NULL, target TEXT NOT NULL, kopecks INTEGER NOT NULL, starts TEXT NOT NULL, ends TEXT NOT NULL, active INTEGER NOT NULL, author_id TEXT NOT NULL REFERENCES demo_users(id), created_at TEXT NOT NULL, disabled_by TEXT REFERENCES demo_users(id), disabled_at TEXT)""",
        """CREATE TABLE IF NOT EXISTS catalog_orders (id TEXT PRIMARY KEY, investor_id TEXT NOT NULL REFERENCES demo_users(id), project_id TEXT NOT NULL, project_name TEXT NOT NULL, kopecks INTEGER NOT NULL, rule_id TEXT NOT NULL REFERENCES catalog_price_rules(id), rule_version INTEGER NOT NULL, scope TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL, UNIQUE(investor_id,project_id))""",
        """CREATE TABLE IF NOT EXISTS service_requests (id TEXT PRIMARY KEY, investor_id TEXT NOT NULL REFERENCES demo_users(id), project_id TEXT NOT NULL, project_name TEXT NOT NULL, kind TEXT NOT NULL, service TEXT NOT NULL, text TEXT NOT NULL, city TEXT NOT NULL, plot TEXT NOT NULL, sample_price TEXT NOT NULL, grade TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, operation_key TEXT NOT NULL, fingerprint TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT '', UNIQUE(investor_id, operation_key))""",
        """CREATE TABLE IF NOT EXISTS request_messages (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES service_requests(id), sender_id TEXT NOT NULL REFERENCES demo_users(id), text TEXT NOT NULL, created_at TEXT NOT NULL, operation_key TEXT NOT NULL, fingerprint TEXT NOT NULL, UNIQUE(request_id, sender_id, operation_key))""",
        """CREATE TABLE IF NOT EXISTS request_actions (request_id TEXT NOT NULL REFERENCES service_requests(id), actor_id TEXT NOT NULL REFERENCES demo_users(id), operation_key TEXT NOT NULL, fingerprint TEXT NOT NULL, PRIMARY KEY(request_id,actor_id,operation_key))""",
        """CREATE TABLE IF NOT EXISTS request_status_history (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES service_requests(id), actor_id TEXT NOT NULL REFERENCES demo_users(id), from_status TEXT, to_status TEXT NOT NULL, created_at TEXT NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS app_mail (id TEXT PRIMARY KEY, recipient TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, kind TEXT NOT NULL, expires_at INTEGER NOT NULL, next_at INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0)""",
        """CREATE TABLE IF NOT EXISTS app_email_challenges (pending_hash TEXT PRIMARY KEY REFERENCES demo_pending(token_hash) ON DELETE CASCADE, last_sent INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)""",
        """CREATE TABLE IF NOT EXISTS app_migrations (id TEXT PRIMARY KEY)""",
        """CREATE TABLE IF NOT EXISTS google_identities (subject TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES demo_users(id), created_at INTEGER NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS google_flows (state_hash TEXT PRIMARY KEY, browser_hash TEXT NOT NULL, nonce TEXT NOT NULL, verifier TEXT NOT NULL, intent TEXT NOT NULL, role TEXT NOT NULL, locale TEXT NOT NULL, session_hash TEXT, user_id TEXT REFERENCES demo_users(id), expires_at INTEGER NOT NULL)""",
    ]
    for statement in statements:
        db.exec_driver_sql(statement)
    columns = {row[1] for row in db.exec_driver_sql("PRAGMA table_info(service_requests)")}
    if "updated_at" not in columns:
        db.exec_driver_sql("ALTER TABLE service_requests ADD COLUMN updated_at TEXT NOT NULL DEFAULT ''")
    db.exec_driver_sql("UPDATE service_requests SET updated_at=created_at WHERE updated_at=''")


def downgrade():
    raise RuntimeError("The test catalogue migration is forward-only")
