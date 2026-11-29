"""Finance engine for the team's Finance & P&L page.

Every figure is computed by plain code from the ledgers the owner imported
(sales invoices, expenses) and the operational records (orders, BOM, quotes).
Nothing is seeded or assumed: an empty ledger shows zeros, and a material with
no quote on record has no cost rather than an invented one.

Response shapes match the team's original API (`/api/finance/...`) so the page
works unchanged.
"""
from __future__ import annotations

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..config import today as today_fn
from . import twin as tw
from .fmt import inr

TAX_RATE = 0.25  # estimated tax provision on profit, labelled as an estimate in the UI
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


# --- Financial year ------------------------------------------------------------------

def fy_of(d: date) -> str:
    start = d.year if d.month >= 4 else d.year - 1
    return f"{start}-{str(start + 1)[-2:]}"


def fy_range(fy: str | None) -> tuple[str, date, date]:
    """'2026-27' -> (label, 1 Apr 2026, 31 Mar 2027). None or 'current' -> the FY containing today."""
    if not fy or fy == "current":
        fy = fy_of(today_fn())
    start = int(fy.split("-")[0])
    return fy, date(start, 4, 1), date(start + 1, 3, 31)


def _in(d: date, lo: date, hi: date) -> bool:
    return lo <= d <= hi


# --- Core figures ------------------------------------------------------------------

def _ledgers(db: Session, lo: date, hi: date):
    rev = [r for r in db.scalars(select(m.RevenueTransaction)) if _in(r.date, lo, hi)]
    exp = [e for e in db.scalars(select(m.ExpenseRecord)) if _in(e.date, lo, hi)]
    return rev, exp


def _pct(a: float, b: float) -> float:
    return round(a / b * 100.0, 2) if b else 0.0


def dashboard(db: Session, fy: str | None = None) -> dict:
    label, lo, hi = fy_range(fy)
    rev, exp = _ledgers(db, lo, hi)

    gross_turnover = sum(r.gross_amount for r in rev)
    discounts = sum(r.discount for r in rev)
    turnover = sum(r.net_amount for r in rev)
    cogs = sum(e.amount for e in exp if e.classification == "COGS")
    opex = sum(e.amount for e in exp if e.classification == "Operating")
    total_exp = cogs + opex
    gross_profit = turnover - cogs
    ebitda = turnover - total_exp
    tax = ebitda * TAX_RATE if ebitda > 0 else 0.0
    net_profit = ebitda - tax

    # Cash actually received and paid (unpaid invoices are receivables, not cash).
    cash_in = sum(r.net_amount + r.gst_collected for r in rev if r.payment_status == "Paid")
    cash_out = sum(e.amount + e.gst_paid for e in exp if e.payment_status == "Paid")
    receivables = sum(r.net_amount + r.gst_collected for r in rev if r.payment_status != "Paid")
    payables = sum(e.amount + e.gst_paid for e in exp if e.payment_status != "Paid")

    # Open orders are pipeline, never turnover.
    t = tw.load(db)
    open_orders = [o for o in t.orders.values() if o.status == "open"]
    priced, unpriced, valuation = set(), set(), 0.0
    for s in t.stock_rows:
        code = next((c for c, mat in t.materials.items() if mat.id == s.material_id), None)
        price = t.primary_price(code) if code else None
        if price is None:
            unpriced.add(code)
        elif s.quantity > 0:
            priced.add(code)
            valuation += s.quantity * price

    r2 = lambda x: round(x, 2)  # noqa: E731
    return {
        "fy": label,
        "fyStart": lo.isoformat(), "fyEnd": hi.isoformat(),
        "currency": "INR",
        "actual": {
            "grossTurnover": r2(gross_turnover), "discounts": r2(discounts), "annualTurnover": r2(turnover),
            "gstCollected": r2(sum(r.gst_collected for r in rev)),
            "cogs": r2(cogs), "operatingExpenses": r2(opex), "totalExpenses": r2(total_exp),
            "gstPaid": r2(sum(e.gst_paid for e in exp)),
            "grossProfit": r2(gross_profit), "grossMargin": _pct(gross_profit, turnover),
            "ebitda": r2(ebitda), "ebitdaMargin": _pct(ebitda, turnover),
            "estimatedTax": r2(tax), "taxRate": TAX_RATE,
            "netProfit": r2(net_profit), "netMargin": _pct(net_profit, turnover),
            "netCashFlow": r2(cash_in - cash_out), "cashIn": r2(cash_in), "cashOut": r2(cash_out),
            "receivables": r2(receivables), "payables": r2(payables),
            "verifiedInvoicesCount": len(rev), "verifiedExpenseCount": len(exp),
        },
        "estimatedPipeline": {
            "potentialRevenue": r2(sum(o.value or 0 for o in open_orders)),
            "openOrderCount": len(open_orders),
            "inventoryValuation": r2(valuation),
            "unpricedMaterials": sorted(c for c in unpriced if c),
            "negativeStockFlags": sum(1 for s in t.stock_rows if s.quantity < 0),
            "status": "Kept separate from recognised turnover",
        },
    }


