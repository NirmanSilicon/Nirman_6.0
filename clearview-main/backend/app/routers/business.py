"""Today, Operations, news feed, impacts, decisions and preferences."""
from __future__ import annotations

from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import auth, models as m
from ..config import today as today_fn
from ..db import get_db
from ..services import decisions as dec
from ..services import engine, feed, llm
from ..services import twin as tw
from ..services.fmt import day, inr, qty
from ..services.impact import analyse_material

router = APIRouter(prefix="/api")


def impact_summary(i: m.Impact) -> dict:
    d = i.data
    a = d["analysis"]
    rec = next((o for o in d.get("options", []) if o["key"] == d.get("recommended")), None)
    return {
        "id": i.id, "material_code": i.material_code, "material_name": a["material_name"], "unit": a["unit"],
        "alert": i.alert, "status": i.status, "scenario": i.scenario,
        "events": [{k: e.get(k) for k in ("event_id", "title", "title_hi", "event_type", "verification_status", "synthetic")}
                   for e in d.get("events", [])],
        "observation": d.get("observation"),
        "stock_cover_days": a["stock_cover_days"], "stockout_date": a["stockout_date"],
        "shortfall_days": a["shortfall_days"], "order_value_exposed": a["order_value_exposed"],
        "extra_cost_buying_later": a["extra_cost_buying_later"], "exposed_order_refs": a["exposed_order_refs"],
        "baseline_cover_days": d.get("baseline", {}).get("stock_cover_days"),
        "recommended": rec and {"key": rec["key"], "type": rec["type"], "total_cost": rec["total_cost"],
                                "arrival_date": rec["arrival_date"], "extra_cost_vs_usual": rec["extra_cost_vs_usual"],
                                "suppliers": [s["name"] for s in rec["suppliers"]]},
        "options_brief": [{"key": o["key"], "type": o["type"], "rank": o["rank"], "total_cost": o["total_cost"],
                           "extra_cost_vs_usual": o["extra_cost_vs_usual"], "avoids_stockout": o["avoids_stockout"],
                           "feasible": o["feasible"]} for o in d.get("options", [])],
        "provisional": d.get("provisional"), "thresholds_met": d.get("thresholds_met", []),
        "updated_at": i.updated_at.isoformat() if i.updated_at else None,
    }


def _severity(i: m.Impact) -> tuple:
    a = i.data["analysis"]
    return (i.alert, a["order_value_exposed"] or 0, a["shortfall_days"] or 0)


def _material_rows(db: Session, t: tw.Twin, today: date, impacts: list[m.Impact]) -> list[dict]:
    by_mat = {i.material_code: i for i in impacts if not i.scenario and i.status != "resolved"}
    rows = []
    for code, mat in t.materials.items():
        imp = by_mat.get(code)
        a = imp.data["analysis"] if imp else analyse_material(tw.situation(t, code, today), today)
        incoming = sum(d.quantity for d, _, mc in t.deliveries if mc == code and d.expected_date >= today)
        planned = a["avg_daily_use"] * a["days_until_needed"] if a["days_until_needed"] else 0
        if (a["shortfall_days"] or 0) > 0:
            status = "short"
        elif imp or (a["stock_cover_days"] is not None and a["days_until_needed"] and a["stock_cover_days"] < a["days_until_needed"] * 1.2):
            status = "watch"
        else:
            status = "ok"
        suppliers = sorted({t.suppliers[s].name for (_, s, mc) in t.quotes if mc == code})
        rows.append({
            "code": code, "name": mat.name, "unit": mat.unit, "category": mat.category, "on_hand": a["on_hand"],
            "reserved": round(planned, 2), "incoming": incoming, "avg_daily_use": a["avg_daily_use"],
            "stock_cover_days": a["stock_cover_days"], "stockout_date": a["stockout_date"],
            "shortfall_days": a["shortfall_days"], "status": status, "impact_id": imp.id if imp else None,
            "suppliers": suppliers, "steps": a["steps"], "deliveries_not_counted": a["deliveries_not_counted"],
            "deliveries_counted": a["deliveries_counted"], "provenance": [tw.provenance(t, s.import_id) for s in t.stock_rows if s.material_id == mat.id],
        })
    order = {"short": 0, "watch": 1, "ok": 2}
    rows.sort(key=lambda r: (order[r["status"]], r["stock_cover_days"] if r["stock_cover_days"] is not None else 1e9))
    return rows


