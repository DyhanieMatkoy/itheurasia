from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from database import engine
from models import Component, Document, Work

app = FastAPI(title="ITHEurasia Work Catalogue", version="1.0")
WorkType = Literal["finishing", "electrical", "plumbing", "structural", "other"]
Quantity = Annotated[Decimal, Field(gt=0, max_digits=16, decimal_places=3)]
Money = Annotated[Decimal, Field(ge=0, max_digits=16, decimal_places=2)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Resource(Input):
    component_type: Literal["Material", "Labor", "Equipment", "Other"]
    component_name: str = Field(min_length=1, max_length=500)
    unit_name: str = Field(min_length=1, max_length=128)
    consumption_rate: Decimal = Field(gt=0, max_digits=16, decimal_places=6)
    unit_price: Money = Decimal(0)


class WorkLine(Input):
    line_number: int = Field(ge=1, le=10000)
    source_work_id: str | None = Field(default=None, max_length=64)
    name: str = Field(min_length=1, max_length=500)
    work_type: WorkType
    city: str = Field(min_length=1, max_length=120)
    unit: str = Field(min_length=1, max_length=32)
    quantity: Quantity
    price: Money = Decimal(0)
    labor_rate: Decimal = Field(default=Decimal(0), ge=0, max_digits=16, decimal_places=3)
    closed: bool = False
    specifications: list[Resource] = Field(default_factory=list, max_length=50)


class DocumentInput(Input):
    kind: Literal["estimate", "specification"]
    number: str = Field(default="", max_length=100)
    date: date
    title: str = Field(min_length=1, max_length=200)
    lines: list[WorkLine] = Field(min_length=1, max_length=250)

    @model_validator(mode="after")
    def unique_lines(self):
        if len({line.line_number for line in self.lines}) != len(self.lines):
            raise ValueError("Line numbers must be unique")
        return self


class Filter(Input):
    project_ids: list[str]
    city: str | None = Field(default=None, max_length=120)
    work_type: WorkType | None = None


class WorkStatus(Input):
    closed: bool


def city_key(city: str) -> str:
    return " ".join(city.split()).casefold()


def public_work(work: Work):
    return {"id": work.id, "name": work.name, "workType": work.work_type, "city": work.city,
            "unit": work.unit, "quantity": work.quantity}


@app.get("/health")
def health():
    with Session(engine) as db:
        db.execute(select(Document.id).limit(1))
    return {"status": "ok"}


@app.post("/v1/search")
def search(filters: Filter):
    base = (Work.closed.is_(False), Document.project_id.in_(filters.project_ids))
    cities = [Work.city_key == city_key(filters.city)] if filters.city else []
    types = [Work.work_type == filters.work_type] if filters.work_type else []
    with Session(engine) as db, db.begin():
        matching = db.execute(select(Document.project_id, Work).join(Document)
            .where(*base, *cities, *types).order_by(Document.project_id, Work.city_key, Work.line_number, Work.id))
        projects = {}
        for project_id, work in matching:
            projects.setdefault(project_id, []).append(public_work(work))
        city_counts = db.execute(select(Work.city_key, func.min(Work.city), func.count(distinct(Document.project_id)))
            .join(Document).where(*base, *types).group_by(Work.city_key).order_by(Work.city_key))
        type_counts = db.execute(select(Work.work_type, func.count(distinct(Document.project_id)))
            .join(Document).where(*base, *cities).group_by(Work.work_type).order_by(Work.work_type))
        return {"projects": [{"id": key, "works": value} for key, value in projects.items()],
                "cities": [{"value": key, "label": label, "count": count} for key, label, count in city_counts],
                "workTypes": [{"value": key, "count": count} for key, count in type_counts]}


@app.post("/v1/projects/{project_id}/documents", status_code=201)
def attach_document(project_id: str, payload: DocumentInput):
    with Session(engine) as db, db.begin():
        document = Document(id=str(uuid4()), project_id=project_id, **payload.model_dump(exclude={"lines"}))
        db.add(document)
        db.flush()
        for line in payload.lines:
            work = Work(id=str(uuid4()), document_id=document.id, city_key=city_key(line.city),
                        **line.model_dump(exclude={"specifications"}))
            db.add(work)
            db.flush()
            db.add_all(Component(id=str(uuid4()), work_id=work.id, **part.model_dump()) for part in line.specifications)
        return {"id": document.id}


@app.get("/v1/projects/{project_id}/documents")
def list_documents(project_id: str):
    with Session(engine) as db:
        documents = []
        for doc in db.scalars(select(Document).where(Document.project_id == project_id).order_by(Document.date.desc(), Document.id)):
            lines = []
            for work in db.scalars(select(Work).where(Work.document_id == doc.id).order_by(Work.line_number)):
                resources = []
                for part in db.scalars(select(Component).where(Component.work_id == work.id).order_by(Component.component_name)):
                    planned = part.consumption_rate * work.quantity
                    resources.append({"type": part.component_type, "name": part.component_name,
                                      "unit": part.unit_name, "quantity": planned, "cost": planned * part.unit_price})
                lines.append({**public_work(work), "closed": work.closed, "resources": resources})
            documents.append({"id": doc.id, "title": doc.title, "kind": doc.kind,
                              "number": doc.number, "date": doc.date, "lines": lines})
        return {"documents": documents}


@app.patch("/v1/projects/{project_id}/works/{work_id}")
def set_status(project_id: str, work_id: str, payload: WorkStatus):
    with Session(engine) as db, db.begin():
        work = db.scalar(select(Work).join(Document).where(Work.id == work_id, Document.project_id == project_id))
        if not work:
            raise HTTPException(404, "Work not found")
        work.closed = payload.closed
        return {"id": work_id, "closed": work.closed}
