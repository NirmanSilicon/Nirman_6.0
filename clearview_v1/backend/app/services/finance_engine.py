"""Finance Calculation Engine & Ledger Management for ClearView (Shakti Polypack demo)."""
from __future__ import annotations

from datetime import date, datetime
from sqlalchemy import select, func, delete
from sqlalchemy.orm import Session

from .. import models as m


def ensure_seed_data(db: Session) -> None:
    """Seeds the 8 realized revenue invoices and 12 expense records if empty."""
    rev_count = db.scalar(select(func.count(m.RevenueTransaction.id)))
    if rev_count == 0:
        seed_revenue = [
            m.RevenueTransaction(
                invoice_no="INV-2026-001", date=date(2026, 4, 18), customer="PharmaCare Labs",
                product_code="P-HB100", description="HDPE Pharma Bottle 100 ml (100k pcs)",
                quantity=100.0, unit_price=2400.0, gross_amount=240000.0, discount=0.0,
                net_amount=240000.0, gst_collected=43200.0, payment_status="Paid",
                payment_date=date(2026, 5, 2), notes="Delivered against PO-PC-441"
            ),
            m.RevenueTransaction(
                invoice_no="INV-2026-002", date=date(2026, 5, 12), customer="Coastal Agro Chemicals",
                product_code="P-JC5L", description="HDPE Jerry Can 5 L (15k pcs)",
                quantity=15.0, unit_price=20000.0, gross_amount=300000.0, discount=6000.0,
                net_amount=294000.0, gst_collected=52920.0, payment_status="Paid",
                payment_date=date(2026, 5, 28), notes="Prompt payment discount 2% applied"
            ),
            m.RevenueTransaction(
                invoice_no="INV-2026-003", date=date(2026, 6, 25), customer="Utkal Edible Oils",
                product_code="P-JC5L", description="HDPE Jerry Can 5 L (20k pcs)",
                quantity=20.0, unit_price=20000.0, gross_amount=400000.0, discount=8000.0,
                net_amount=392000.0, gst_collected=70560.0, payment_status="Paid",
                payment_date=date(2026, 7, 10), notes="Direct dispatch to Paradeep depot"
            ),
            m.RevenueTransaction(
                invoice_no="INV-2026-004", date=date(2026, 7, 19), customer="MediLife Pharma",
                product_code="P-HB100", description="HDPE Pharma Bottle 100 ml (150k pcs)",
                quantity=150.0, unit_price=2400.0, gross_amount=360000.0, discount=0.0,
                net_amount=360000.0, gst_collected=64800.0, payment_status="Paid",
                payment_date=date(2026, 8, 4), notes="Repeat pharma grade order"
            ),
            m.RevenueTransaction(
                invoice_no="INV-2026-005", date=date(2026, 8, 14), customer="FreshDairy Foods",
                product_code="P-FP1K", description="Laminated Food Pouch 1 kg (100k pcs)",
                quantity=100.0, unit_price=4500.0, gross_amount=450000.0, discount=9000.0,
                net_amount=441000.0, gst_collected=79380.0, payment_status="Paid",
                payment_date=date(2026, 9, 1), notes="High barrier pouches for dairy"
            ),
            m.RevenueTransaction(
                invoice_no="INV-2026-006", date=date(2026, 9, 22), customer="SnackWell Foods",
                product_code="P-FP1K", description="Laminated Food Pouch 1 kg (120k pcs)",
                quantity=120.0, unit_price=4500.0, gross_amount=540000.0, discount=10800.0,
                net_amount=529200.0, gst_collected=95256.0, payment_status="Paid",
                payment_date=date(2026, 10, 8), notes="Pre-Diwali retail supply batch"
            ),
            m.RevenueTransaction(
                invoice_no="INV-2026-007", date=date(2026, 10, 18), customer="HomeKart Retail",
                product_code="P-PC500", description="PP Container 500 ml (100k pcs)",
                quantity=100.0, unit_price=5200.0, gross_amount=520000.0, discount=10400.0,
                net_amount=509600.0, gst_collected=91728.0, payment_status="Paid",
                payment_date=date(2026, 11, 3), notes="FMCG containers dispatch"
            ),
            m.RevenueTransaction(
                invoice_no="INV-2026-008", date=date(2026, 11, 10), customer="HomeKart Retail",
                product_code="P-CAP28", description="PP Cap 28 mm (1500k pcs)",
                quantity=1500.0, unit_price=600.0, gross_amount=900000.0, discount=6000.0,
                net_amount=894000.0, gst_collected=160920.0, payment_status="Paid",
                payment_date=date(2026, 11, 24), notes="High volume cap run for festive season"
            ),
        ]
        db.add_all(seed_revenue)
        db.commit()

    exp_count = db.scalar(select(func.count(m.ExpenseRecord.id)))
    if exp_count == 0:
        seed_expenses = [
            m.ExpenseRecord(
                expense_id="EXP-2026-001", date=date(2026, 4, 5), category="Raw Materials",
                classification="COGS", vendor_code="SUP-01", vendor_name="Gujarat Polychem Traders",
                description="HDPE Resin Blow Moulding Grade (10 MT)", amount=1120000.0,
                gst_paid=201600.0, payment_status="Paid", payment_date=date(2026, 4, 25),
                notes="PO-742 raw material procurement"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-002", date=date(2026, 4, 10), category="Direct Labour",
                classification="COGS", vendor_code=None, vendor_name="Plant Payroll",
                description="Blow moulding line operators & helpers - April", amount=120000.0,
                gst_paid=0.0, payment_status="Paid", payment_date=date(2026, 4, 30),
                notes="Direct wages for 14 shopfloor technicians"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-003", date=date(2026, 4, 12), category="Electricity",
                classification="Operating", vendor_code=None, vendor_name="CESU Odisha",
                description="Industrial High Tension Power Tariff - April", amount=68000.0,
                gst_paid=0.0, payment_status="Paid", payment_date=date(2026, 4, 28),
                notes="Grid electricity bill for Jagatpur Plant"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-004", date=date(2026, 5, 8), category="Raw Materials",
                classification="COGS", vendor_code="SUP-05", vendor_name="Vizag Petro Supplies",
                description="PP Homopolymer Injection Grade (5 MT)", amount=520000.0,
                gst_paid=93600.0, payment_status="Paid", payment_date=date(2026, 5, 22),
                notes="Advance purchase for HomeKart container run"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-005", date=date(2026, 5, 15), category="Factory Rent",
                classification="Operating", vendor_code=None, vendor_name="Jagatpur Industrial Estate",
                description="Factory shed lease rental - May", amount=45000.0,
                gst_paid=8100.0, payment_status="Paid", payment_date=date(2026, 5, 20),
                notes="Monthly lease payment for manufacturing sheds"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-006", date=date(2026, 6, 10), category="Direct Labour",
                classification="COGS", vendor_code=None, vendor_name="Plant Payroll",
                description="Extrusion & pouching operators - June", amount=125000.0,
                gst_paid=0.0, payment_status="Paid", payment_date=date(2026, 6, 30),
                notes="Monthly wages including overtime"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-007", date=date(2026, 7, 4), category="Packaging",
                classification="COGS", vendor_code="SUP-PKG", vendor_name="Coastal Corrugators",
                description="Corrugated boxes, strapping tape, shrink film", amount=86000.0,
                gst_paid=15480.0, payment_status="Paid", payment_date=date(2026, 7, 18),
                notes="Primary and secondary packing consumables"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-008", date=date(2026, 7, 15), category="Maintenance",
                classification="Operating", vendor_code="SUP-MNT", vendor_name="Jagatpur Engineering Works",
                description="Blow moulding Line 1 overhaul & heater band replacement", amount=52000.0,
                gst_paid=9360.0, payment_status="Paid", payment_date=date(2026, 7, 25),
                notes="Preventive extruder maintenance and calibration"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-009", date=date(2026, 8, 10), category="Freight",
                classification="Operating", vendor_code="LOG-01", vendor_name="Express Cargo Carriers",
                description="Finished goods outbound freight to Cuttack & Bhubaneswar", amount=95000.0,
                gst_paid=4750.0, payment_status="Paid", payment_date=date(2026, 8, 25),
                notes="Customer deliveries for August dispatch schedule"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-010", date=date(2026, 9, 5), category="Raw Materials",
                classification="COGS", vendor_code="SUP-04", vendor_name="Kalinga Colour & Chem",
                description="White Masterbatch MB-W (350 kg) & Flexo Inks (200 kg)", amount=90000.0,
                gst_paid=16200.0, payment_status="Paid", payment_date=date(2026, 9, 20),
                notes="Additives for lamination and printing lines"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-011", date=date(2026, 9, 12), category="Electricity",
                classification="Operating", vendor_code=None, vendor_name="CESU Odisha",
                description="Industrial High Tension Power Tariff - September", amount=74000.0,
                gst_paid=0.0, payment_status="Paid", payment_date=date(2026, 9, 28),
                notes="Peak power consumption for festive inventory build"
            ),
            m.ExpenseRecord(
                expense_id="EXP-2026-012", date=date(2026, 10, 15), category="Admin",
                classification="Operating", vendor_code=None, vendor_name="Office Administration",
                description="Statutory factory compliance, software & audit fees", amount=42000.0,
                gst_paid=0.0, payment_status="Paid", payment_date=date(2026, 10, 31),
                notes="Pollution control board and factory inspectorate fees"
            ),
        ]
        db.add_all(seed_expenses)
        db.commit()