def _supplier_rows(t: tw.Twin, today: date, feed_view: dict | None) -> list[dict]:
    affected: dict[str, list[dict]] = {}
    for item in (feed_view or {}).get("items", []):
        if not item.get("routable"):
            continue
        for s in item["match"].get("suppliers", []):
            affected.setdefault(s, []).append({"event_id": item["event_id"], "title": item["title"],
                                               "title_hi": item.get("title_hi"),
                                               "verification_status": item["verification_status"]})
    rows = []
    for code, s in t.suppliers.items():
        mats = sorted(t.supplier_materials(code))
        primary_for = [t.materials[mc].name for mc in mats if t.primary_supplier(mc) == code]
        incoming = [{"ref": d.ref, "material": t.materials[mc].name, "quantity": d.quantity, "unit": t.materials[mc].unit,
                     "expected_date": d.expected_date.isoformat()} for d, sc, mc in t.deliveries if sc == code and d.expected_date >= today]
        rows.append({"code": code, "name": s.name, "city": s.city, "state": s.state, "lead_time_days": s.lead_time_days,
                     "materials": [t.materials[mc].name for mc in mats], "primary_for": primary_for,
                     "incoming": incoming, "status": "affected" if code in affected else "ok",
                     "risks": affected.get(code, []), "provenance": tw.provenance(t, s.import_id)})
    rows.sort(key=lambda r: (r["status"] != "affected", r["name"]))
    return rows


def _order_rows(t: tw.Twin, today: date, impacts: list[m.Impact]) -> list[dict]:
    exposed = {}
    for i in impacts:
        if i.scenario or i.status == "resolved":
            continue
        for row in i.data["analysis"]["orders"]:
            if row["exposed"] or row["units_short"]:
                exposed[row["ref"]] = {"material": i.data["analysis"]["material_name"], "units_short": row["units_short"],
                                       "impact_id": i.id}
    rows = []
    for ref, o in t.orders.items():
        p = t.products.get(t.order_product.get(ref))
        mats = [t.materials[mc].name for mc, _ in t.bom.get(p.code, [])] if p else []
        rows.append({"ref": ref, "customer": o.customer, "sector": o.sector, "product": p.name if p else None,
                     "product_code": p.code if p else None, "quantity": o.quantity, "unit": p.unit if p else "",
                     "due_date": o.due_date.isoformat(), "value": o.value, "status": o.status, "materials": mats,
                     "risk": exposed.get(ref), "provenance": tw.provenance(t, o.import_id)})
    rows.sort(key=lambda r: r["due_date"])
    return rows


def _plan_rows(t: tw.Twin, today: date, materials: list[dict]) -> list[dict]:
    short = {r["code"]: r for r in materials if r["status"] == "short"}
    rows = []
    for p, pcode, oref in t.plans:
        if p.end_date < today:
            continue
        prod = t.products.get(pcode)
        needs = [{"code": mc, "name": t.materials[mc].name, "qty": round(p.quantity * q, 2), "unit": t.materials[mc].unit}
                 for mc, q in t.bom.get(pcode, [])]
        risk = None
        for n in needs:
            r = short.get(n["code"])
            if r and r["stockout_date"] and p.end_date.isoformat() >= r["stockout_date"]:
                risk = {"material": n["name"], "stockout_date": r["stockout_date"], "impact_id": r["impact_id"]}
        status = "running" if p.start_date <= today <= p.end_date else "planned"
        rows.append({"ref": p.ref, "product": prod.name if prod else pcode, "line": p.line, "quantity": p.quantity,
                     "unit": prod.unit if prod else "", "start_date": p.start_date.isoformat(),
                     "end_date": p.end_date.isoformat(), "order_ref": oref, "status": status, "needs": needs,
                     "risk": risk, "provenance": tw.provenance(t, p.import_id)})
    rows.sort(key=lambda r: r["start_date"])
    return rows


