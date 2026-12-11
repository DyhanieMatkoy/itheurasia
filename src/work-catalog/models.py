from sqlalchemy import Boolean, Date, ForeignKey, Index, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import mapped_column
from database import Base


class Document(Base):
    __tablename__ = "estimate_documents"
    id = mapped_column(String(36), primary_key=True)
    project_id = mapped_column(String(100), index=True, nullable=False)
    kind = mapped_column(String(20), nullable=False)
    number = mapped_column(String(100), nullable=False)
    date = mapped_column(Date, nullable=False)
    title = mapped_column(String(200), nullable=False)


class Work(Base):
    __tablename__ = "estimate_works"
    id = mapped_column(String(36), primary_key=True)
    document_id = mapped_column(ForeignKey("estimate_documents.id", ondelete="CASCADE"), nullable=False)
    line_number = mapped_column(Integer, nullable=False)
    source_work_id = mapped_column(String(64))
    name = mapped_column(String(500), nullable=False)
    work_type = mapped_column(String(64), nullable=False)
    city = mapped_column(String(120), nullable=False)
    city_key = mapped_column(String(120), nullable=False)
    unit = mapped_column(String(32), nullable=False)
    quantity = mapped_column(Numeric(16, 3), nullable=False)
    price = mapped_column(Numeric(16, 2), nullable=False)
    labor_rate = mapped_column(Numeric(16, 3), nullable=False)
    closed = mapped_column(Boolean, nullable=False)
    __table_args__ = (UniqueConstraint("document_id", "line_number"), Index("ix_work_facets", "closed", "city_key", "work_type"))


class Component(Base):
    __tablename__ = "work_specifications"
    id = mapped_column(String(36), primary_key=True)
    work_id = mapped_column(ForeignKey("estimate_works.id", ondelete="CASCADE"), index=True, nullable=False)
    component_type = mapped_column(String(12), nullable=False)
    component_name = mapped_column(String(500), nullable=False)
    unit_name = mapped_column(String(128), nullable=False)
    consumption_rate = mapped_column(Numeric(16, 6), nullable=False)
    unit_price = mapped_column(Numeric(16, 2), nullable=False)