def get_dashboard_metrics(db: Session, fy: str = "2026-27") -> dict:
    ensure_seed_data(db)

    # 1. Actual realized financials
    rev_rows = list(db.scalars(select(m.RevenueTransaction)))
    exp_rows = list(db.scalars(select(m.ExpenseRecord)))

    gross_turnover = sum(r.gross_amount for r in rev_rows)
    total_discounts = sum(r.discount for r in rev_rows)
    annual_turnover = sum(r.net_amount for r in rev_rows)
    gst_collected = sum(r.gst_collected for r in rev_rows)

    cogs_expenses = sum(e.amount for e in exp_rows if e.classification == "COGS")
    operating_expenses = sum(e.amount for e in exp_rows if e.classification == "Operating")
    total_expenses = cogs_expenses + operating_expenses
    gst_paid = sum(e.gst_paid for e in exp_rows)

    gross_profit = annual_turnover - cogs_expenses
    gross_margin = (gross_profit / annual_turnover * 100.0) if annual_turnover > 0 else 0.0

    ebitda = annual_turnover - total_expenses
    ebitda_margin = (ebitda / annual_turnover * 100.0) if annual_turnover > 0 else 0.0

    # Indian MSME estimated 25% tax rate
    tax_rate = 0.25
    estimated_tax = (ebitda * tax_rate) if ebitda > 0 else 0.0
    net_profit = ebitda - estimated_tax
    net_margin = (net_profit / annual_turnover * 100.0) if annual_turnover > 0 else 0.0

    net_cash_flow = annual_turnover - total_expenses

    # 2. Pipeline / Open Orders (STRICTLY SEGREGATED FROM TURNOVER)
    open_orders = list(db.scalars(select(m.CustomerOrder).where(m.CustomerOrder.status.in_(["open", "Open", "pending", "Pending"]))))
    potential_pipeline_revenue = sum(o.value for o in open_orders)
    open_order_count = len(open_orders)

    # 3. Inventory valuation
    stock_items = list(db.scalars(select(m.StockItem)))
    quotes = list(db.scalars(select(m.Quote)))
    quote_map = {}
    for q in quotes:
        if q.material_id not in quote_map or q.is_primary:
            quote_map[q.material_id] = q.price

    inventory_valuation = 0.0
    negative_stock_count = 0
    for s in stock_items:
        if s.quantity < 0:
            negative_stock_count += 1
        rate = quote_map.get(s.material_id, 100.0)
        if s.quantity > 0:
            inventory_valuation += s.quantity * rate

    return {
        "fy": fy,
        "currency": "INR",
        "actual": {
            "grossTurnover": round(gross_turnover, 2),
            "discounts": round(total_discounts, 2),
            "annualTurnover": round(annual_turnover, 2),
            "gstCollected": round(gst_collected, 2),
            "cogs": round(cogs_expenses, 2),
            "operatingExpenses": round(operating_expenses, 2),
            "totalExpenses": round(total_expenses, 2),
            "gstPaid": round(gst_paid, 2),
            "grossProfit": round(gross_profit, 2),
            "grossMargin": round(gross_margin, 2),
            "ebitda": round(ebitda, 2),
            "ebitdaMargin": round(ebitda_margin, 2),
            "estimatedTax": round(estimated_tax, 2),
            "netProfit": round(net_profit, 2),
            "netMargin": round(net_margin, 2),
            "netCashFlow": round(net_cash_flow, 2),
            "verifiedInvoicesCount": len(rev_rows),
            "verifiedExpenseCount": len(exp_rows),
        },
        "estimatedPipeline": {
            "potentialRevenue": round(potential_pipeline_revenue, 2),
            "openOrderCount": open_order_count,
            "inventoryValuation": round(inventory_valuation, 2),
            "negativeStockFlags": negative_stock_count,
            "status": "Strictly segregated from recognized turnover",
        }
    }


