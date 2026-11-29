"""Download and store the shared feed snapshot (SIG-10, SIG-11)."""
from __future__ import annotations

from sqlalchemy.orm import Session

from .. import models as m
from . import engine, outbound


def refresh(db: Session) -> dict:
    """Pull the newest feed. Keeps the last good feed when offline."""
    current = engine.latest_feed(db)
    try:
        data = outbound.fetch_feed(current.version if current else None)
    except Exception as exc:  # noqa: BLE001 - network problems must not break the app (COM-5)
        return {"status": "offline", "error": str(exc)[:200],
                "version": current.version if current else None}
    if data.get("unchanged"):
        return {"status": "unchanged", "version": current.version}
    snap = m.FeedSnapshot(version=data["feed_version"], published_at=data["published_at"],
                          items=data["items"], coverage=data.get("coverage", {}))
    db.add(snap)
    db.commit()
    engine.recompute(db)
    return {"status": "updated", "version": snap.version}
