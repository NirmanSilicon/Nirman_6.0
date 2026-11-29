"""Scenario and recommendation engine (DEC-1 to DEC-8).

Options are built only from the owner's own records (supplier quotes, stock,
orders) plus the forecast effect carried by a verified feed item. Supplier
availability and prices are never invented: if there is no quote, there is no
option for that supplier.
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import date, timedelta

WAIT_DAYS = 5
RISK_ORDER = {"low": 0, "medium": 1, "high": 2}


@dataclass
class QuoteOption:
    supplier_code: str
    supplier_name: str
    city: str | None
    state: str | None
    price: float
    lead_days: float
    moq: float | None
    capacity: float | None  # monthly
    affected: bool  # supplier hit by a matched event or owner statement
    is_primary: bool = False


def _round_up(qty: float, moq: float | None) -> float:
    if not moq or moq <= 0:
        return math.ceil(qty)
    return math.ceil(qty / moq) * moq


def _price_on(quote_price: float, buy_date: date, rise: float | None, effective: date | None) -> tuple[float, bool]:
    """Quote price, plus the forecast market rise if buying on/after its effective date."""
    if rise and effective and buy_date >= effective:
        return quote_price + rise, True
    return quote_price, False


def build_options(analysis: dict, quotes: list[QuoteOption], today: date, *,
                  usual_price: float | None, price_rise: float | None, price_effective: date | None,
                  cash_available: float | None, preferences: list[str] | None = None) -> dict:
    preferences = preferences or []
    gap = analysis["gap_qty"] or 0.0
    stockout = date.fromisoformat(analysis["stockout_date"]) if analysis["stockout_date"] else None
    unit = analysis["unit"]
    usual = usual_price or 0.0
    unaffected = sorted([q for q in quotes if not q.affected], key=lambda q: (q.price, q.lead_days))
    missing: list[str] = []
    if cash_available is None:
        missing.append("cash_for_purchases")
    options: list[dict] = []

    def cash_check(opt: dict) -> None:
        if cash_available is not None and opt["cash_today"] > cash_available:
            opt["feasible"] = False
            opt["blockers"].append({"code": "not_enough_cash", "need": opt["cash_today"], "have": cash_available})

    # 1. Do nothing: wait for the delayed delivery, rush-buy after the stock-out.
    rush_price, rush_forecast = _price_on(usual, stockout or today, price_rise, price_effective)
    do_nothing = {
        "key": "do_nothing", "type": "do_nothing", "quantity": 0, "unit": unit,
        "suppliers": [], "cash_today": 0.0,
        "total_cost": None,
        "extra_cost_vs_usual": round((rush_price - usual) * gap, 2) if gap else 0.0,
        "arrival_date": None,
        "avoids_stockout": gap <= 0,
        "consequences": {
            "stockout_date": analysis["stockout_date"],
            "shortfall_days": analysis["shortfall_days"],
            "order_value_exposed": analysis["order_value_exposed"],
            "units_short_total": analysis["units_short_total"],
        },
        "risk": "high" if gap > 0 else "low",
        "feasible": True, "blockers": [],
        "labels": {"extra_cost_vs_usual": "forecast" if rush_forecast else "confirmed", "consequences": "forecast"},
        "assumptions": ["rush_buy_after_stockout"] + (["market_price_rise_applies"] if rush_forecast else []),
        "reasons": [],
    }
    options.append(do_nothing)

    if gap > 0 and unaffected:
        # 2. Buy now from the cheapest unaffected supplier that can cover the whole gap in time.
        for q in unaffected:
            qty = _round_up(gap, q.moq)
            if q.capacity is not None and qty > q.capacity:
                continue
            price, fc = _price_on(q.price, today, price_rise, price_effective)
            arrival = today + timedelta(days=math.ceil(q.lead_days))
            opt = {
                "key": f"buy_now_{q.supplier_code}", "type": "buy_now", "quantity": qty, "unit": unit,
                "suppliers": [{"code": q.supplier_code, "name": q.supplier_name, "city": q.city, "state": q.state,
                               "quantity": qty, "price": price, "lead_days": q.lead_days, "cost": round(qty * price, 2)}],
                "cash_today": round(qty * price, 2),
                "total_cost": round(qty * price, 2),
                "extra_cost_vs_usual": round((price - usual) * qty, 2),
                "arrival_date": arrival.isoformat(),
                "avoids_stockout": stockout is None or arrival <= stockout,
                "risk": "low", "feasible": True, "blockers": [],
                "labels": {"total_cost": "confirmed", "arrival_date": "confirmed", "extra_cost_vs_usual": "confirmed"},
                "assumptions": ["quote_still_valid", "lead_time_as_quoted"],
                "reasons": [],
            }
            if not opt["avoids_stockout"]:
                opt["risk"] = "medium"
            cash_check(opt)
            options.append(opt)
            break

        # 3. Split across two or more unaffected suppliers, cheapest first, within capacity.
        if len(unaffected) >= 2:
            remaining = gap
            parts = []
            for q in unaffected:
                if remaining <= 0:
                    break
                cap = q.capacity if q.capacity is not None else remaining
                take = min(cap, _round_up(remaining, q.moq))
                if q.moq and take < q.moq:
                    continue
                price, _ = _price_on(q.price, today, price_rise, price_effective)
                parts.append((q, take, price))
                remaining -= take
            if remaining <= 0 and len(parts) >= 2:
                arrival = max(today + timedelta(days=math.ceil(q.lead_days)) for q, _, _ in parts)
                total = sum(t * p for _, t, p in parts)
                qty = sum(t for _, t, _ in parts)
                opt = {
                    "key": "split", "type": "split", "quantity": qty, "unit": unit,
                    "suppliers": [{"code": q.supplier_code, "name": q.supplier_name, "city": q.city, "state": q.state,
                                   "quantity": t, "price": p, "lead_days": q.lead_days, "cost": round(t * p, 2)}
                                  for q, t, p in parts],
                    "cash_today": round(total, 2),
                    "total_cost": round(total, 2),
                    "extra_cost_vs_usual": round(sum((p - usual) * t for _, t, p in parts), 2),
                    "arrival_date": arrival.isoformat(),
                    "avoids_stockout": stockout is None or arrival <= stockout,
                    "risk": "low", "feasible": True, "blockers": [],
                    "labels": {"total_cost": "confirmed", "arrival_date": "confirmed", "extra_cost_vs_usual": "confirmed"},
                    "assumptions": ["quote_still_valid", "lead_time_as_quoted"],
                    "reasons": [{"code": "less_reliance_on_one_supplier"}],
                }
                if not opt["avoids_stockout"]:
                    opt["risk"] = "medium"
                cash_check(opt)
                options.append(opt)

        # 4. Wait and review after WAIT_DAYS days.
        fastest = min(unaffected, key=lambda q: q.lead_days)
        review = today + timedelta(days=WAIT_DAYS)
        latest_safe = (stockout - timedelta(days=math.ceil(fastest.lead_days))) if stockout else None
        cheapest = unaffected[0]
        qty = _round_up(gap, cheapest.moq)
        price_at_review, fc = _price_on(cheapest.price, review, price_rise, price_effective)
        safe = latest_safe is None or review <= latest_safe
        opt = {
            "key": "wait_review", "type": "wait_review", "quantity": qty, "unit": unit,
            "suppliers": [], "cash_today": 0.0,
            "total_cost": round(qty * price_at_review, 2),
            "extra_cost_vs_usual": round((price_at_review - usual) * qty, 2),
            "arrival_date": None,
            "review_date": review.isoformat(),
            "latest_safe_order_date": latest_safe.isoformat() if latest_safe else None,
            "avoids_stockout": safe,
            "risk": "medium" if safe else "high",
            "feasible": True, "blockers": [],
            "labels": {"total_cost": "forecast" if fc else "assumption", "latest_safe_order_date": "forecast"},
            "assumptions": ["supplier_capacity_still_free_later"] + (["market_price_rise_applies"] if fc else []),
            "reasons": [{"code": "keeps_cash_today"}],
        }
        if not safe:
            opt["blockers"].append({"code": "review_after_latest_safe_date"})
        options.append(opt)

    # Ranking (DEC-4). Preferences may only change the order, never hide anything (LRN-5).
    def sort_key(o: dict):
        speed = o["arrival_date"] or "9999-12-31"
        base = [not o["avoids_stockout"], not o["feasible"], RISK_ORDER[o["risk"]]]
        if "prefer_fast_delivery" in preferences:
            base += [speed, o["extra_cost_vs_usual"] or 0]
        elif "prefer_low_cash_outflow" in preferences:
            base += [o["cash_today"], o["extra_cost_vs_usual"] or 0]
        else:
            base += [o["extra_cost_vs_usual"] or 0, o["cash_today"]]
        return base

    ranked = sorted(options, key=sort_key)
    for i, o in enumerate(ranked, start=1):
        o["rank"] = i
        if o["avoids_stockout"] and o["type"] != "do_nothing":
            o["reasons"].insert(0, {"code": "avoids_stockout", "date": analysis["stockout_date"]})
        if o["type"] == "do_nothing" and gap > 0:
            o["reasons"].insert(0, {"code": "stockout_risk", "days": analysis["shortfall_days"],
                                    "value": analysis["order_value_exposed"]})
        if i == 1 and o["type"] != "do_nothing":
            o["reasons"].append({"code": "lowest_cost_safe_option"} if not preferences else {"code": "matches_your_preference"})
    recommended = next((o["key"] for o in ranked if o["feasible"] and o["type"] != "do_nothing"), None)
    if gap <= 0:
        recommended = None
    return {
        "options": ranked,
        "recommended": recommended,
        "provisional": bool(missing),
        "missing": missing,
        "applied_preferences": preferences,
    }
