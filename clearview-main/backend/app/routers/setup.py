"""Onboarding conversation and file imports."""
from __future__ import annotations

import copy

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import auth, models as m
from ..db import get_db
from ..services import engine, ingestion, onboarding

router = APIRouter(prefix="/api")


class AnswerIn(BaseModel):
    key: str
    text: str | None = None
    values: list[str] | None = None


class KeyIn(BaseModel):
    key: str
    accept: bool | None = None


def _history(db: Session) -> list[dict]:
    rows = db.scalars(select(m.ChatMessage).where(m.ChatMessage.channel == "onboarding").order_by(m.ChatMessage.id))
    return [{"role": r.role, "content": r.content, "meta": r.meta} for r in rows]


def _with_history(db: Session, st: dict) -> dict:
    """Store the assistant's next question in the conversation once."""
    q = st.get("question")
    text = q["text"] if q else (st.get("done_text") if st.get("complete") else None)
    pending = st.get("pending_confirmation")
    if pending:
        text = None
    if text:
        last = db.scalar(select(m.ChatMessage).where(m.ChatMessage.channel == "onboarding")
                         .order_by(m.ChatMessage.id.desc()))
        if last is None or last.role == "user" or last.content != text:
            db.add(m.ChatMessage(channel="onboarding", role="assistant", content=text,
                                 meta={"key": q["key"] if q else "done"}))
            db.commit()
    return {**st, "messages": _history(db)}


@router.get("/onboarding")
def get_state(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    return _with_history(db, onboarding.state(db, admin.language))


@router.post("/onboarding/answer")
def post_answer(body: AnswerIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    try:
        st = onboarding.answer(db, body.key, body.text, body.values, admin.language)
    except ValueError as exc:
        raise HTTPException(400, detail={"code": "bad_answer", "detail": str(exc)}) from exc
    return _with_history(db, st)


@router.post("/onboarding/confirm")
def post_confirm(body: KeyIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    st = onboarding.confirm(db, body.key, bool(body.accept), admin.language)
    if body.accept:
        engine.recompute(db)
    return _with_history(db, st)


@router.post("/onboarding/skip")
def post_skip(body: KeyIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    db.add(m.ChatMessage(channel="onboarding", role="user", content="—", meta={"key": body.key, "skipped": True}))
    db.commit()
    return _with_history(db, onboarding.skip(db, body.key, admin.language))


@router.post("/onboarding/reopen")
def post_reopen(body: KeyIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    onboarding.reopen(db, body.key)
    return _with_history(db, onboarding.state(db, admin.language))


# --- Imports -----------------------------------------------------------------------

def _public(rec: m.ImportRecord) -> dict:
    sheets = []
    for s in rec.staged.get("sheets", []):
        sheets.append({"name": s["name"], "headers": s["headers"], "row_count": s["row_count"],
                       "column_types": s["column_types"], "sample": s["rows"][:5]})
    report = copy.deepcopy(rec.report or {})
    for s in report.get("sheets", []):
        s.pop("rows", None)
    return {"id": rec.id, "filename": rec.filename, "status": rec.status, "mapping": rec.mapping,
            "mapping_version": rec.mapping_version, "sheets": sheets, "report": report,
            "fields": {k: [{"name": f["name"], "required": f["required"]} for f in v["fields"]]
                       for k, v in ingestion.CATEGORIES.items()},
            "created_at": rec.created_at.isoformat(),
            "committed_at": rec.committed_at.isoformat() if rec.committed_at else None}


@router.post("/imports")
async def upload(file: UploadFile = File(...), admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    data = await file.read()
    try:
        rec = ingestion.stage(db, file.filename or "upload", file.content_type, data)
    except ingestion.IngestionError as exc:
        ingestion.log_security(db, "import_rejected", f"{file.filename}: {exc.code}")
        raise HTTPException(400, detail={"code": exc.code, "detail": exc.detail}) from exc
    return _public(rec)


@router.get("/imports")
def list_imports(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(m.ImportRecord).order_by(m.ImportRecord.id.desc()))
    return [{"id": r.id, "filename": r.filename, "status": r.status, "created_at": r.created_at.isoformat(),
             "committed_at": r.committed_at.isoformat() if r.committed_at else None,
             "sheets": [{"name": s["name"], "category": s["category"], "accepted": s.get("accepted"),
                         "rejected": len(s.get("rejected", []))} for s in (r.report or {}).get("sheets", [])]}
            for r in rows]


def _get(db: Session, import_id: int) -> m.ImportRecord:
    rec = db.get(m.ImportRecord, import_id)
    if not rec:
        raise HTTPException(404, detail={"code": "not_found"})
    return rec


@router.get("/imports/{import_id}")
def get_import(import_id: int, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    return _public(_get(db, import_id))


class MappingIn(BaseModel):
    sheets: list[dict]


@router.put("/imports/{import_id}/mapping")
def put_mapping(import_id: int, body: MappingIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    """Owner confirms or corrects the mapping and units; returns the validation preview."""
    rec = _get(db, import_id)
    if rec.status in ("committed", "discarded"):
        raise HTTPException(409, detail={"code": "import_closed"})
    names = {s["name"] for s in rec.staged["sheets"]}
    clean = []
    for s in body.sheets:
        if s.get("name") not in names or s.get("category") not in ingestion.CATEGORIES:
            raise HTTPException(400, detail={"code": "bad_mapping"})
        valid_fields = {f["name"] for f in ingestion.CATEGORIES[s["category"]]["fields"]}
        cols = {}
        for col, v in (s.get("columns") or {}).items():
            fname = v.get("field") if isinstance(v, dict) else v
            cols[col] = {"field": fname if fname in valid_fields else None, "confidence": "owner"}
        opts = s.get("options") or {}
        if opts.get("currency", "INR") != "INR":
            raise HTTPException(400, detail={"code": "currency_not_supported"})
        clean.append({"name": s["name"], "include": bool(s.get("include", True)), "category": s["category"],
                      "columns": cols, "options": opts, "category_confidence": "owner"})
    rec.mapping = {"sheets": clean}
    rec.mapping_version += 1
    db.commit()
    ingestion.validate(db, rec)
    return _public(rec)


@router.post("/imports/{import_id}/commit")
def commit_import(import_id: int, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    rec = _get(db, import_id)
    if rec.status != "reviewed":
        raise HTTPException(409, detail={"code": "review_first"})
    try:
        result = ingestion.commit(db, rec)
    except ingestion.IngestionError as exc:
        raise HTTPException(400, detail={"code": exc.code}) from exc
    except Exception as exc:  # noqa: BLE001
        rec.status = "failed"
        db.commit()
        raise HTTPException(500, detail={"code": "commit_failed", "detail": str(exc)[:300]}) from exc
    engine.recompute(db)
    return {**result, "import": _public(rec)}


@router.post("/imports/{import_id}/discard")
def discard(import_id: int, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    rec = _get(db, import_id)
    if rec.status != "committed":
        rec.status = "discarded"
        rec.staged = {"sheets": []}
        db.commit()
    return {"ok": True}


@router.get("/imports/{import_id}/error-report")
def error_report(import_id: int, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    rec = _get(db, import_id)
    return Response(ingestion.error_report_csv(rec), media_type="text/csv",
                    headers={"Content-Disposition": f"attachment; filename=import-{rec.id}-problems.csv"})