def get_profit_and_loss(db: Session, fy: str = "2026-27") -> dict:
    ensure_seed_data(db)
    m_data = get_dashboard_metrics(db, fy)
    act = m_data["actual"]

    exp_rows = list(db.scalars(select(m.ExpenseRecord)))
    categories = {}
    for e in exp_rows:
        categories[e.category] = categories.get(e.category, 0.0) + e.amount

    return {
        "fy": fy,
        "reportingBasis": "Accrual / Statutory Financial Statement",
        "sections": [
            {
                "title": "Revenue from Operations",
                "items": [
                    {"label": "Gross Sales / Invoiced Turnover", "amount": act["grossTurnover"], "type": "credit"},
                    {"label": "Less: Trade Discounts & Rebates", "amount": -act["discounts"], "type": "debit"},
                    {"label": "Net Operational Turnover (Recognized)", "amount": act["annualTurnover"], "isTotal": True, "highlight": True},
                ]
            },
            {
                "title": "Cost of Goods Sold (COGS)",
                "items": [
                    {"label": "Raw Materials Consumed (Polymers, Additives)", "amount": categories.get("Raw Materials", 0.0)},
                    {"label": "Direct Factory Labour & Operator Wages", "amount": categories.get("Direct Labour", 0.0)},
                    {"label": "Packaging Materials & Secondary Packing", "amount": categories.get("Packaging", 0.0)},
                    {"label": "Total Cost of Goods Sold", "amount": act["cogs"], "isTotal": True},
                ]
            },
            {
                "title": "Gross Operational Profit",
                "items": [
                    {"label": "Gross Profit (Net Turnover - COGS)", "amount": act["grossProfit"], "isTotal": True, "highlight": True, "marginPct": act["grossMargin"]},
                ]
            },
            {
                "title": "Operating & Administrative Expenses",
                "items": [
                    {"label": "Factory Electricity & High Tension Power Tariff", "amount": categories.get("Electricity", 0.0)},
                    {"label": "Factory Shed Lease Rental", "amount": categories.get("Factory Rent", 0.0)},
                    {"label": "Plant Maintenance, Tooling & Extruder Overhaul", "amount": categories.get("Maintenance", 0.0)},
                    {"label": "Outbound Freight & Logistics", "amount": categories.get("Freight", 0.0)},
                    {"label": "Administrative & Compliance Overheads", "amount": categories.get("Admin", 0.0)},
                    {"label": "Total Operating Expenses", "amount": act["operatingExpenses"], "isTotal": True},
                ]
            },
            {
                "title": "Profitability & Tax Provision",
                "items": [
                    {"label": "Operating Profit / EBITDA", "amount": act["ebitda"], "isTotal": True, "marginPct": act["ebitdaMargin"]},
                    {"label": "Estimated Corporate Tax Provision (25%)", "amount": -act["estimatedTax"]},
                    {"label": "Net Profit After Tax (PAT)", "amount": act["netProfit"], "isTotal": True, "highlight": True, "marginPct": act["netMargin"]},
                ]
            }
        ]
    }


