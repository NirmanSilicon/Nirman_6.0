"""Ask ClearView chat (streaming) and targeted-search approval."""
from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import auth, models as m
from ..db import SessionLocal, get_db
from ..services import ask
from ..services.outbound import OutboundBlocked, decide_targeted_search

router = APIRouter(prefix="/api")


class AskIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


@router.get("/ask/history")
def history(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(m.ChatMessage).where(m.ChatMessage.channel == "ask").order_by(m.ChatMessage.id))
    out = []
    for r in rows:
        meta = dict(r.meta or {})
        prop = meta.get("proposal")
        if prop:
            log = db.get(m.OutboundLog, prop["id"])
            if log and log.status != "proposed":
                meta["proposalDone"] = log.status
        out.append({"id": r.id, "role": r.role, "content": r.content, "meta": meta, "at": r.created_at.isoformat()})
    return out


@router.post("/ask")
def ask_stream(body: AskIn, admin=Depends(auth.require_admin)):
    lang = admin.language

    def gen():
        # A dedicated session: the request-scoped one may close before streaming ends.
        db = SessionLocal()
        try:
            for event in ask.respond(db, body.text, lang):
                yield f"data: {json.dumps(event, ensure_ascii=False, default=str)}\n\n"
        except Exception as exc:  # noqa: BLE001 - show a plain error instead of a broken stream
            yield f"data: {json.dumps({'type': 'error', 'code': 'answer_failed', 'detail': str(exc)[:200]})}\n\n"
        finally:
            db.close()

    return StreamingResponse(gen(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


class SearchDecisionIn(BaseModel):
    approve: bool


@router.post("/ask/search/{log_id}")
def search_decision(log_id: int, body: SearchDecisionIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    try:
        row, results = decide_targeted_search(db, log_id, body.approve)
    except OutboundBlocked as exc:
        raise HTTPException(400, detail={"code": "outbound_blocked", "detail": str(exc)}) from exc
    msg = {"role": "assistant", "content": "", "meta": {"search": {"status": row.status, "results": results,
                                                                   "fields": row.fields}}}
    db.add(m.ChatMessage(channel="ask", role="assistant", content=f"search:{row.status}", meta=msg["meta"]))
    db.commit()
    return {"status": row.status, "fields": row.fields, "results": results}
