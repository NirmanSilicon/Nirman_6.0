"""Workspace, sign-in, settings, privacy, export/delete and demo loading."""
from __future__ import annotations

import json
import os
import shutil
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .. import auth, models as m
from ..config import settings, today
from ..db import Base, get_db

from ..services import demo_data, engine, feed, ingestion, llm, onboarding

router = APIRouter(prefix="/api")


class SetupIn(BaseModel):
    passcode: str = Field(min_length=8, max_length=128)
    language: str = Field(default="en", pattern="^(en|hi)$")


class LoginIn(BaseModel):
    passcode: str = Field(max_length=128)


class PasscodeIn(BaseModel):
    current: str
    new: str = Field(min_length=8, max_length=128)


class SettingsIn(BaseModel):
    language: str | None = Field(default=None, pattern="^(en|hi)$")
    thresholds: dict | None = None


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/auth/state")
def auth_state(db: Session = Depends(get_db)):
    admin = auth.get_admin(db)
    return {"initialized": admin is not None, "language": admin.language if admin else "en"}


@router.post("/auth/setup")
def setup(body: SetupIn, db: Session = Depends(get_db)):
    if auth.get_admin(db):
        raise HTTPException(409, detail={"code": "already_initialized"})
    salt = auth.new_salt()
    db.add(m.Admin(passcode_hash=auth.hash_passcode(body.passcode, salt), salt=salt, language=body.language))
    db.add(m.SecurityEvent(kind="workspace_created"))
    db.commit()
    return {"token": auth.create_session(db), "language": body.language}


@router.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    admin = auth.get_admin(db)
    if not admin:
        raise HTTPException(409, detail={"code": "not_initialized"})
    if not auth.verify(admin, body.passcode):
        db.add(m.SecurityEvent(kind="signin_failed"))
        db.commit()
        raise HTTPException(401, detail={"code": "wrong_passcode"})
    db.add(m.SecurityEvent(kind="signin"))
    db.commit()
    return {"token": auth.create_session(db), "language": admin.language}


