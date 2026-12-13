import json
from datetime import datetime, timezone
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import FastAPI, Header, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from sqlalchemy import text

from database import engine

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
LOCALES = ("ru", "en", "kk", "zh", "uz", "tg", "hy", "be")
STATUSES = {"approved": "active", "changes": "changes", "rejected": "rejected"}
Identifier = Annotated[str, StringConstraints(pattern=r"^[a-zA-Z0-9-]{1,80}$")]
IndustryId = Annotated[str, StringConstraints(pattern=r"^[a-z0-9][a-z0-9-]{0,79}$")]
Revision = Annotated[int, Field(ge=0)]
ActorId = Annotated[str, Header(alias="X-Catalog-Actor")]


class Payload(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class ProjectFields(Payload):
    name: str = Field(max_length=120)
    industry: str = Field(min_length=1, max_length=80)
    country: str
    stage: str
    shortDesc: str = Field(max_length=200)
    longDesc: str = Field(max_length=5000)
    pitchDeckUrl: str = Field(max_length=2000)
    targetAmount: float
    minTicket: float
    equityOffered: float
    roundCloseDate: str = Field(max_length=10)


class Save(Payload):
    revision: Revision | None
    fields: ProjectFields
    submit: bool


class Review(Payload):
    revision: Revision
    decision: Literal["approved", "changes", "rejected"]
    comment: str = Field(max_length=1000)


class ChangeRevision(Payload):
    revision: Revision


class IndustryNames(Payload):
    names: dict[str, Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]]

    @field_validator("names")
    @classmethod
    def all_locales(cls, names):
        if set(names) != set(LOCALES):
            raise ValueError("Provide a name for each supported locale")
        return names


class IndustryCreate(IndustryNames):
    id: IndustryId

    @field_validator("id")
    @classmethod
    def available_id(cls, value):
        if value == "all":
            raise ValueError("Reserved industry ID")
        return value


class IndustryUpdate(IndustryNames, ChangeRevision):
    pass


class IndustryArchive(ChangeRevision):
    archived: bool


def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def dump(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False)


def first(db, sql, **params):
    return db.execute(text(sql), params).mappings().first()


def actor(db, user_id, *roles):
    user = first(db, "SELECT id,name,role FROM demo_users WHERE id=:id AND verified=1", id=user_id)
    if not user or user["role"] not in roles:
        raise HTTPException(403, "forbidden")
    return user


def project_row(db, project_id):
    return first(db, "SELECT * FROM demo_projects WHERE id=:id", id=project_id)


def record(row, reviews):
    result = {"project": json.loads(row["project_json"]), "revision": row["revision"], "reviews": reviews}
    if row["deleted_at"]:
        result.update(deletedAt=row["deleted_at"], deletedBy=row["deleted_by"])
    return result


def entries(db, project_rows):
    reviews = {}
    if project_rows:
        # The query is restricted to projects already selected for this actor.
        ids = dump([row["id"] for row in project_rows])
        for row in db.execute(text("""
            SELECT project_id, decision, reason, at, actor_name AS by, revision, project_name AS projectName
            FROM demo_project_reviews WHERE project_id IN (SELECT value FROM json_each(:ids)) ORDER BY rowid
        """), {"ids": ids}).mappings():
            item = dict(row)
            reviews.setdefault(item.pop("project_id"), []).append(item)
    return [record(row, reviews.get(row["id"], [])) for row in project_rows]


def industry(row):
    return {
        "id": row["id"], "names": json.loads(row["names"]), "color": row["color"], "icon": row["icon"],
        "archived": bool(row["archived"]), "revision": row["revision"],
    }


@app.get("/health")
def health():
    with engine.connect() as db:
        db.execute(text("SELECT 1 FROM catalog_industries LIMIT 1"))
    return {"ok": True}


@app.get("/industries")
def industries():
    with engine.connect() as db:
        rows = db.execute(text("SELECT * FROM catalog_industries ORDER BY position, id")).mappings()
        return {"industries": [industry(row) for row in rows]}


@app.post("/industries")
def create_industry(user_id: ActorId, value: IndustryCreate):
    with engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        actor(db, user_id, "admin")
        if first(db, "SELECT 1 FROM catalog_industries WHERE id=:id", id=value.id):
            raise HTTPException(409, "duplicate")
        db.execute(text("""
            INSERT INTO catalog_industries (id,names,color,icon,position)
            SELECT :id,:names,'#888888','FolderKanban',COALESCE(MAX(position)+1,0) FROM catalog_industries
        """), {"id": value.id, "names": dump(value.names)})
    return {"ok": True}


@app.put("/industries/{industry_id}")
def update_industry(industry_id: str, user_id: ActorId, value: IndustryUpdate):
    with engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        actor(db, user_id, "admin")
        result = db.execute(text("""
            UPDATE catalog_industries SET names=:names, revision=revision+1 WHERE id=:id AND revision=:rev
        """), {"id": industry_id, "rev": value.revision, "names": dump(value.names)})
        if result.rowcount != 1:
            raise HTTPException(409, "conflict")
    return {"ok": True}


@app.patch("/industries/{industry_id}")
def archive_industry(industry_id: str, user_id: ActorId, value: IndustryArchive):
    with engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        actor(db, user_id, "admin")
        result = db.execute(text("""
            UPDATE catalog_industries SET archived=:archived, revision=revision+1 WHERE id=:id AND revision=:rev
        """), {"id": industry_id, "rev": value.revision, "archived": value.archived})
        if result.rowcount != 1:
            raise HTTPException(409, "conflict")
    return {"ok": True}