def get_monthly_performance(db: Session, fy: str = "2026-27") -> list[dict]:
    ensure_seed_data(db)
    rev_rows = list(db.scalars(select(m.RevenueTransaction)))
    exp_rows = list(db.scalars(select(m.ExpenseRecord)))

    months = [
        ("2026-04", "Apr 2026"), ("2026-05", "May 2026"), ("2026-06", "Jun 2026"),
        ("2026-07", "Jul 2026"), ("2026-08", "Aug 2026"), ("2026-09", "Sep 2026"),
        ("2026-10", "Oct 2026"), ("2026-11", "Nov 2026"), ("2026-12", "Dec 2026"),
        ("2027-01", "Jan 2027"), ("2027-02", "Feb 2027"), ("2027-03", "Mar 2027"),
    ]

    out = []
    for ym, label in months:
        m_rev = sum(r.net_amount for r in rev_rows if r.date.strftime("%Y-%m") == ym)
        m_cogs = sum(e.amount for e in exp_rows if e.classification == "COGS" and e.date.strftime("%Y-%m") == ym)
        m_opex = sum(e.amount for e in exp_rows if e.classification == "Operating" and e.date.strftime("%Y-%m") == ym)
        m_exp = m_cogs + m_opex
        m_profit = m_rev - m_exp
        margin = (m_profit / m_rev * 100.0) if m_rev > 0 else 0.0
        out.append({
            "month": ym,
            "label": label,
            "revenue": round(m_rev, 2),
            "cogs": round(m_cogs, 2),
            "operating": round(m_opex, 2),
            "totalExpenses": round(m_exp, 2),
            "netProfit": round(m_profit, 2),
            "marginPct": round(margin, 1)
        })
    return out


