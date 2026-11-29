"""Local matching and impact orchestration (feature 3.6).

The shared feed is identical for every business. Matching it against this
business happens here, on the owner's computer (IMP-1, PRV-1).
"""
from __future__ import annotations

from datetime import date, datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..config import today as today_fn
from . import twin as tw
from .impact import analyse_material
from .options import QuoteOption, build_options
from .vocab import SECTORS, expand_materials, norm_place

DEFAULT_THRESHOLDS = {"shortfall_days": 1, "order_value_exposed": 50000, "extra_cost": 25000}


# --- Facts and settings ----------------------------------------------------------------

def facts(db: Session) -> dict:
    out = {}
    for f in db.scalars(select(m.Fact).where(m.Fact.current.is_(True))):
        if f.confirmation in ("confirmed",):
            out[f.key] = f.value
    return out


def get_setting(db: Session, key: str, default):
    row = db.get(m.AppSetting, key)
    return row.value if row else default


def set_setting(db: Session, key: str, value) -> None:
    row = db.get(m.AppSetting, key)
    if row:
        row.value = value
    else:
        db.add(m.AppSetting(key=key, value=value))
    db.commit()


def thresholds(db: Session) -> dict:
    return {**DEFAULT_THRESHOLDS, **(get_setting(db, "thresholds", {}) or {})}


def latest_feed(db: Session) -> m.FeedSnapshot | None:
    return db.scalar(select(m.FeedSnapshot).order_by(m.FeedSnapshot.id.desc()))


def confirmed_preferences(db: Session) -> list[str]:
    return [p.key for p in db.scalars(select(m.Preference).where(m.Preference.state == "confirmed"))]


# --- Matching --------------------------------------------------------------------------

def _business_sectors(f: dict) -> set[str]:
    sectors = set()
    sub = f.get("subtype")
    if sub and sub in SECTORS:
        sectors |= set(SECTORS[sub])
    if sub:
        sectors.add(str(sub).replace("_", " "))
    return sectors


def match_item(item: dict, t: tw.Twin, f: dict) -> dict:
    """Decide whether one feed item touches this business, and why."""
    res = {"event_id": item["event_id"], "status": "no_link", "reasons": [], "materials": [], "suppliers": []}
    if item.get("history_only"):
        res["status"] = "history"
        return res
    effect = item.get("expected_effect") or {}
    kind = effect.get("kind")
    geo = {g.lower() for g in item.get("geography", [])}

    if kind == "price_change":
        wanted = expand_materials(item.get("affected_materials", []))
        hits = [c for c, mat in t.materials.items() if mat.canonical in wanted]
        if hits:
            res["status"] = "affects"
            res["materials"] = sorted(hits)
            res["reasons"] = [{"code": "uses_material", "value": t.materials[c].canonical} for c in hits]

    if kind in ("news_notice", "weather_notice"):
        # Live headlines and non-freight weather: they can inform, never quantify, so at most a notice.
        mats = expand_materials(item.get("affected_materials", []))
        hits = sorted(c for c, mat in t.materials.items() if mat.canonical in mats)
        if hits:
            res["reasons"] += [{"code": "uses_material", "value": t.materials[c].canonical} for c in hits]
        sectors = {s.lower() for s in item.get("sectors", [])} & _business_sectors(f)
        if sectors:
            res["reasons"].append({"code": "your_sector", "value": sorted(sectors)[0]})
        for scode, sup in t.suppliers.items():
            places = norm_place(sup.city) | norm_place(sup.state)
            if places & geo:
                res["reasons"].append({"code": "supplier_in_area", "supplier": scode, "name": sup.name,
                                       "place": ", ".join(sorted(places & geo))})
        loc = f.get("location") or {}
        if geo & (norm_place(loc.get("city")) | norm_place(loc.get("state"))):
            res["reasons"].append({"code": "your_location"})
        res["status"] = "notice" if res["reasons"] else "no_link"
        return res

    if kind == "logistics_delay":
        for scode, sup in t.suppliers.items():
            places = norm_place(sup.city) | norm_place(sup.state)
            if places & geo:
                mats = t.supplier_materials(scode)
                if mats:
                    res["status"] = "affects"
                    res["suppliers"].append(scode)
                    res["materials"] = sorted(set(res["materials"]) | mats)
                    res["reasons"].append({"code": "supplier_in_area", "supplier": scode,
                                           "name": sup.name, "place": ", ".join(sorted(places & geo))})
        loc = f.get("location") or {}
        if geo & (norm_place(loc.get("city")) | norm_place(loc.get("state"))):
            res["reasons"].append({"code": "your_location"})
            if res["status"] == "no_link":
                res["status"] = "notice"

    if kind in ("compliance_notice", None) or item.get("event_type") == "policy":
        sectors = {s.lower() for s in item.get("sectors", [])}
        if sectors & _business_sectors(f) and res["status"] == "no_link":
            res["status"] = "notice"
            res["reasons"].append({"code": "your_sector", "value": sorted(sectors & _business_sectors(f))[0]})
    return res