@router.post("/auth/logout")
def logout(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    db.execute(delete(m.SessionToken))
    db.commit()
    return {"ok": True}


@router.post("/auth/passcode")
def change_passcode(body: PasscodeIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    if not auth.verify(admin, body.current):
        raise HTTPException(400, detail={"code": "wrong_passcode"})
    admin.salt = auth.new_salt()
    admin.passcode_hash = auth.hash_passcode(body.new, admin.salt)
    db.add(m.SecurityEvent(kind="passcode_changed"))
    db.commit()
    return {"ok": True}


@router.get("/settings")
def get_settings(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    return {"language": admin.language, "thresholds": engine.thresholds(db),
            "session_minutes": settings.session_minutes}


@router.put("/settings")
def put_settings(body: SettingsIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    if body.language:
        admin.language = body.language
        db.commit()
    if body.thresholds:
        clean = {k: float(v) for k, v in body.thresholds.items() if k in engine.DEFAULT_THRESHOLDS and float(v) >= 0}
        engine.set_setting(db, "thresholds", clean)
        engine.recompute(db)
    return get_settings(admin, db)


@router.get("/ai/status")
def ai_status(admin=Depends(auth.require_admin)):
    s = llm.status(force=True)
    return {**s, "endpoint": "local"}


@router.get("/privacy")
def privacy(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    snap = engine.latest_feed(db)
    logs = db.scalars(select(m.OutboundLog).order_by(m.OutboundLog.id.desc()))
    return {
        "mode": "broadcast",
        "feed": None if not snap else {"version": snap.version, "published_at": snap.published_at,
                                       "fetched_at": snap.fetched_at.isoformat(), "coverage": snap.coverage},
        "ai": llm.status(),
        "outbound_log": [{"id": r.id, "purpose": r.purpose, "fields": r.fields, "status": r.status,
                          "response_summary": r.response_summary, "created_at": r.created_at.isoformat()} for r in logs],
    }


@router.get("/security-log")
def security_log(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(m.SecurityEvent).order_by(m.SecurityEvent.id.desc()).limit(100))
    return [{"kind": r.kind, "detail": r.detail, "at": r.created_at.isoformat()} for r in rows]


def _row(obj) -> dict:
    out = {}
    for c in obj.__table__.columns:
        v = getattr(obj, c.name)
        out[c.name] = v.isoformat() if isinstance(v, (date, datetime)) else v
    return out


@router.get("/export")
def export(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    skip = {"admin", "session_token"}
    data = {}
    for table in Base.metadata.sorted_tables:
        if table.name in skip:
            continue
        model = next(mp.class_ for mp in Base.registry.mappers if mp.local_table is table)
        rows = list(db.scalars(select(model)))
        if table.name == "import_record":
            data[table.name] = [{k: v for k, v in _row(r).items() if k != "staged"} for r in rows]
        else:
            data[table.name] = [_row(r) for r in rows]
    db.add(m.SecurityEvent(kind="workspace_exported"))
    db.commit()
    body = json.dumps({"exported_at": datetime.now().isoformat(), "tables": data}, ensure_ascii=False, indent=1, default=str)
    return Response(body, media_type="application/json",
                    headers={"Content-Disposition": "attachment; filename=clearview-export.json"})


class DeleteIn(BaseModel):
    confirm: str


def wipe(db: Session) -> None:
    for table in reversed(Base.metadata.sorted_tables):
        db.execute(table.delete())
    db.commit()
    if os.path.isdir(settings.quarantine_dir):
        shutil.rmtree(settings.quarantine_dir, ignore_errors=True)


@router.post("/workspace/delete")
def delete_workspace(body: DeleteIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    if body.confirm != "DELETE":
        raise HTTPException(400, detail={"code": "confirm_text_mismatch"})
    wipe(db)
    return {"ok": True}


# --- Demo --------------------------------------------------------------------------

@router.get("/demo/sample-workbook")
def sample_workbook(admin=Depends(auth.require_admin)):
    data = demo_data.workbook_bytes(today())
    return Response(data, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": "attachment; filename=Shakti_Polypack_records_DEMO.xlsx"})


def load_demo(db: Session) -> dict:
    """Feed the synthetic business through the normal onboarding and import steps (OTH-9)."""
    for key, value in demo_data.DEMO_FACTS.items():
        onboarding.save_fact(db, key, value, "confirmed", source="demo",
                             unit="INR" if key == "cash_for_purchases" else None)
    rec = ingestion.stage(db, "Shakti_Polypack_records_DEMO.xlsx",
                          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                          demo_data.workbook_bytes(today()))
    mapping = rec.mapping
    for s in mapping["sheets"]:
        s["options"].update(demo_data.DEMO_SHEET_OPTIONS.get(s["name"], {}))
    rec.mapping = json.loads(json.dumps(mapping))
    rec.mapping_version += 1
    db.commit()
    ingestion.validate(db, rec)
    result = ingestion.commit(db, rec)

    p = demo_data.PAST_DECISION
    if not db.scalar(select(m.Decision).where(m.Decision.synthetic.is_(True))):
        d = m.Decision(title=p["title"], option_type=p["option_type"], option_key="buy_now_SUP-05",
                       recommended_key="buy_now_SUP-05", choice=p["choice"], reason=p["reason"],
                       expected_outcome=p["expected_outcome"], actual_outcome=p["actual_outcome"],
                       outcome_recorded_at=datetime.now() - timedelta(days=p["days_ago"] - 20),
                       synthetic=True)
        d.created_at = datetime.now() - timedelta(days=p["days_ago"])
        db.add(d)
        db.commit()
    f = feed.refresh(db)
    engine.recompute(db)
    return {"import": result, "feed": f}


@router.post("/demo/load")
def demo_load(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    if db.scalar(select(m.Material.id).limit(1)) is not None:
        return JSONResponse({"status": "already_loaded"})
    return load_demo(db)
