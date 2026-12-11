from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None


def upgrade():
    op.create_table("estimate_documents", sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("project_id", sa.String(100), nullable=False), sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("number", sa.String(100), nullable=False), sa.Column("date", sa.Date(), nullable=False),
        sa.Column("title", sa.String(200), nullable=False))
    op.create_index("ix_estimate_documents_project_id", "estimate_documents", ["project_id"])
    op.create_table("estimate_works", sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("document_id", sa.String(36), sa.ForeignKey("estimate_documents.id", ondelete="CASCADE"), nullable=False),
        sa.Column("line_number", sa.Integer(), nullable=False), sa.Column("source_work_id", sa.String(64)),
        sa.Column("name", sa.String(500), nullable=False), sa.Column("work_type", sa.String(64), nullable=False),
        sa.Column("city", sa.String(120), nullable=False), sa.Column("city_key", sa.String(120), nullable=False),
        sa.Column("unit", sa.String(32), nullable=False), sa.Column("quantity", sa.Numeric(16, 3), nullable=False),
        sa.Column("price", sa.Numeric(16, 2), nullable=False), sa.Column("labor_rate", sa.Numeric(16, 3), nullable=False),
        sa.Column("closed", sa.Boolean(), nullable=False), sa.UniqueConstraint("document_id", "line_number"))
    op.create_index("ix_work_facets", "estimate_works", ["closed", "city_key", "work_type"])
    op.create_table("work_specifications", sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("work_id", sa.String(36), sa.ForeignKey("estimate_works.id", ondelete="CASCADE"), nullable=False),
        sa.Column("component_type", sa.String(12), nullable=False), sa.Column("component_name", sa.String(500), nullable=False),
        sa.Column("unit_name", sa.String(128), nullable=False), sa.Column("consumption_rate", sa.Numeric(16, 6), nullable=False),
        sa.Column("unit_price", sa.Numeric(16, 2), nullable=False))
    op.create_index("ix_work_specifications_work_id", "work_specifications", ["work_id"])


def downgrade():
    for table in ("work_specifications", "estimate_works", "estimate_documents"):
        op.drop_table(table)