# --- Impacts ---------------------------------------------------------------------------

def _quote_options(t: tw.Twin, mcode: str, affected_suppliers: set[str]) -> list[QuoteOption]:
    out = []
    for q, scode, mc in t.quotes:
        if mc != mcode:
            continue
        sup = t.suppliers[scode]
        out.append(QuoteOption(
            supplier_code=scode, supplier_name=sup.name, city=sup.city, state=sup.state, price=q.price,
            lead_days=q.lead_time_days if q.lead_time_days is not None else (sup.lead_time_days or 7),
            moq=q.moq, capacity=q.monthly_capacity, affected=scode in affected_suppliers, is_primary=q.is_primary,
        ))
    return out


def analyse(db: Session, t: tw.Twin, mcode: str, today: date, *, events: list[dict],
            affected_suppliers: set[str], excluded: dict[str, str] | None = None) -> dict:
    """Full impact for one material: baseline, with-event analysis and options."""
    delays: dict[str, tuple[float, str]] = {}
    price_rise = None
    for ev in events:
        eff = ev.get("expected_effect") or {}
        if eff.get("kind") == "logistics_delay":
            for d, scode, mc in t.deliveries:
                if mc == mcode and scode in affected_suppliers:
                    days = float(eff.get("max_days", 0))
                    if days > delays.get(d.ref, (0, None))[0]:
                        delays[d.ref] = (days, ev["event_id"])
        if eff.get("kind") == "price_change" and t.materials[mcode].canonical in expand_materials(ev.get("affected_materials", [])):
            price_rise = (float(eff["per_unit"]), date.fromisoformat(eff["effective_date"]))

    baseline = analyse_material(tw.situation(t, mcode, today), today)
    s = tw.situation(t, mcode, today, delays=delays, excluded=excluded, price_rise=price_rise)
    a = analyse_material(s, today)
    f = facts(db)
    cash = f.get("cash_for_purchases")
    opts = build_options(
        a, _quote_options(t, mcode, affected_suppliers), today,
        usual_price=s.current_price, price_rise=price_rise[0] if price_rise else None,
        price_effective=price_rise[1] if price_rise else None,
        cash_available=float(cash) if isinstance(cash, (int, float)) else None,
        preferences=confirmed_preferences(db),
    )
    th = thresholds(db)
    met = []
    if (a["shortfall_days"] or 0) >= th["shortfall_days"]:
        met.append("shortfall_days")
    if (a["order_value_exposed"] or 0) >= th["order_value_exposed"]:
        met.append("order_value_exposed")
    if (a["extra_cost_buying_later"] or 0) >= th["extra_cost"]:
        met.append("extra_cost")

    return {
        "analysis": a,
        "baseline": {k: baseline[k] for k in ("stock_cover_days", "stockout_date", "shortfall_days", "usable_stock")},
        **opts,
        "thresholds_met": met,
        "events": [_brief(e) for e in events],
        "affected_suppliers": sorted(affected_suppliers),
        "evidence": evidence(t, mcode, a, events, affected_suppliers),
    }


def _brief(e: dict) -> dict:
    keys = ("event_id", "event_type", "title", "summary", "title_hi", "summary_hi", "verification_status",
            "confidence", "event_date", "effective_date", "geography", "sources", "expected_effect", "synthetic")
    return {k: e.get(k) for k in keys}


