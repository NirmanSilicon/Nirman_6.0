"""Deterministic impact formulas (SRS Appendix B.3, IMP-3, IMP-4).

Nothing in this module calls a language model. The same inputs always give
the same outputs, and every result carries the calculation steps so the owner
can check the arithmetic on screen.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from datetime import date, timedelta


# --- The formulas exactly as written in the SRS ------------------------------------

def stock_cover_days(usable_stock: float, avg_daily_use: float) -> float | None:
    """Stock cover (days) = usable stock / average daily consumption."""
    if avg_daily_use <= 0:
        return None  # nothing is being used, so stock never runs out
    return usable_stock / avg_daily_use


def projected_stockout_date(today: date, cover_days: float | None) -> date | None:
    """Projected stock-out date = today + stock cover."""
    if cover_days is None:
        return None
    return today + timedelta(days=math.floor(cover_days + 1e-9))


def shortfall_days(days_until_needed: float, cover_days: float | None) -> float:
    """Shortfall (days) = max(0, days until material is needed - stock cover)."""
    if cover_days is None:
        return 0.0
    return max(0.0, days_until_needed - cover_days)


def production_shortfall_units(units_ordered: float, bom_qty_per_unit: float, available_stock: float) -> float:
    """Production shortfall (units) = max(0, (units x BOM qty - available stock) / BOM qty)."""
    if bom_qty_per_unit <= 0:
        return 0.0
    return max(0.0, (units_ordered * bom_qty_per_unit - available_stock) / bom_qty_per_unit)


def order_value_exposed(orders: list["OrderNeed"], stockout: date | None) -> float:
    """Sum of open orders that need the material and fall due after the stock-out date."""
    if stockout is None:
        return 0.0
    return sum(o.value or 0.0 for o in orders if o.due_date > stockout)


def extra_cost_of_buying_later(later_price: float, current_price: float, quantity: float) -> float:
    """Extra cost of buying later = (later price - current price) x quantity to buy."""
    return (later_price - current_price) * quantity


# --- Inputs ---------------------------------------------------------------------------

@dataclass
class Delivery:
    ref: str
    supplier_code: str
    supplier_name: str
    quantity: float
    expected_date: date
    delay_days: float = 0.0  # worst-case delay from a matched event (assumption)
    delay_event_id: str | None = None
    excluded_reason: str | None = None  # e.g. owner said supplier is shutting down

    @property
    def arrival(self) -> date:
        return self.expected_date + timedelta(days=math.ceil(self.delay_days))


@dataclass
class OrderNeed:
    ref: str
    customer: str
    product_code: str
    product_name: str
    units: float
    bom_qty: float  # material per product unit
    due_date: date
    value: float | None

    @property
    def material_needed(self) -> float:
        return self.units * self.bom_qty


@dataclass
class MaterialSituation:
    code: str
    name: str
    unit: str
    on_hand: float
    plan_need: float  # material required by open production plans until the last due date
    deliveries: list[Delivery] = field(default_factory=list)
    orders: list[OrderNeed] = field(default_factory=list)
    current_price: float | None = None
    later_price: float | None = None
    price_effective: date | None = None


# --- The analysis ---------------------------------------------------------------------

def r2(x: float | None) -> float | None:
    return None if x is None else round(x + 0.0, 2)


def analyse_material(s: MaterialSituation, today: date) -> dict:
    """Run every SRS formula for one material and return values plus steps."""
    steps: list[dict] = []
    open_orders = [o for o in s.orders if o.due_date >= today]
    last_due = max((o.due_date for o in open_orders), default=None)
    days_until_needed = (last_due - today).days if last_due else 0

    avg_daily = s.plan_need / days_until_needed if days_until_needed > 0 else 0.0
    steps.append({
        "id": "avg_daily",
        "formula": "planned use until last order is due / days until then",
        "inputs": {"planned_use": r2(s.plan_need), "days": days_until_needed},
        "result": r2(avg_daily),
        "label": "confirmed",
    })

    # Stock cover: add each confirmed delivery that arrives before stock runs out.
    usable = s.on_hand
    counted: list[dict] = []
    not_counted: list[dict] = []
    cover = stock_cover_days(usable, avg_daily)
    for d in sorted(s.deliveries, key=lambda x: x.arrival):
        info = {
            "ref": d.ref, "supplier_code": d.supplier_code, "supplier_name": d.supplier_name,
            "quantity": d.quantity, "expected_date": d.expected_date.isoformat(),
            "arrival": d.arrival.isoformat(), "delay_days": d.delay_days, "delay_event_id": d.delay_event_id,
        }
        if d.excluded_reason:
            not_counted.append({**info, "reason": d.excluded_reason})
            continue
        runs_out = projected_stockout_date(today, cover)
        if runs_out is None or d.arrival <= runs_out:
            usable += d.quantity
            cover = stock_cover_days(usable, avg_daily)
            counted.append(info)
        else:
            not_counted.append({**info, "reason": "arrives_after_stockout"})

    steps.append({
        "id": "usable_stock",
        "formula": "stock in warehouse + deliveries arriving before stock runs out",
        "inputs": {"on_hand": r2(s.on_hand), "counted_deliveries": r2(usable - s.on_hand)},
        "result": r2(usable),
        "label": "confirmed",
    })
    steps.append({
        "id": "stock_cover",
        "formula": "usable stock / average daily use",
        "inputs": {"usable_stock": r2(usable), "avg_daily": r2(avg_daily)},
        "result": r2(cover),
        "label": "forecast",
    })

    stockout = projected_stockout_date(today, cover)
    if last_due and stockout and stockout > last_due:
        stockout_within = False
    else:
        stockout_within = stockout is not None and last_due is not None
    steps.append({
        "id": "stockout_date",
        "formula": "today + stock cover",
        "inputs": {"today": today.isoformat(), "cover_days": r2(cover)},
        "result": stockout.isoformat() if stockout else None,
        "label": "forecast",
    })

    short_days = shortfall_days(days_until_needed, cover)
    steps.append({
        "id": "shortfall_days",
        "formula": "max(0, days until material is needed - stock cover)",
        "inputs": {"days_until_needed": days_until_needed, "cover_days": r2(cover)},
        "result": r2(short_days),
        "label": "forecast",
    })

    gap_qty = short_days * avg_daily
    steps.append({
        "id": "gap_qty",
        "formula": "shortfall days x average daily use",
        "inputs": {"shortfall_days": r2(short_days), "avg_daily": r2(avg_daily)},
        "result": r2(gap_qty),
        "label": "forecast",
    })

    exposed = order_value_exposed(open_orders, stockout) if short_days > 0 else 0.0
    exposed_orders = [o for o in open_orders if stockout and o.due_date > stockout] if short_days > 0 else []
    steps.append({
        "id": "order_value_exposed",
        "formula": "sum of open orders due after the stock-out date",
        "inputs": {"orders": [o.ref for o in exposed_orders], "stockout_date": stockout.isoformat() if stockout else None},
        "result": r2(exposed),
        "label": "forecast",
    })

    # Production shortfall: the missing material hits the latest orders first.
    remaining_gap = gap_qty
    order_rows = []
    for o in sorted(open_orders, key=lambda x: x.due_date, reverse=True):
        lost = min(o.material_needed, remaining_gap)
        remaining_gap -= lost
        units_short = production_shortfall_units(o.units, o.bom_qty, o.material_needed - lost)
        order_rows.append({
            "ref": o.ref, "customer": o.customer, "product_code": o.product_code,
            "product_name": o.product_name, "units": o.units, "due_date": o.due_date.isoformat(),
            "value": o.value, "material_needed": r2(o.material_needed),
            "material_short": r2(lost), "units_short": r2(units_short),
            "exposed": bool(stockout and o.due_date > stockout and short_days > 0),
        })
    order_rows.sort(key=lambda x: x["due_date"])

    extra_later = None
    if s.later_price is not None and s.current_price is not None:
        extra_later = extra_cost_of_buying_later(s.later_price, s.current_price, gap_qty)
        steps.append({
            "id": "extra_cost_later",
            "formula": "(later price - current price) x quantity to buy",
            "inputs": {"later_price": s.later_price, "current_price": s.current_price, "quantity": r2(gap_qty)},
            "result": r2(extra_later),
            "label": "forecast",
        })

    return {
        "material_code": s.code,
        "material_name": s.name,
        "unit": s.unit,
        "today": today.isoformat(),
        "on_hand": r2(s.on_hand),
        "usable_stock": r2(usable),
        "avg_daily_use": r2(avg_daily),
        "stock_cover_days": r2(cover),
        "stockout_date": stockout.isoformat() if stockout else None,
        "stockout_within_horizon": stockout_within,
        "last_due_date": last_due.isoformat() if last_due else None,
        "days_until_needed": days_until_needed,
        "shortfall_days": r2(short_days),
        "gap_qty": r2(gap_qty),
        "order_value_exposed": r2(exposed),
        "exposed_order_refs": [o.ref for o in exposed_orders],
        "orders": order_rows,
        "units_short_total": r2(sum(r["units_short"] for r in order_rows)),
        "current_price": s.current_price,
        "later_price": s.later_price,
        "price_effective": s.price_effective.isoformat() if s.price_effective else None,
        "extra_cost_buying_later": r2(extra_later),
        "deliveries_counted": counted,
        "deliveries_not_counted": not_counted,
        "steps": steps,
    }
