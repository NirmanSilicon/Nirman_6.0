"""The only module allowed to talk to anything outside this computer
(apart from the local LLM on localhost / the Docker network).

Privacy is enforced in code (PRV-1 to PRV-4):
* feed downloads send nothing except the last feed version we hold;
* targeted searches send only whitelisted, minimised fields, and only after
  the owner approves the exact payload shown to them.
"""
from __future__ import annotations

from datetime import datetime, timezone

import httpx
from sqlalchemy.orm import Session

from .. import models as m
from ..config import settings

# Fields that may ever leave in a targeted search, with the values allowed.
TARGETED_WHITELIST = {
    "material_category": {"HDPE", "LDPE", "PP", "PET", "MASTERBATCH", "INK", "ADHESIVE"},
    "region_state": None,  # any Indian state name, validated as plain words below
}


class OutboundBlocked(Exception):
    pass


def _check_payload(fields: dict) -> dict:
    clean = {}
    for k, v in fields.items():
        if k not in TARGETED_WHITELIST:
            raise OutboundBlocked(f"field '{k}' is not allowed to leave this computer")
        allowed = TARGETED_WHITELIST[k]
        if allowed is not None and v not in allowed:
            raise OutboundBlocked(f"value for '{k}' is not allowed")
        if allowed is None and (not isinstance(v, str) or not v.replace(" ", "").isalpha() or len(v) > 40):
            raise OutboundBlocked(f"value for '{k}' is not a plain region name")
        clean[k] = v
    return clean


def fetch_feed(since_version: str | None) -> dict:
    """Pull the shared feed (COM-2, COM-4). The request carries no business data."""
    params = {"since_version": since_version} if since_version else {}
    with httpx.Client(timeout=10.0) as client:
        r = client.get(f"{settings.orchestrator_url}/feed/latest", params=params)
        r.raise_for_status()
        return r.json()


def fetch_signals() -> dict:
    """Live weather and headlines from the Orchestrator. Same request for every business: no parameters."""
    with httpx.Client(timeout=20.0) as client:
        r = client.get(f"{settings.orchestrator_url}/signals")
        r.raise_for_status()
        return r.json()


def propose_targeted_search(db: Session, purpose: str, fields: dict) -> m.OutboundLog:
    clean = _check_payload(fields)
    row = m.OutboundLog(purpose=purpose, fields=clean, status="proposed")
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def decide_targeted_search(db: Session, log_id: int, approve: bool) -> tuple[m.OutboundLog, list]:
    row = db.get(m.OutboundLog, log_id)
    if row is None or row.status != "proposed":
        raise OutboundBlocked("no pending request with that id")
    row.decided_at = datetime.now(timezone.utc)
    if not approve:
        row.status = "declined"
        db.add(m.SecurityEvent(kind="outbound_targeted_query", detail=f"id={row.id} declined"))
        db.commit()
        return row, []
    payload = _check_payload(row.fields)  # re-check exactly what is sent
    results: list = []
    try:
        with httpx.Client(timeout=10.0) as client:
            r = client.post(f"{settings.orchestrator_url}/search", json=payload)
            r.raise_for_status()
            results = r.json().get("results", [])
        row.status = "approved"
        row.response_summary = f"{len(results)} public results"
    except httpx.HTTPError as exc:
        row.status = "failed"
        row.response_summary = str(exc)[:300]
    db.add(m.SecurityEvent(kind="outbound_targeted_query", detail=f"id={row.id} status={row.status} fields={payload}"))
    db.commit()
    return row, results