def get_expense_breakdown(db: Session) -> list[dict]:
    ensure_seed_data(db)
    exp_rows = list(db.scalars(select(m.ExpenseRecord)))
    cat_map = {}
    for e in exp_rows:
        if e.category not in cat_map:
            cat_map[e.category] = {"category": e.category, "classification": e.classification, "amount": 0.0, "count": 0}
        cat_map[e.category]["amount"] += e.amount
        cat_map[e.category]["count"] += 1

    total = sum(v["amount"] for v in cat_map.values())
    result = []
    for k, v in cat_map.items():
        pct = (v["amount"] / total * 100.0) if total > 0 else 0.0
        result.append({
            "category": k,
            "classification": v["classification"],
            "amount": round(v["amount"], 2),
            "count": v["count"],
            "percentage": round(pct, 1)
        })
    result.sort(key=lambda x: x["amount"], reverse=True)
    return result


def get_order_profitability(db: Session) -> list[dict]:
    orders = list(db.scalars(select(m.CustomerOrder)))
    products = {p.id: p for p in db.scalars(select(m.Product))}
    materials = {mat.id: mat for mat in db.scalars(select(m.Material))}
    boms = list(db.scalars(select(m.BomLine)))
    quotes = list(db.scalars(select(m.Quote)))

    # Best quote for material
    quote_price = {}
    for q in quotes:
        if q.material_id not in quote_price or q.is_primary:
            quote_price[q.material_id] = q.price

    # Map product to bom items
    prod_bom = {}
    for b in boms:
        if b.product_id not in prod_bom:
            prod_bom[b.product_id] = []
        prod_bom[b.product_id].append(b)

    results = []
    for o in orders:
        prod = products.get(o.product_id)
        bom_items = prod_bom.get(o.product_id, [])

        if not prod or not bom_items:
            results.append({
                "orderNo": o.ref,
                "customer": o.customer,
                "sector": o.sector,
                "productCode": prod.code if prod else "UNKNOWN (P-XX9)",
                "productName": prod.name if prod else "Unknown Product",
                "quantity": o.quantity,
                "orderValue": o.value,
                "dueDate": o.due_date.isoformat() if o.due_date else None,
                "status": o.status,
                "hasBom": False,
                "estimatedMaterialCost": 0.0,
                "estimatedMargin": 0.0,
                "marginPct": 0.0,
                "flag": "Missing BOM - Costing Incomplete",
                "breakdown": []
            })
            continue

        mat_cost_per_unit = 0.0
        breakdown = []
        for b in bom_items:
            mat = materials.get(b.material_id)
            rate = quote_price.get(b.material_id, 100.0)
            line_cost = b.qty_per_unit * rate
            mat_cost_per_unit += line_cost
            breakdown.append({
                "materialCode": mat.code if mat else "N/A",
                "materialName": mat.name if mat else "Raw Material",
                "qtyPerUnit": b.qty_per_unit,
                "ratePerKg": rate,
                "lineCost": round(line_cost, 2)
            })

        # Orders qty is in 1000 pcs units
        total_mat_cost = mat_cost_per_unit * o.quantity
        est_margin = o.value - total_mat_cost
        margin_pct = (est_margin / o.value * 100.0) if o.value > 0 else 0.0

        results.append({
            "orderNo": o.ref,
            "customer": o.customer,
            "sector": o.sector,
            "productCode": prod.code,
            "productName": prod.name,
            "quantity": o.quantity,
            "orderValue": o.value,
            "dueDate": o.due_date.isoformat() if o.due_date else None,
            "status": o.status,
            "hasBom": True,
            "estimatedMaterialCost": round(total_mat_cost, 2),
            "estimatedMargin": round(est_margin, 2),
            "marginPct": round(margin_pct, 1),
            "flag": "Healthy" if margin_pct >= 25 else "Low Margin",
            "breakdown": breakdown
        })

    return results


