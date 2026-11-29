"""Real receivables intake and human review. Does not authorise finance or verify third parties."""

from datetime import date
import hashlib
import json
from pathlib import Path
import time
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from .personal_api import store, user

router = APIRouter(prefix="/v1/business", tags=["Receivables applications"])
CHECKS = (
    "business_identity",
    "invoice_authenticity",
    "debtor_acceptance",
    "duplicate_financing",
    "assignment_eligibility",
)


class ApplicationInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    business_name: str = Field(min_length=2, max_length=100)
    gstin: str = Field(
        default="", max_length=15, pattern=r"^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$"
    )
    reference: str = Field(min_length=1, max_length=80)
    buyer_name: str = Field(min_length=2, max_length=100)
    face_rupees: int = Field(ge=10000, le=100000000, strict=True)
    invoice_date: date
    due_date: date
    consent: bool

    @field_validator("business_name", "reference", "buyer_name", mode="before")
    @classmethod
    def trimmed(cls, value):
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def chronology(self):
        if (
            self.invoice_date > date.today()
            or self.due_date <= date.today()
            or self.due_date <= self.invoice_date
        ):
            raise ValueError("Use an issued invoice with a future due date after its invoice date")
        if (self.due_date - date.today()).days > 365:
            raise ValueError("Due date must be within 365 days")
        if not self.consent:
            raise ValueError("Consent is required to store and review your application and evidence")
        return self


class RevisionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1, strict=True)
    application: ApplicationInput


class ReviewInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1, strict=True)
    decision: Literal["request_information", "reject", "complete_review"]
    notes: str = Field(min_length=10, max_length=3000)
    evidence_references: str = Field(min_length=5, max_length=2000)
    checks: dict[str, Literal["not_checked", "reviewed", "concern"]]

    @model_validator(mode="after")
    def complete(self):
        if set(self.checks) != set(CHECKS):
            raise ValueError("Supply every required review check")
        if self.decision == "complete_review" and any(v != "reviewed" for v in self.checks.values()):
            raise ValueError("All checks need a documented review before completing review")
        if len(self.notes.strip()) < 10 or len(self.evidence_references.strip()) < 5:
            raise ValueError("Record substantive notes and evidence references")
        return self