@router.get("/today")
def today_view(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    today = today_fn()
    t = tw.load(db)
    f = engine.facts(db)
    impacts = list(db.scalars(select(m.Impact).where(m.Impact.status != "resolved")))
    feed_view = engine.feed_with_matches(db)
    active = sorted([i for i in impacts if not i.scenario and i.status == "active"], key=_severity, reverse=True)
    alerts = [i for i in active if i.alert]
    watching = [i for i in active if not i.alert]
    materials = _material_rows(db, t, today, impacts) if not t.empty else []
    suppliers = _supplier_rows(t, today, feed_view) if not t.empty else []
    orders = _order_rows(t, today, impacts) if not t.empty else []
    plans = _plan_rows(t, today, materials) if not t.empty else []
    open_orders = [o for o in orders if o["status"] == "open"]
    at_risk = [o for o in open_orders if o["risk"]]
    reviews = dec.due_reviews(db, today)
    recent = []
    for d in db.scalars(select(m.Decision).order_by(m.Decision.id.desc()).limit(4)):
        recent.append({"kind": "decision", "choice": d.choice, "title": d.title, "at": d.created_at.isoformat()})
    for r in db.scalars(select(m.ImportRecord).where(m.ImportRecord.status == "committed").order_by(m.ImportRecord.id.desc()).limit(3)):
        recent.append({"kind": "import", "title": r.filename, "at": r.committed_at.isoformat() if r.committed_at else r.created_at.isoformat()})
    snap = engine.latest_feed(db)
    if snap:
        recent.append({"kind": "feed", "title": snap.version, "at": snap.fetched_at.isoformat()})
    recent.sort(key=lambda x: x["at"], reverse=True)
    return {
        "today": today.isoformat(),
        "business": {"owner_name": f.get("owner_name"), "business_name": f.get("business_name"),
                     "location": f.get("location"), "subtype": f.get("subtype")},
        "has_records": not t.empty,
        "priority": impact_summary(alerts[0]) if alerts else None,
        "alerts": [impact_summary(i) for i in alerts],
        "watching": [impact_summary(i) for i in watching],
        "kpis": {
            "open_orders": len(open_orders), "open_orders_value": sum(o["value"] or 0 for o in open_orders),
            "orders_at_risk": len(at_risk), "orders_at_risk_value": sum(o["value"] or 0 for o in at_risk),
            "materials_short": sum(1 for x in materials if x["status"] == "short"),
            "materials_total": len(materials),
            "suppliers_affected": sum(1 for s in suppliers if s["status"] == "affected"),
            "suppliers_total": len(suppliers),
        },
        "materials": materials[:6],
        "suppliers": suppliers[:5],
        "production": [p for p in plans if p["status"] == "running"][:5],
        "pending": [impact_summary(i) for i in alerts] ,
        "reviews_due": [{"id": d.id, "title": d.title, "review_date": d.review_date.isoformat(), "impact_id": d.impact_id}
                        for d in reviews],
        "notices": [i for i in (feed_view or {}).get("items", []) if i["match"]["status"] == "notice"],
        "feed": None if not feed_view else {k: feed_view[k] for k in ("version", "published_at", "fetched_at", "coverage")},
        "recent": recent[:8],
        "preferences_proposed": [{"id": p.id, "key": p.key} for p in db.scalars(select(m.Preference).where(m.Preference.state == "proposed"))],
    }


@router.get("/operations")
def operations(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    today = today_fn()
    t = tw.load(db)
    if t.empty:
        return {"empty": True}
    impacts = list(db.scalars(select(m.Impact).where(m.Impact.status != "resolved")))
    feed_view = engine.feed_with_matches(db)
    materials = _material_rows(db, t, today, impacts)
    suppliers = _supplier_rows(t, today, feed_view)
    plans = _plan_rows(t, today, materials)
    orders = _order_rows(t, today, impacts)
    return {
        "empty": False,
        "stages": {
            "supply_chain": {"count": len(suppliers), "risk": sum(1 for s in suppliers if s["status"] == "affected"),
                             "incoming": sum(len(s["incoming"]) for s in suppliers)},
            "warehouse": {"count": len(materials), "risk": sum(1 for x in materials if x["status"] == "short"),
                          "watch": sum(1 for x in materials if x["status"] == "watch")},
            "production": {"count": len(plans), "risk": sum(1 for p in plans if p["risk"]),
                           "running": sum(1 for p in plans if p["status"] == "running")},
            "orders": {"count": sum(1 for o in orders if o["status"] == "open"), "risk": sum(1 for o in orders if o["risk"]),
                       "value": sum(o["value"] or 0 for o in orders if o["status"] == "open")},
        },
        "suppliers": suppliers, "materials": materials, "plans": plans, "orders": orders,
    }


@router.get("/dependents/{kind}/{code}")
def dependents(kind: str, code: str, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    if kind not in ("supplier", "material", "site", "product"):
        raise HTTPException(400, detail={"code": "bad_kind"})
    t = tw.load(db)
    d = tw.dependents(t, kind, code, today_fn())
    return {
        "materials": [{"code": c, "name": t.materials[c].name} for c in d["materials"] if c in t.materials],
        "products": [{"code": c, "name": t.products[c].name} for c in d["products"] if c in t.products],
        "plans": d["plans"], "orders": [{"ref": r, "customer": t.orders[r].customer} for r in d["orders"]],
    }


# --- Feed --------------------------------------------------------------------------

@router.get("/feed")
def get_feed(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    return engine.feed_with_matches(db) or {"items": [], "version": None}


@router.post("/feed/refresh")
def refresh_feed(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    return feed.refresh(db)


# --- Impacts -----------------------------------------------------------------------

@router.get("/impacts")
def list_impacts(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(m.Impact).where(m.Impact.status != "resolved").order_by(m.Impact.id.desc()))
    return [impact_summary(i) for i in rows]


@router.get("/impacts/{impact_id}")
def get_impact(impact_id: int, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    i = db.get(m.Impact, impact_id)
    if not i:
        raise HTTPException(404, detail={"code": "not_found"})
    decisions = db.scalars(select(m.Decision).where(m.Decision.impact_id == i.id).order_by(m.Decision.id.desc()))
    return {**impact_summary(i), "data": i.data, "feed_version": i.feed_version,
            "decisions": [_decision_out(d) for d in decisions]}


def _explain_facts(i: m.Impact, f: dict) -> tuple[str, str, str]:
    """Facts for the explanation, written so cause and effect cannot be mixed up."""
    d = i.data
    a = d["analysis"]
    u = a["unit"]
    loc = f.get("location") or {}
    lines = []
    if loc.get("city"):
        lines.append(f"The owner's factory is in {loc.get('city')}, {loc.get('state')}.")
    for e in d.get("events", []):
        eff = e.get("expected_effect") or {}
        lines.append(f"News item ({e['verification_status']}): {e['title']}.")
        if eff.get("kind") == "logistics_delay":
            for x in a["deliveries_not_counted"]:
                if x.get("delay_event_id") == e["event_id"]:
                    lines.append(f"Effect of this news: supplier {x['supplier_name']} is in that area. Its delivery of "
                                 f"{qty(x['quantity'], u)} due {day(x['expected_date'])} may be up to {x['delay_days']:g} days late, "
                                 f"so it is not counted. The owner's own factory is not in that area.")
        if eff.get("kind") == "price_change":
            lines.append(f"Effect of this news: {a['material_name']} may cost Rs {eff.get('per_unit'):g} more per {eff.get('unit', u)} "
                         f"from {day(eff.get('effective_date'))}. This is a separate news item.")
    if d.get("observation"):
        lines.append(f"Owner statement (unverified): {d['observation']['text']}")
    lines.append(f"Stock of {a['material_name']}: {qty(a['on_hand'], u)}; daily use {qty(a['avg_daily_use'], u)}.")
    if a["stock_cover_days"] is not None:
        base = d.get("baseline", {}).get("stock_cover_days")
        lines.append(f"Forecast: stock lasts {a['stock_cover_days']:g} days, until {day(a['stockout_date'])}"
                     + (f" (it would last {base:g} days without the news)." if base is not None and base != a["stock_cover_days"] else "."))
    if a["shortfall_days"]:
        lines.append(f"Forecast: production could stop for about {a['shortfall_days']:g} days; "
                     f"{inr(a['order_value_exposed'])} of orders are at risk.")
    rec = next((o for o in d["options"] if o["key"] == d.get("recommended")), None)
    facts = "\n".join(f"- {x}" for x in lines)
    ev = "; ".join(e["title"] for e in d.get("events", []))
    ev_hi = "; ".join(e.get("title_hi") or e["title"] for e in d.get("events", []))
    tmpl_en = (f"{ev}. Because of this, your {a['material_name']} may last only about {a['stock_cover_days']:g} days "
               f"(until {day(a['stockout_date'])}). ")
    tmpl_hi = (f"{ev_hi}। इस वजह से आपका {a['material_name']} सिर्फ़ लगभग {a['stock_cover_days']:g} दिन "
               f"({day(a['stockout_date'], 'hi')} तक) चल सकता है। ")
    if a["shortfall_days"]:
        tmpl_en += f"Production could stop for about {a['shortfall_days']:g} days, putting {inr(a['order_value_exposed'])} of orders at risk. "
        tmpl_hi += f"लगभग {a['shortfall_days']:g} दिन उत्पादन रुक सकता है और {inr(a['order_value_exposed'], 'hi')} के ऑर्डर जोखिम में हैं। "
    if rec:
        tmpl_en += f"The top option costs {inr(rec['total_cost'])} in total and arrives by {day(rec['arrival_date'])}. You decide."
        tmpl_hi += f"सबसे ऊपर वाले विकल्प का कुल खर्च {inr(rec['total_cost'], 'hi')} है और माल {day(rec['arrival_date'], 'hi')} तक आएगा। फ़ैसला आपका है।"
    return facts, tmpl_en, tmpl_hi


@router.get("/impacts/{impact_id}/explain")
def explain(impact_id: int, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    """Plain-language explanation by the local model, checked against computed numbers (IMP-6)."""
    i = db.get(m.Impact, impact_id)
    if not i or i.data["analysis"]["stock_cover_days"] is None:
        raise HTTPException(404, detail={"code": "not_found"})
    lang = admin.language
    cache_key = f"explain_{lang}_{i.updated_at.isoformat() if i.updated_at else ''}"
    if i.data.get(cache_key):
        return i.data[cache_key]
    facts, en, hi = _explain_facts(i, engine.facts(db))
    tmpl = hi if lang == "hi" else en
    out = {"text": tmpl, "source": "template"}
    if llm.usable_for(lang):
        language = "Hindi (Devanagari)" if lang == "hi" else "simple English"
        try:
            reply = llm.chat([
                {"role": "system", "content": f"You explain a business alert to a small factory owner in {language}. "
                                              "Write exactly 3 short sentences: what is happening, what it means for their stock and orders, "
                                              "and that these are forecasts. Use only the facts below. Do not add numbers, causes or links "
                                              "between news items that the facts do not state. Do not recommend or decide anything.\nFACTS:\n" + facts},
                {"role": "user", "content": "Explain this alert."},
            ], max_tokens=200).strip()
            ok, _ = llm.numbers_ok(reply, facts + "\n" + tmpl)
            # Long or rambling replies fall back to the fixed wording.
            if ok and reply and len(reply) <= 700:
                out = {"text": reply, "source": "llm"}
        except llm.LLMUnavailable:
            pass
    i.data = {**i.data, cache_key: out}
    db.commit()
    return out


# --- Decisions ---------------------------------------------------------------------

class DecideIn(BaseModel):
    option_key: str | None = None
    choice: str = Field(pattern="^(accept|modify|defer|reject)$")
    reason: str = ""
    modification: str = ""
    review_date: date | None = None


def _decision_out(d: m.Decision) -> dict:
    return {"id": d.id, "impact_id": d.impact_id, "title": d.title, "option_key": d.option_key,
            "option_type": d.option_type, "option": d.option_snapshot, "recommended_key": d.recommended_key,
            "choice": d.choice, "reason": d.reason, "modification": d.modification,
            "review_date": d.review_date.isoformat() if d.review_date else None,
            "expected_outcome": d.expected_outcome, "actual_outcome": d.actual_outcome,
            "outcome_better_alternative": d.outcome_better_alternative,
            "outcome_recorded_at": d.outcome_recorded_at.isoformat() if d.outcome_recorded_at else None,
            "evidence": d.evidence, "feed_version": d.feed_version, "draft": d.draft, "synthetic": d.synthetic,
            "created_at": d.created_at.isoformat()}


@router.post("/impacts/{impact_id}/decide")
def decide(impact_id: int, body: DecideIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    i = db.get(m.Impact, impact_id)
    if not i:
        raise HTTPException(404, detail={"code": "not_found"})
    f = engine.facts(db)
    try:
        d = dec.record(db, i, option_key=body.option_key, choice=body.choice, reason=body.reason,
                       modification=body.modification, review_date=body.review_date, lang=admin.language,
                       business=f.get("business_name") or "")
    except ValueError as exc:
        raise HTTPException(400, detail={"code": "bad_decision", "detail": str(exc)}) from exc
    db.add(m.SecurityEvent(kind="decision_recorded", detail=f"impact={i.id} choice={d.choice} option={d.option_key}"))
    db.commit()
    return _decision_out(d)


@router.get("/decisions")
def list_decisions(choice: str | None = None, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    q = select(m.Decision).order_by(m.Decision.created_at.desc())
    if choice:
        q = q.where(m.Decision.choice == choice)
    return [_decision_out(d) for d in db.scalars(q)]


class OutcomeIn(BaseModel):
    actual_outcome: str = Field(max_length=2000)
    better_alternative: str = Field(default="", max_length=2000)


@router.post("/decisions/{decision_id}/outcome")
def outcome(decision_id: int, body: OutcomeIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    d = db.get(m.Decision, decision_id)
    if not d:
        raise HTTPException(404, detail={"code": "not_found"})
    d.actual_outcome = body.actual_outcome
    d.outcome_better_alternative = body.better_alternative
    d.outcome_recorded_at = datetime.now(timezone.utc)
    db.commit()
    return _decision_out(d)


@router.post("/decisions/{decision_id}/reopen")
def reopen(decision_id: int, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    """A deferred decision is due: put its alert back in front of the owner (LRN-7)."""
    d = db.get(m.Decision, decision_id)
    if not d or not d.impact_id:
        raise HTTPException(404, detail={"code": "not_found"})
    imp = db.get(m.Impact, d.impact_id)
    if imp:
        imp.status = "active"
        db.commit()
    return {"impact_id": d.impact_id}


@router.get("/preferences")
def preferences(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    return [{"id": p.id, "key": p.key, "description": p.description, "state": p.state,
             "evidence_count": p.evidence_count} for p in db.scalars(select(m.Preference).order_by(m.Preference.id))]


class PrefIn(BaseModel):
    state: str = Field(pattern="^(confirmed|dismissed|proposed)$")
    description: str | None = Field(default=None, max_length=500)


@router.post("/preferences/{pref_id}")
def update_preference(pref_id: int, body: PrefIn, admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    p = db.get(m.Preference, pref_id)
    if not p:
        raise HTTPException(404, detail={"code": "not_found"})
    p.state = body.state
    if body.description:
        p.description = body.description
    db.commit()
    engine.recompute(db)
    return {"ok": True}


@router.post("/preferences/reset")
def reset_preferences(admin=Depends(auth.require_admin), db: Session = Depends(get_db)):
    for p in db.scalars(select(m.Preference)):
        db.delete(p)
    db.commit()
    engine.recompute(db)
    return {"ok": True}