def get_insights(db: Session) -> list[dict]:
    metrics = get_dashboard_metrics(db)
    act = metrics["actual"]
    pipe = metrics["estimatedPipeline"]
    orders = get_order_profitability(db)

    missing_bom_orders = [o for o in orders if not o["hasBom"]]
    low_margin_orders = [o for o in orders if o["hasBom"] and o["marginPct"] < 25]

    insights = [
        {
            "type": "positive",
            "title": "Strong Realized Operating Margin",
            "detail": f"FY 2026-27 gross margin is healthy at {act['grossMargin']}% with net profit after tax of ₹{act['netProfit']/100000:.2f}L ({act['netMargin']}% net margin).",
            "tag": "Profitability"
        },
        {
            "type": "info",
            "title": "Healthy Commercial Pipeline",
            "detail": f"₹{pipe['potentialRevenue']/100000:.2f}L across {pipe['openOrderCount']} open customer orders awaiting production and dispatch. Note: Segregated from recognized revenue.",
            "tag": "Pipeline"
        }
    ]

    if missing_bom_orders:
        refs = ", ".join(o["orderNo"] for o in missing_bom_orders)
        insights.append({
            "type": "risk",
            "title": "Uncosted Order Detected (Missing BOM)",
            "detail": f"{refs} has unknown product without a registered BOM. Cannot compute manufacturing cost or quote variance.",
            "tag": "BOM Gap"
        })

    if low_margin_orders:
        refs = ", ".join(o["orderNo"] for o in low_margin_orders)
        insights.append({
            "type": "warning",
            "title": "Sub-25% Margin Orders",
            "detail": f"{refs} yield margins below the target threshold due to polymer input rates.",
            "tag": "Margin Alert"
        })

    return insights