class Applications:
    def __init__(self, accounts):
        self.accounts = accounts
        with accounts.db() as db:
            db.executescript("""
              CREATE TABLE IF NOT EXISTS finance_roles(owner TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                role TEXT NOT NULL CHECK(role='reviewer'));
              CREATE TABLE IF NOT EXISTS finance_applications(id TEXT PRIMARY KEY,
                owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, reference_digest TEXT NOT NULL,
                status TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL,
                updated INTEGER NOT NULL, payload BLOB NOT NULL, UNIQUE(owner,reference_digest));
              CREATE TABLE IF NOT EXISTS finance_documents(id TEXT PRIMARY KEY,
                application TEXT NOT NULL REFERENCES finance_applications(id) ON DELETE CASCADE,
                kind TEXT NOT NULL, size INTEGER NOT NULL, digest TEXT NOT NULL, metadata BLOB NOT NULL,
                content BLOB NOT NULL, UNIQUE(application,kind,digest));
              CREATE TABLE IF NOT EXISTS finance_events(id TEXT PRIMARY KEY,
                application TEXT NOT NULL REFERENCES finance_applications(id) ON DELETE CASCADE,
                created INTEGER NOT NULL, payload BLOB NOT NULL);
            """)

    def reviewer(self, db, actor):
        return (
            db.execute("SELECT 1 FROM finance_roles WHERE owner=? AND role='reviewer'", (actor,)).fetchone()
            is not None
        )

    def row(self, db, actor, identifier, review=False):
        row = db.execute("SELECT * FROM finance_applications WHERE id=?", (identifier,)).fetchone()
        if row is None or (row["owner"] != actor and not (review and self.reviewer(db, actor))):
            raise HTTPException(404, "Application not found")
        return row

    def event(self, db, identifier, actor, action, details):
        event_id = uuid.uuid4().hex
        data = json.dumps({"actor": actor, "action": action, "details": details}).encode()
        db.execute(
            "INSERT INTO finance_events VALUES(?,?,?,?)",
            (event_id, identifier, int(time.time()), self.accounts.seal(data, event_id + ":event")),
        )

    def view(self, db, row):
        metadata = json.loads(self.accounts.unseal(row["payload"], row["id"] + ":application"))
        documents = []
        for d in db.execute(
            "SELECT * FROM finance_documents WHERE application=? ORDER BY rowid", (row["id"],)
        ):
            documents.append(
                {
                    **json.loads(self.accounts.unseal(d["metadata"], d["id"] + ":metadata")),
                    "id": d["id"],
                    "kind": d["kind"],
                    "size": d["size"],
                    "scan_status": "not_scanned",
                }
            )
        events = []
        for e in db.execute("SELECT * FROM finance_events WHERE application=? ORDER BY rowid", (row["id"],)):
            item = json.loads(self.accounts.unseal(e["payload"], e["id"] + ":event"))
            # Owner sees decision history, never reviewer account identifiers.
            events.append({"action": item["action"], "created_at": e["created"], "details": item["details"]})
        return {
            **metadata,
            "id": row["id"],
            "status": row["status"],
            "version": row["version"],
            "created_at": row["created"],
            "updated_at": row["updated"],
            "documents": documents,
            "events": events,
            "funding_enabled": False,
            "third_party_verified": False,
        }

    def create(self, owner, body):
        identifier, now = uuid.uuid4().hex, int(time.time())
        # Seller-scoped duplicate check only; not a global duplicate-financing check.
        digest = self.accounts.email_digest(body.gstin + ":" + body.reference)
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            if (
                db.execute("SELECT count(*) FROM finance_applications WHERE owner=?", (owner,)).fetchone()[0]
                >= 100
            ):
                raise HTTPException(413, "Application limit reached")
            if db.execute(
                "SELECT 1 FROM finance_applications WHERE owner=? AND reference_digest=?", (owner, digest)
            ).fetchone():
                raise HTTPException(409, "An application for this invoice already exists")
            db.execute(
                "INSERT INTO finance_applications VALUES(?,?,?,?,1,?,?,?)",
                (
                    identifier,
                    owner,
                    digest,
                    "draft",
                    now,
                    now,
                    self.accounts.seal(
                        json.dumps(body.model_dump(mode="json")).encode(), identifier + ":application"
                    ),
                ),
            )
            self.event(db, identifier, owner, "created", {"consent_version": "receivables-intake-v1"})
            return self.view(db, self.row(db, owner, identifier))

    def revise(self, owner, identifier, body):
        values = body.application
        digest = self.accounts.email_digest(values.gstin + ":" + values.reference)
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            row = self.row(db, owner, identifier)
            if row["status"] not in ("draft", "needs_information") or row["version"] != body.expected_version:
                raise HTTPException(409, "Application changed or cannot be edited; reload first")
            if db.execute(
                "SELECT 1 FROM finance_applications WHERE owner=? AND reference_digest=? AND id<>?",
                (owner, digest, identifier),
            ).fetchone():
                raise HTTPException(409, "Another application already uses this invoice reference")
            db.execute(
                "UPDATE finance_applications SET reference_digest=?,payload=?,version=version+1,updated=? WHERE id=?",
                (
                    digest,
                    self.accounts.seal(
                        json.dumps(values.model_dump(mode="json")).encode(), identifier + ":application"
                    ),
                    int(time.time()),
                    identifier,
                ),
            )
            self.event(db, identifier, owner, "details_revised", {"consent_version": "receivables-intake-v1"})
            return self.view(db, self.row(db, owner, identifier))

    def list(self, actor, review=False):
        with self.accounts.db() as db:
            if review:
                if not self.reviewer(db, actor):
                    raise HTTPException(403, "Reviewer access required")
                rows = db.execute(
                    "SELECT * FROM finance_applications WHERE status IN ('submitted','needs_information','partner_required') ORDER BY updated LIMIT 100"
                ).fetchall()
            else:
                rows = db.execute(
                    "SELECT * FROM finance_applications WHERE owner=? ORDER BY updated DESC", (actor,)
                ).fetchall()
            return [self.view(db, r) for r in rows]

    def add_document(self, actor, identifier, kind, filename, source):
        if kind not in ("invoice", "delivery", "business_identity", "other"):
            raise HTTPException(422, "Choose invoice, delivery, business_identity or other")
        if not source.startswith(b"%PDF-") or not filename.lower().endswith(".pdf"):
            raise HTTPException(422, "Only PDF evidence is accepted; this is not malware verification")
        if len(source) > 10 * 1024 * 1024:
            raise HTTPException(413, "Evidence exceeds 10 MB")
        digest = hashlib.sha256(source).hexdigest()
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            row = self.row(db, actor, identifier)
            if row["status"] not in ("draft", "needs_information"):
                raise HTTPException(409, "Documents can be added only to drafts or information requests")
            if db.execute(
                "SELECT 1 FROM finance_documents WHERE application=? AND kind=? AND digest=?",
                (identifier, kind, digest),
            ).fetchone():
                raise HTTPException(409, "This evidence is already attached")
            count = db.execute(
                "SELECT count(*) FROM finance_documents WHERE application=?", (identifier,)
            ).fetchone()[0]
            if count >= 5 or len(source) + self.accounts.storage_used(db, actor) > 100 * 1024 * 1024:
                raise HTTPException(413, "Evidence storage limit reached")
            document = uuid.uuid4().hex
            db.execute(
                "INSERT INTO finance_documents VALUES(?,?,?,?,?,?,?)",
                (
                    document,
                    identifier,
                    kind,
                    len(source),
                    digest,
                    self.accounts.seal(
                        json.dumps({"filename": Path(filename).name[:180]}).encode(), document + ":metadata"
                    ),
                    self.accounts.seal(source, document + ":content"),
                ),
            )
            db.execute(
                "UPDATE finance_applications SET version=version+1,updated=? WHERE id=?",
                (int(time.time()), identifier),
            )
            self.event(
                db,
                identifier,
                actor,
                "evidence_added",
                {"kind": kind, "document_id": document, "scan_status": "not_scanned"},
            )
        return {"id": document, "scan_status": "not_scanned"}

    def submit(self, actor, identifier):
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            row = self.row(db, actor, identifier)
            details = json.loads(self.accounts.unseal(row["payload"], identifier + ":application"))
            if date.fromisoformat(details["due_date"]) <= date.today():
                raise HTTPException(409, "Invoice due date has passed; revise the application first")
            if row["status"] == "submitted":
                return self.view(db, row)
            if row["status"] not in ("draft", "needs_information"):
                raise HTTPException(409, "This application cannot be submitted in its current state")
            kinds = {
                r[0]
                for r in db.execute("SELECT kind FROM finance_documents WHERE application=?", (identifier,))
            }
            if not {"invoice", "delivery"}.issubset(kinds):
                raise HTTPException(
                    422, "Attach the invoice and delivery/performance evidence before submitting"
                )
            db.execute(
                "UPDATE finance_applications SET status='submitted',version=version+1,updated=? WHERE id=?",
                (int(time.time()), identifier),
            )
            self.event(db, identifier, actor, "submitted", {"third_party_verified": False})
            return self.view(db, self.row(db, actor, identifier))

    def review(self, actor, identifier, body):
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            if not self.reviewer(db, actor):
                raise HTTPException(403, "Reviewer access required")
            row = self.row(db, actor, identifier, True)
            if row["owner"] == actor:
                raise HTTPException(403, "You cannot review your own application")
            if row["status"] != "submitted" or row["version"] != body.expected_version:
                raise HTTPException(409, "Application state changed; reload before reviewing")
            status = {
                "request_information": "needs_information",
                "reject": "rejected",
                "complete_review": "partner_required",
            }[body.decision]
            db.execute(
                "UPDATE finance_applications SET status=?,version=version+1,updated=? WHERE id=?",
                (status, int(time.time()), identifier),
            )
            self.event(
                db,
                identifier,
                actor,
                body.decision,
                {
                    "notes": body.notes,
                    "evidence_references": body.evidence_references,
                    "checks": body.checks,
                    "funding_enabled": False,
                    "third_party_verified": False,
                },
            )
            return self.view(db, self.row(db, actor, identifier, True))

    def document(self, actor, identifier, document):
        with self.accounts.db() as db:
            self.row(db, actor, identifier, True)
            row = db.execute(
                "SELECT * FROM finance_documents WHERE id=? AND application=?", (document, identifier)
            ).fetchone()
            if row is None:
                raise HTTPException(404, "Evidence not found")
            self.event(db, identifier, actor, "evidence_downloaded", {"document_id": document})
            return self.accounts.unseal(row["content"], document + ":content")


