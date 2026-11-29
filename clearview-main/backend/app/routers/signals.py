"""News & weather page: live signals from the shared feed, matched to this business here."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import auth
from ..db import get_db
from ..services import engine, outbound
from ..services import twin as tw
from ..services.vocab import expand_materials, norm_place

router = APIRouter(prefix="/api", dependencies=[Depends(auth.require_admin)])


def _my_places(db: Session, t: tw.Twin) -> dict[str, list[str]]:
    """place word -> who is there ('your factory', supplier names). Built locally, never sent."""
    places: dict[str, list[str]] = {}
    loc = engine.facts(db).get("location") or {}
    for p in norm_place(loc.get("city")) | norm_place(loc.get("state")):
        places.setdefault(p, []).append("your factory")
    for s in t.suppliers.values():
        for p in norm_place(s.city) | norm_place(s.state):
            places.setdefault(p, []).append(s.name)
    return places


@router.get("/signals")
def signals(db: Session = Depends(get_db)):
    try:
        live = outbound.fetch_signals()
    except Exception as exc:  # noqa: BLE001 - offline keeps the page usable
        return {"ok": False, "error": str(exc)[:200], "weather": {"hubs": []}, "news": [], "sources": []}
    t = tw.load(db)
    mine = _my_places(db, t)
    my_mats = {mat.canonical for mat in t.materials.values() if mat.canonical}

    hubs = []
    for h in live["weather"].get("hubs", []):
        words = {a.lower() for a in h["aliases"]}
        who = sorted({w for a in words for w in mine.get(a, [])})
        hubs.append({**h, "relevant": bool(who), "who": who})
    hubs.sort(key=lambda h: (not h["relevant"], h["city"]))

    news = []
    for n in live.get("news", []):
        reasons = []
        mats = expand_materials([x for x in n["materials"] if x not in ("PLASTICS", "CRUDE")]) & my_mats
        if mats:
            reasons.append({"code": "uses_material", "value": ", ".join(sorted(mats))})
        if "PLASTICS" in n["materials"] and any(c in my_mats for c in ("HDPE", "LDPE", "PP", "PET")):
            reasons.append({"code": "your_sector", "value": "plastics"})
        if "CRUDE" in n["materials"] and my_mats:
            reasons.append({"code": "feedstock", "value": "crude oil"})
        who = sorted({w for p in n["places"] for w in mine.get(p.lower(), [])})
        if who:
            reasons.append({"code": "your_places", "value": ", ".join(who)})
        news.append({**n, "reasons": reasons, "relevant": bool(reasons)})
    order = {"confirmed": 0, "corroborated": 1, "unverified": 2}
    news.sort(key=lambda n: (not n["relevant"], order.get(n["status"], 3)))
    return {"ok": True, "enabled": live.get("enabled", True), "weather": {**live["weather"], "hubs": hubs},
            "news": news, "sources": live.get("sources", [])}
