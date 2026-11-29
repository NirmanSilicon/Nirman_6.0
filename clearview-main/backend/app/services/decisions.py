"""Decision log and learning the owner's style (feature 3.8, LRN-1 to LRN-8).

Preferences are only *proposed* from repeated confirmed choices (never from a
single click) and only become active after the owner confirms them. They can
reorder options, never hide them (LRN-5).
"""
from __future__ import annotations

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from .fmt import day, inr, qty

PREFERENCE_TEXT = {
    "prefers_avoiding_stockouts": {
        "en": "Prefers buying early to avoid running out, even if it uses cash now.",
        "hi": "माल खत्म होने से बचने के लिए पहले खरीदना पसंद करते हैं, भले ही अभी नकद लगे।"},
    "prefer_fast_delivery": {
        "en": "Prefers the fastest delivery over the cheapest price.",
        "hi": "सबसे सस्ते दाम की बजाय सबसे जल्दी डिलीवरी पसंद करते हैं।"},
    "prefer_low_cash_outflow": {
        "en": "Prefers keeping cash in hand and waiting when it is safe.",
        "hi": "सुरक्षित हो तो नकद बचाकर इंतज़ार करना पसंद करते हैं।"},
}


def _expected(opt: dict, material: str, lang: str) -> str:
    t = opt.get("type")
    if t in ("buy_now", "split"):
        if lang == "hi":
            return (f"{material} खत्म नहीं होगा। लगभग {qty(opt['quantity'], opt['unit'])} "
                    f"{day(opt['arrival_date'], 'hi')} तक आएगा। सामान्य से अतिरिक्त खर्च: {inr(opt['extra_cost_vs_usual'], 'hi')}।")
        return (f"No stock-out of {material}. About {qty(opt['quantity'], opt['unit'])} arrives by "
                f"{day(opt['arrival_date'])}. Extra cost over usual price: {inr(opt['extra_cost_vs_usual'])}.")
    if t == "wait_review":
        return ("समीक्षा तिथि पर दोबारा देखेंगे; आज कोई नकद खर्च नहीं।" if lang == "hi"
                else "Review again on the set date; no cash spent today.")
    c = opt.get("consequences", {})
    if lang == "hi":
        return f"कोई कार्रवाई नहीं। संभावित: {c.get('shortfall_days')} दिन उत्पादन रुकना, {inr(c.get('order_value_exposed'), 'hi')} के ऑर्डर जोखिम में।"
    return f"No action. Possible {c.get('shortfall_days')} days of stopped production and {inr(c.get('order_value_exposed'))} of orders at risk."


def _draft(opt: dict, material: str, business: str, lang: str) -> str:
    """A purchase request the owner can review and send themselves (DEC-7). Never sent by ClearView."""
    if opt.get("type") not in ("buy_now", "split"):
        return ""
    lines = []
    for s in opt["suppliers"]:
        if lang == "hi":
            lines.append(f"प्रति: {s['name']} ({s.get('city') or ''})\nविषय: {material} की खरीद का अनुरोध\n"
                         f"कृपया {qty(s['quantity'], opt['unit'])} {material}, ₹{s['price']:g}/{opt['unit']} की दर से, "
                         f"जल्द से जल्द भेजें। कृपया डिस्पैच की तारीख़ की पुष्टि करें।\n— {business}")
        else:
            lines.append(f"To: {s['name']} ({s.get('city') or ''})\nSubject: Purchase request for {material}\n"
                         f"Please supply {qty(s['quantity'], opt['unit'])} of {material} at your quoted rate of "
                         f"₹{s['price']:g}/{opt['unit']}. Kindly confirm the dispatch date.\n— {business}")
    return "\n\n".join(lines)


def record(db: Session, impact: m.Impact, *, option_key: str | None, choice: str, reason: str,
           modification: str, review_date: date | None, lang: str, business: str) -> m.Decision:
    if choice not in ("accept", "modify", "defer", "reject"):
        raise ValueError("choice must be accept, modify, defer or reject")
    data = impact.data
    options = {o["key"]: o for o in data.get("options", [])}
    opt = options.get(option_key) if option_key else None
    if choice in ("accept", "modify") and not opt:
        raise ValueError("choose an option to accept or modify")
    if choice == "defer" and not review_date:
        raise ValueError("a review date is needed to defer")
    material = data["analysis"]["material_name"]
    title = (impact.data.get("events") or [{}])[0].get("title") or material
    d = m.Decision(
        impact_id=impact.id, title=title, option_key=option_key, option_type=opt.get("type") if opt else None,
        option_snapshot=opt or {}, recommended_key=data.get("recommended"), choice=choice,
        reason=reason.strip()[:2000], modification=modification.strip()[:2000], review_date=review_date,
        expected_outcome=_expected(opt, material, lang) if opt and choice in ("accept", "modify") else "",
        evidence={"analysis": {k: data["analysis"][k] for k in ("stock_cover_days", "stockout_date", "shortfall_days",
                                                                "order_value_exposed", "gap_qty", "unit")},
                  "events": data.get("events", []), "scenario": impact.scenario},
        feed_version=impact.feed_version,
        draft=_draft(opt, material, business, lang) if opt and choice in ("accept", "modify") else "",
    )
    db.add(d)
    impact.status = "deferred" if choice == "defer" else "decided"
    db.commit()
    learn(db)
    return d


def learn(db: Session) -> list[m.Preference]:
    decided = list(db.scalars(select(m.Decision).where(m.Decision.choice.in_(["accept", "modify"]))))
    types = [d.option_type for d in decided]
    proposals = []
    safe = sum(1 for t in types if t in ("buy_now", "split"))
    if safe >= 2:
        proposals.append(("prefers_avoiding_stockouts", safe))
    fast = sum(1 for d in decided if d.option_type == "buy_now" and d.recommended_key and d.recommended_key != d.option_key)
    if fast >= 2:
        proposals.append(("prefer_fast_delivery", fast))
    waits = types.count("wait_review")
    if waits >= 2:
        proposals.append(("prefer_low_cash_outflow", waits))
    existing = {p.key: p for p in db.scalars(select(m.Preference))}
    for key, count in proposals:
        if key in existing:
            existing[key].evidence_count = count
        else:
            db.add(m.Preference(key=key, description=PREFERENCE_TEXT[key]["en"], state="proposed", evidence_count=count))
    db.commit()
    return list(db.scalars(select(m.Preference)))


def due_reviews(db: Session, today: date) -> list[m.Decision]:
    rows = db.scalars(select(m.Decision).where(m.Decision.choice == "defer", m.Decision.review_date <= today))
    out = []
    for d in rows:
        imp = db.get(m.Impact, d.impact_id) if d.impact_id else None
        if imp and imp.status == "deferred":
            out.append(d)
    return out