def profit_and_loss(db: Session, fy: str | None = None) -> dict:
    d = dashboard(db, fy)
    act = d["actual"]
    _, lo, hi = fy_range(fy)
    _, exp = _ledgers(db, lo, hi)
    by_cat: dict[str, float] = {}
    for e in exp:
        by_cat[e.category] = by_cat.get(e.category, 0.0) + e.amount
    cogs_cats = sorted({e.category for e in exp if e.classification == "COGS"})
    opex_cats = sorted({e.category for e in exp if e.classification == "Operating"})
    return {
        "fy": d["fy"],
        "reportingBasis": "Accrual, from imported invoices and expense vouchers",
        "sections": [
            {"title": "Revenue from Operations", "items": [
                {"label": "Gross Sales / Invoiced Turnover", "amount": act["grossTurnover"], "type": "credit"},
                {"label": "Less: Trade Discounts & Rebates", "amount": -act["discounts"], "type": "debit"},
                {"label": "Net Operational Turnover (Recognised)", "amount": act["annualTurnover"], "isTotal": True, "highlight": True},
            ]},
            {"title": "Cost of Goods Sold (COGS)", "items": [
                *[{"label": c, "amount": round(by_cat[c], 2)} for c in cogs_cats],
                {"label": "Total Cost of Goods Sold", "amount": act["cogs"], "isTotal": True},
            ]},
            {"title": "Gross Operational Profit", "items": [
                {"label": "Gross Profit (Net Turnover - COGS)", "amount": act["grossProfit"], "isTotal": True,
                 "highlight": True, "marginPct": act["grossMargin"]},
            ]},
            {"title": "Operating & Administrative Expenses", "items": [
                *[{"label": c, "amount": round(by_cat[c], 2)} for c in opex_cats],
                {"label": "Total Operating Expenses", "amount": act["operatingExpenses"], "isTotal": True},
            ]},
            {"title": "Profitability & Tax Provision", "items": [
                {"label": "Operating Profit / EBITDA", "amount": act["ebitda"], "isTotal": True, "marginPct": act["ebitdaMargin"]},
                {"label": f"Estimated Tax Provision ({int(TAX_RATE * 100)}%, estimate)", "amount": -act["estimatedTax"]},
                {"label": "Net Profit After Tax (estimate)", "amount": act["netProfit"], "isTotal": True,
                 "highlight": True, "marginPct": act["netMargin"]},
            ]},
        ],
    }


def monthly(db: Session, fy: str | None = None) -> list[dict]:
    _, lo, hi = fy_range(fy)
    rev, exp = _ledgers(db, lo, hi)
    out = []
    y, mo = lo.year, 4
    for _ in range(12):
        key = f"{y}-{mo:02d}"
        r = sum(x.net_amount for x in rev if x.date.strftime("%Y-%m") == key)
        c = sum(x.amount for x in exp if x.classification == "COGS" and x.date.strftime("%Y-%m") == key)
        o = sum(x.amount for x in exp if x.classification == "Operating" and x.date.strftime("%Y-%m") == key)
        out.append({"month": key, "label": f"{MONTHS[mo - 1]} {y}", "revenue": round(r, 2), "cogs": round(c, 2),
                    "operating": round(o, 2), "totalExpenses": round(c + o, 2), "netProfit": round(r - c - o, 2),
                    "marginPct": round((r - c - o) / r * 100.0, 1) if r else 0.0})
        mo += 1
        if mo == 13:
            y, mo = y + 1, 1
    return out


def expense_breakdown(db: Session, fy: str | None = None) -> list[dict]:
    _, lo, hi = fy_range(fy)
    _, exp = _ledgers(db, lo, hi)
    cats: dict[str, dict] = {}
    for e in exp:
        c = cats.setdefault(e.category, {"category": e.category, "classification": e.classification, "amount": 0.0, "count": 0})
        c["amount"] += e.amount
        c["count"] += 1
    total = sum(c["amount"] for c in cats.values())
    rows = [{**c, "amount": round(c["amount"], 2), "percentage": round(c["amount"] / total * 100.0, 1) if total else 0.0}
            for c in cats.values()]
    return sorted(rows, key=lambda x: x["amount"], reverse=True)