@app.get("/published")
def published(project_id: Annotated[str | None, Query(alias="id")] = None):
    with engine.connect() as db:
        rows = db.execute(text("""
            SELECT project_json FROM demo_projects WHERE status='active' AND deleted_at IS NULL
            AND (:id IS NULL OR id=:id) ORDER BY rowid DESC
        """), {"id": project_id}).scalars()
        projects = []
        for raw in rows:
            project = json.loads(raw)
            project.pop("moderationComment", None)
            projects.append(project)
        if project_id is None:
            return {"projects": projects}
        if not projects:
            raise HTTPException(404, "notFound")
        return {"project": projects[0]}


@app.get("/projects")
def projects(user_id: ActorId, project_id: Annotated[str | None, Query(alias="id")] = None):
    with engine.connect() as db:
        db.exec_driver_sql("BEGIN")
        user = actor(db, user_id, "admin", "founder")
        rows = db.execute(text("""
            SELECT * FROM demo_projects WHERE (:admin OR founder_id=:owner)
            AND (:id IS NULL OR (id=:id AND deleted_at IS NULL)) ORDER BY rowid DESC
        """), {"admin": user["role"] == "admin", "owner": user_id, "id": project_id}).mappings().all()
        if project_id and not rows:
            raise HTTPException(404, "notFound")
        return {"entries": entries(db, rows)}


@app.put("/projects/{project_id}")
def save_project(project_id: Identifier, user_id: ActorId, value: Save):
    with engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        user = actor(db, user_id, "founder")
        current = project_row(db, project_id)
        if current and (
            current["deleted_at"] or current["founder_id"] != user_id
            or current["status"] not in ("draft", "changes")
        ):
            raise HTTPException(409, "conflict")
        if value.revision != (current["revision"] if current else None):
            raise HTTPException(409, "conflict")
        project = json.loads(current["project_json"]) if current else {}
        fields = value.fields.model_dump()
        section = first(db, "SELECT archived FROM catalog_industries WHERE id=:id", id=fields["industry"])
        if not section or (section["archived"] and fields["industry"] != project.get("industry")):
            raise HTTPException(409, "invalidIndustry")
        if len(fields["name"].strip()) < 3:
            raise HTTPException(409, "invalidName")
        if not current:
            project.update(raisedAmount=0, investorsCount=0, cover="", team=[], milestones=[], docs=[])
        project.update(fields)
        for key in ("shortDesc", "longDesc"):
            project[key] = dict.fromkeys(LOCALES, fields[key].strip())
        project.update(
            id=project_id, name=fields["name"].strip(), pitchDeckUrl=fields["pitchDeckUrl"].strip(),
            status="review" if value.submit else "draft",
            founderId=user_id, founderName=project.get("founderName", user["name"]), submittedAt=now(),
        )
        project.pop("moderationComment", None)
        db.execute(text("""
            INSERT INTO demo_projects (id,founder_id,status,revision,project_json)
            VALUES (:id,:owner,:status,:revision,:project)
            ON CONFLICT(id) DO UPDATE SET status=excluded.status,revision=excluded.revision,
            project_json=excluded.project_json
        """), {"id": project_id, "owner": user_id, "status": project["status"],
               "revision": (value.revision or 0) + 1, "project": dump(project)})
        return {"entry": entries(db, [project_row(db, project_id)])[0]}


@app.post("/projects/{project_id}/review")
def review_project(project_id: Identifier, user_id: ActorId, value: Review):
    with engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        user = actor(db, user_id, "admin")
        row = project_row(db, project_id)
        if not row or row["deleted_at"] or row["status"] != "review" or row["revision"] != value.revision:
            raise HTTPException(409, "conflict")
        reason = value.comment.strip()
        if value.decision != "approved" and not reason:
            raise HTTPException(409, "reasonRequired")
        project = json.loads(row["project_json"])
        project.update(status=STATUSES[value.decision], moderationComment=reason)
        db.execute(text("UPDATE demo_projects SET status=:status, project_json=:project WHERE id=:id"), {
            "id": project_id, "status": project["status"], "project": dump(project),
        })
        db.execute(text("""
            INSERT INTO demo_project_reviews
            (id,project_id,revision,decision,reason,actor_id,actor_name,at,project_name)
            VALUES (:id,:project,:revision,:decision,:reason,:actor,:name,:at,:project_name)
        """), {"id": str(uuid4()), "project": project_id, "revision": value.revision, "decision": value.decision,
               "reason": reason, "actor": user_id, "name": user["name"], "at": now(), "project_name": project["name"]})
        return {"entry": entries(db, [project_row(db, project_id)])[0]}


@app.patch("/projects/{project_id}/delete")
def delete_project(project_id: Identifier, user_id: ActorId, value: ChangeRevision):
    with engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        actor(db, user_id, "founder")
        result = db.execute(text("""
            UPDATE demo_projects SET deleted_at=:at,deleted_by=:owner
            WHERE id=:id AND deleted_at IS NULL AND founder_id=:owner AND revision=:revision
        """), {"id": project_id, "owner": user_id, "at": now(), "revision": value.revision})
        if result.rowcount != 1:
            raise HTTPException(409, "conflict")
    return {"ok": True}
