"""ClearView Orchestrator: publishes one shared, non-personalised feed (SIG-9).

For the hackathon the Scout runs are cached (SIG-12): this server reads the
stored Scout output, applies the verification rules (SIG-5, SRS Appendix B.4),
groups duplicate reports (SIG-7) and serves a versioned snapshot. It never
receives business data; the local app only pulls (COM-2).
"""
from __future__ import annotations

import json
import os
from datetime import date, datetime, time, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import hashlib

from fastapi import FastAPI

import live
from pydantic import BaseModel, Field

DATA = Path(os.environ.get("SCOUT_DATA", Path(__file__).parent / "data" / "scout_output.json"))
FRESHNESS_DAYS = int(os.environ.get("FRESHNESS_DAYS", "30"))
TZ = ZoneInfo(os.environ.get("APP_TIMEZONE", "Asia/Kolkata"))
SLOTS = [("morning", time(6)), ("afternoon", time(12)), ("evening", time(18)), ("night", time(23))]

app = FastAPI(title="ClearView Orchestrator", version="1.0.0")


def base_today() -> date:
    pinned = os.environ.get("DEMO_TODAY")
    return date.fromisoformat(pinned) if pinned else datetime.now(TZ).date()


def current_slot(now: datetime) -> tuple[str, datetime]:
    """The most recent of the four daily Scout runs (SIG-1)."""
    d = base_today()
    candidates = [(name, datetime.combine(d, t)) for name, t in SLOTS]
    past = [c for c in candidates if c[1] <= now.replace(year=d.year, month=d.month, day=d.day)]
    if past:
        return past[-1]
    return "night", datetime.combine(d - timedelta(days=1), SLOTS[-1][1])


def label(ev: dict, age_days: int) -> str:
    """Verification label from evidence (deterministic rules, not model judgement)."""
    e = ev["evidence"]
    if e.get("withdrawn"):
        return "withdrawn"
    if (e.get("primary_fetched") and e.get("primary_consistent") is False) or e.get("independent_conflict", 0) > e.get("independent_agree", 0):
        return "contradicted"
    if e.get("primary_fetched") and e.get("primary_consistent") and e.get("independent_agree", 0) >= 2:
        status = "confirmed"
    elif e.get("independent_agree", 0) >= 2:
        status = "corroborated"
    else:
        return "unverified"
    if age_days > FRESHNESS_DAYS:
        return "stale"
    return status


def build_snapshot() -> dict:
    raw = json.loads(DATA.read_text(encoding="utf-8"))
    today = base_today()
    slot, published = current_slot(datetime.now(TZ).replace(tzinfo=None))

    # Group duplicate reports of the same event, keeping every source (SIG-7).
    groups: dict[str, list[dict]] = {}
    for c in raw["candidates"]:
        groups.setdefault(c["dedupe_key"], []).append(c)

    items, held_back = [], {"unverified": 0, "contradicted": 0, "withdrawn": 0}
    for key, reports in groups.items():
        main = max(reports, key=lambda r: (bool(r.get("title_hi")), len(r.get("sources", []))))
        merged = {**main["evidence"]}
        for r in reports:
            if r is not main:
                merged["independent_agree"] = merged.get("independent_agree", 0) + r["evidence"].get("independent_agree", 0)
                merged["independent_conflict"] = merged.get("independent_conflict", 0) + r["evidence"].get("independent_conflict", 0)
        event_date = today + timedelta(days=main["event_offset"])
        effective = today + timedelta(days=main["effective_offset"])
        status = label({"evidence": merged}, (today - event_date).days)
        if status in held_back:
            held_back[status] += 1
            continue  # unverified, contradicted and withdrawn items are not routed (SIG-6)
        effect = dict(main.get("expected_effect") or {})
        if "effective_offset" in effect:
            effect["effective_date"] = (today + timedelta(days=effect.pop("effective_offset"))).isoformat()
        retrieved = published.isoformat(timespec="minutes")
        sources = [{**s, "retrieved_at": retrieved} for r in reports for s in r.get("sources", [])]
        items.append({
            "event_id": main["event_id"],
            "event_type": main["event_type"],
            "title": main["title"], "title_hi": main.get("title_hi"),
            "summary": main.get("summary"), "summary_hi": main.get("summary_hi"),
            "affected_materials": main.get("affected_materials", []),
            "sectors": main.get("sectors", []),
            "geography": main.get("geography", []),
            "event_date": event_date.isoformat(),
            "effective_date": effective.isoformat(),
            "sources": sources,
            "duplicates_merged": len(reports) - 1,
            "verification_status": status,
            "confidence": {"verification": "high" if status == "confirmed" else "medium",
                           "effect": "medium"},
            "retrieval_hints": main.get("retrieval_hints", []),
            "expected_effect": effect,
            "routable": status in ("confirmed", "corroborated"),
            "history_only": status == "stale",
            "synthetic": True,
        })

    # Live signals (Open-Meteo + RSS): real, unscripted, the same for everyone.
    live_items = live.feed_items()
    items += live_items
    digest = hashlib.sha1(",".join(sorted(i["event_id"] for i in items)).encode()).hexdigest()[:6]
    version = f"{today:%Y%m%d}-{slot}-{digest}"
    types = sorted({i["event_type"] for i in items})
    return {
        "feed_version": version,
        "published_at": published.isoformat(timespec="minutes"),
        "items": items,
        "coverage": {
            "event_types": types,
            "region": "India",
            "sources": ["IMD", "PIB", "RBI", "data.gov.in", "eSankhyiki", "FCAInfoweb", "trade press"],
            "items_published": len(items),
            "held_back": held_back,
            "freshness_window_days": FRESHNESS_DAYS,
            "mode": "cached demo feed + live signals" if live.ENABLED else "cached demo feed",
            "synthetic": not live_items,           # True only when every item is from the scripted demo feed
            "demo_items_synthetic": True,
            "live_items": len(live_items),
            "live_sources": live.STATE.sources,
        },
    }


@app.get("/signals")
def signals():
    """Live weather for the fixed hub list and corroborated headlines. No business data in or out."""
    return live.snapshot()


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/feed/latest")
def feed_latest(since_version: str | None = None):
    snap = build_snapshot()
    if since_version and since_version == snap["feed_version"]:
        return {"unchanged": True, "feed_version": snap["feed_version"]}
    return snap


class SearchIn(BaseModel):
    """Only these minimised fields are accepted; anything else is rejected (PRV-4)."""
    model_config = {"extra": "forbid"}
    material_category: str | None = Field(default=None, max_length=20)
    region_state: str | None = Field(default=None, max_length=40)


@app.post("/search")
def search(body: SearchIn):
    raw = json.loads(DATA.read_text(encoding="utf-8"))
    results = [d for d in raw.get("public_directory", [])
               if (not body.material_category or d["material_category"] == body.material_category)]
    results.sort(key=lambda d: d["state"] != body.region_state)
    feed = [i for i in build_snapshot()["items"]
            if body.material_category and (body.material_category in i["affected_materials"]
                                           or (body.material_category in ("HDPE", "LDPE") and "POLYETHYLENE" in i["affected_materials"]))]
    return {"results": [{"kind": "directory", **r} for r in results] +
                       [{"kind": "news", "title": i["title"], "verification_status": i["verification_status"]} for i in feed],
            "synthetic": True}