def applications(request):
    return Applications(store(request))


@router.get("/capabilities")
def capabilities():
    return {
        "receivables_intake": True,
        "human_review": True,
        "sandbox": True,
        "real_money": False,
        "third_party_verification": False,
        "document_malware_scanning": False,
        "live_blockers": [
            "No regulated financing/settlement partner connected",
            "No KYB/GST/registry verification connected",
            "No escrow, legal assignment or investor eligibility infrastructure",
            "No malware scanner connected",
        ],
    }


@router.get("/applications")
def list_applications(request: Request, current=Depends(user)):
    return {"applications": applications(request).list(current["id"])}


@router.post("/applications", status_code=201)
def create_application(body: ApplicationInput, request: Request, current=Depends(user)):
    return applications(request).create(current["id"], body)


@router.post("/applications/{identifier}/documents", status_code=201)
async def evidence(
    identifier: str,
    request: Request,
    current=Depends(user),
    file: UploadFile = File(...),
    kind: str = Form(...),
):
    from starlette.concurrency import run_in_threadpool

    try:
        source = await file.read(10 * 1024 * 1024 + 1)
        return await run_in_threadpool(
            applications(request).add_document, current["id"], identifier, kind, file.filename or "", source
        )
    finally:
        await file.close()


@router.post("/applications/{identifier}/submit")
def submit_application(identifier: str, request: Request, current=Depends(user)):
    return applications(request).submit(current["id"], identifier)


@router.get("/applications/{identifier}/documents/{document}")
def download(identifier: str, document: str, request: Request, current=Depends(user)):
    return Response(
        applications(request).document(current["id"], identifier, document),
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": 'attachment; filename="invoice-evidence.pdf"',
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
        },
    )


@router.get("/review-queue")
def review_queue(request: Request, current=Depends(user)):
    return {"applications": applications(request).list(current["id"], True)}


@router.post("/applications/{identifier}/review")
def review(identifier: str, body: ReviewInput, request: Request, current=Depends(user)):
    return applications(request).review(current["id"], identifier, body)


@router.post("/applications/{identifier}/revise")
def revise_application(identifier: str, body: RevisionInput, request: Request, current=Depends(user)):
    return applications(request).revise(current["id"], identifier, body)