def evidence(t: tw.Twin, mcode: str, a: dict, events: list[dict], affected: set[str]) -> dict:
    mat = t.materials[mcode]
    records = []
    for s in t.stock_rows:
        if s.material_id == mat.id:
            records.append({"kind": "stock", "label": "confirmed", "text_key": "ev_stock",
                            "params": {"material": mat.name, "qty": s.quantity, "unit": mat.unit,
                                       "as_of": s.as_of.isoformat() if s.as_of else None},
                            "provenance": tw.provenance(t, s.import_id)})
    for row in a["orders"]:
        o = t.orders[row["ref"]]
        records.append({"kind": "order", "label": "confirmed", "text_key": "ev_order",
                        "params": {"ref": row["ref"], "customer": row["customer"], "due": row["due_date"],
                                   "value": row["value"]}, "provenance": tw.provenance(t, o.import_id)})
    for p, pcode, oref in t.plans:
        if any(mc == mcode for mc, _ in t.bom.get(pcode, [])) and p.end_date >= date.fromisoformat(a["today"]):
            records.append({"kind": "plan", "label": "confirmed", "text_key": "ev_plan",
                            "params": {"ref": p.ref, "product": t.products[pcode].name, "qty": p.quantity,
                                       "start": p.start_date.isoformat(), "end": p.end_date.isoformat()},
                            "provenance": tw.provenance(t, p.import_id)})
    for q, scode, mc in t.quotes:
        if mc == mcode:
            records.append({"kind": "quote", "label": "confirmed", "text_key": "ev_quote",
                            "params": {"supplier": t.suppliers[scode].name, "price": q.price,
                                       "lead": q.lead_time_days, "date": q.quote_date.isoformat() if q.quote_date else None,
                                       "affected": scode in affected},
                            "provenance": tw.provenance(t, q.import_id)})
    for d in a["deliveries_counted"] + a["deliveries_not_counted"]:
        dd = next(x for x, _, _ in t.deliveries if x.ref == d["ref"])
        records.append({"kind": "delivery", "label": "assumption" if d.get("delay_days") else "confirmed",
                        "text_key": "ev_delivery", "params": d, "provenance": tw.provenance(t, dd.import_id)})
    news = []
    for e in events:
        label = "corroborated" if e.get("verification_status") == "corroborated" else "confirmed_news"
        news.append({"event_id": e["event_id"], "title": e.get("title"), "title_hi": e.get("title_hi"),
                     "label": label, "verification_status": e.get("verification_status"),
                     "sources": e.get("sources", []), "effect": e.get("expected_effect")})
    return {"records": records, "news": news}


def recompute(db: Session) -> list[m.Impact]:
    """Re-match the latest feed and recompute every impact (IMP-10, ING-11)."""
    t = tw.load(db)
    snap = latest_feed(db)
    today = today_fn()
    if t.empty or not snap:
        return []
    f = facts(db)
    items = [i for i in snap.items if i.get("routable")]
    matches = {i["event_id"]: match_item(i, t, f) for i in items}

    by_material: dict[str, list[dict]] = {}
    affected_sup: dict[str, set[str]] = {}
    for item in items:
        mt = matches[item["event_id"]]
        if mt["status"] != "affects":
            continue
        for mc in mt["materials"]:
            by_material.setdefault(mc, []).append(item)
            affected_sup.setdefault(mc, set()).update(mt["suppliers"])

    seen_keys = set()
    existing = {i.key: i for i in db.scalars(select(m.Impact).where(m.Impact.scenario.is_(False)))}
    for mc, events in by_material.items():
        result = analyse(db, t, mc, today, events=events, affected_suppliers=affected_sup.get(mc, set()))
        result["matches"] = [matches[e["event_id"]] for e in events]
        key = mc + ":" + ",".join(sorted(e["event_id"] for e in events))
        seen_keys.add(key)
        alert = bool(result["thresholds_met"])
        imp = existing.get(key)
        if imp:
            imp.data = result
            imp.alert = alert
            imp.feed_version = snap.version
            imp.updated_at = datetime.now(timezone.utc)
            if imp.status == "resolved":
                imp.status = "active"
        else:
            db.add(m.Impact(key=key, material_code=mc, event_ids=[e["event_id"] for e in events], alert=alert,
                            status="active", data=result, feed_version=snap.version))
    for key, imp in existing.items():
        if key not in seen_keys and imp.status == "active":
            imp.status = "resolved"
    db.commit()
    return list(db.scalars(select(m.Impact).where(m.Impact.status != "resolved")))


def feed_with_matches(db: Session) -> dict | None:
    snap = latest_feed(db)
    if not snap:
        return None
    t = tw.load(db)
    f = facts(db)
    items = []
    for i in snap.items:
        mt = match_item(i, t, f) if not t.empty else {"status": "no_link", "reasons": [], "materials": [], "suppliers": []}
        items.append({**i, "match": mt})
    order = {"affects": 0, "notice": 1, "no_link": 2, "history": 3}
    items.sort(key=lambda x: order.get(x["match"]["status"], 9))
    return {"version": snap.version, "published_at": snap.published_at,
            "fetched_at": snap.fetched_at.isoformat(), "coverage": snap.coverage, "items": items}