def order_profitability(db: Session) -> list[dict]:
    """Material margin per order from the BOM and the regular supplier's quoted price.
    Materials without a quote are left uncosted, never given a made-up price."""
    t = tw.load(db)
    out = []
    for ref, o in sorted(t.orders.items(), key=lambda x: x[1].due_date):
        pcode = t.order_product.get(ref)
        prod = t.products.get(pcode)
        lines = t.bom.get(pcode, [])
        base = {"orderNo": ref, "customer": o.customer, "sector": o.sector, "productCode": pcode,
                "productName": prod.name if prod else None, "quantity": o.quantity, "orderValue": o.value,
                "dueDate": o.due_date.isoformat(), "status": o.status}
        if not prod or not lines:
            out.append({**base, "hasBom": False, "estimatedMaterialCost": 0.0, "estimatedMargin": 0.0, "marginPct": 0.0,
                        "flag": "No recipe (BOM) on record: cost unknown", "breakdown": []})
            continue
        breakdown, per_unit, missing = [], 0.0, []
        for mcode, q in lines:
            mat = t.materials[mcode]
            rate = t.primary_price(mcode)
            if rate is None:
                missing.append(mat.name)
            cost = q * rate if rate is not None else None
            per_unit += cost or 0.0
            breakdown.append({"materialCode": mcode, "materialName": mat.name, "qtyPerUnit": q,
                              "ratePerKg": rate, "lineCost": round(cost, 2) if cost is not None else None})
        mat_cost = per_unit * o.quantity
        margin = (o.value or 0) - mat_cost
        pct = round(margin / o.value * 100.0, 1) if o.value else 0.0
        flag = ("No price on record for " + ", ".join(missing)) if missing else ("Healthy" if pct >= 25 else "Low Margin")
        out.append({**base, "hasBom": True, "estimatedMaterialCost": round(mat_cost, 2),
                    "estimatedMargin": round(margin, 2), "marginPct": pct, "flag": flag, "breakdown": breakdown})
    return out


def price_risk_on_open_orders(db: Session) -> list[dict]:
    """Extra material cost on open orders if a forecast price rise in an active alert applies."""
    out = []
    for i in db.scalars(select(m.Impact).where(m.Impact.status != "resolved", m.Impact.scenario.is_(False))):
        a = i.data["analysis"]
        if a.get("later_price") is None or a.get("current_price") is None:
            continue
        rise = a["later_price"] - a["current_price"]
        qty = a.get("gap_qty") or 0
        if rise > 0 and qty > 0:
            out.append({"material": a["material_name"], "rise_per_unit": rise, "unit": a["unit"],
                        "quantity": qty, "extra_cost": round(rise * qty, 2), "effective": a.get("price_effective")})
    return out


def insights(db: Session, fy: str | None = None) -> list[dict]:
    d = dashboard(db, fy)
    act, pipe = d["actual"], d["estimatedPipeline"]
    out = []
    if act["verifiedInvoicesCount"] == 0:
        return [{"type": "info", "title": "No invoices imported yet",
                 "detail": "Import your sales invoices and expenses in My business to see profit and loss.", "tag": "Setup"}]
    if act["grossMargin"] >= 25:
        out.append({"type": "positive", "title": "Healthy gross margin",
                    "detail": f"FY {d['fy']} gross margin is {act['grossMargin']}%; estimated net profit after tax is "
                              f"{inr(act['netProfit'])} ({act['netMargin']}% of turnover).", "tag": "Profitability"})
    else:
        out.append({"type": "warning", "title": "Thin gross margin",
                    "detail": f"FY {d['fy']} gross margin is {act['grossMargin']}%, below 25%.", "tag": "Profitability"})
    if act["receivables"] > 0:
        out.append({"type": "warning", "title": "Money still to collect",
                    "detail": f"{inr(act['receivables'])} of invoices (with GST) are not paid yet.", "tag": "Receivables"})
    out.append({"type": "info", "title": "Open order pipeline",
                "detail": f"{inr(pipe['potentialRevenue'])} across {pipe['openOrderCount']} open orders. "
                          "Not counted as turnover until invoiced.", "tag": "Pipeline"})
    for r in price_risk_on_open_orders(db):
        out.append({"type": "risk", "title": f"{r['material']} price rise eats into margin",
                    "detail": f"Buying the {r['quantity']:,.0f} {r['unit']} still needed after the forecast rise of "
                              f"₹{r['rise_per_unit']:g}/{r['unit']} would cost about {inr(r['extra_cost'])} more (forecast).",
                    "tag": "Margin risk"})
    orders = order_profitability(db)
    low = [o for o in orders if o["hasBom"] and o["status"] == "open" and o["marginPct"] < 25 and "No price" not in o["flag"]]
    if low:
        out.append({"type": "warning", "title": "Open orders below 25% material margin",
                    "detail": ", ".join(f"{o['orderNo']} ({o['marginPct']}%)" for o in low), "tag": "Margin"})
    if pipe["unpricedMaterials"]:
        out.append({"type": "warning", "title": "Stock without a price",
                    "detail": f"No supplier quote for {', '.join(pipe['unpricedMaterials'])}, so it is left out of stock value.",
                    "tag": "Data gap"})
    return out


def summary_lines(db: Session) -> list[str]:
    """Plain facts for Ask ClearView's overview."""
    d = dashboard(db)
    act = d["actual"]
    if act["verifiedInvoicesCount"] == 0:
        return []
    return [
        f"Finance, FY {d['fy']} so far (from imported invoices and expenses): net turnover {inr(act['annualTurnover'])}, "
        f"gross margin {act['grossMargin']}%, estimated net profit after tax {inr(act['netProfit'])} ({act['netMargin']}%)",
        f"Cash received minus cash paid this year: {inr(act['netCashFlow'])}; still to collect from customers: {inr(act['receivables'])}",
    ]
