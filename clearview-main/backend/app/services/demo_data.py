"""Synthetic demo business (OTH-9): Shakti Polypack Pvt. Ltd., a fictional
made-to-order polymer packaging maker in Cuttack, Odisha.

All names and figures are invented for the hackathon demo. Dates are relative
to 'today' so the story stays current whenever the demo is run.

The records are delivered as one messy Excel workbook, the way an owner would
export them, and go through the normal import pipeline (mapping, validation,
preview, commit). A few rows are deliberately bad to show validation.
"""
from __future__ import annotations

import io
from datetime import date, timedelta

from openpyxl import Workbook
from openpyxl.styles import Font

DEMO_FACTS = {
    "owner_name": "Rakesh",
    "business_name": "Shakti Polypack Pvt. Ltd.",
    "sector": "manufacturing",
    "subtype": "plastic_packaging",
    "products": ["HDPE pharma bottles", "HDPE jerry cans", "Laminated food pouches", "PP containers", "PP caps"],
    "location": {"city": "Cuttack", "state": "Odisha"},
    "materials": ["HDPE", "LDPE", "PP", "Masterbatch", "Printing ink", "Lamination adhesive"],
    "main_suppliers": ["Gujarat Polychem Traders", "Eastern Polymers Depot", "Vizag Petro Supplies"],
    "customer_sectors": ["food", "pharma", "fmcg"],
    "cash_for_purchases": 500000,
}


def _d(today: date, offset: int) -> date:
    return today + timedelta(days=offset)


def sheets(today: date) -> dict[str, list[list]]:
    T = lambda n: _d(today, n)  # noqa: E731
    return {
        "Stock Register": [
            ["Item Code", "Item Description", "Type", "UoM", "Closing Stock", "Godown", "As On"],
            ["HDPE-01", "HDPE Resin (Blow Moulding Grade)", "Polymer", "kg", 9000, "Main Plant - Jagatpur", T(0)],
            ["LDPE-01", "LDPE Film Grade", "Polymer", "kg", 6400, "Main Plant - Jagatpur", T(0)],
            ["PP-01", "PP Homopolymer (Injection Grade)", "Polymer", "kg", 7200, "Main Plant - Jagatpur", T(0)],
            ["MB-W", "White Masterbatch", "Additive", "kg", 380, "Main Plant - Jagatpur", T(0)],
            ["INK-01", "Flexo Printing Ink", "Consumable", "kg", 210, "Main Plant - Jagatpur", T(0)],
            ["ADH-01", "Lamination Adhesive", "Consumable", "kg", 300, "Main Plant - Jagatpur", T(0)],
            ["PET-01", "PET Preform Resin", "Polymer", "kg", -150, "Main Plant - Jagatpur", T(0)],  # bad: negative
        ],
        "Vendors": [
            ["Vendor Code", "Vendor Name", "City", "State", "Usual Lead Time (days)", "Supplies"],
            ["SUP-01", "Gujarat Polychem Traders", "Hazira, Surat", "Gujarat", 6, "HDPE-01; LDPE-01"],
            ["SUP-02", "Eastern Polymers Depot", "Haldia", "West Bengal", 4, "HDPE-01; PP-01"],
            ["SUP-03", "Central India Resins", "Nagpur", "Maharashtra", 7, "HDPE-01; LDPE-01"],
            ["SUP-04", "Kalinga Colour & Chem", "Bhubaneswar", "Odisha", 2, "MB-W; INK-01; ADH-01"],
            ["SUP-05", "Vizag Petro Supplies", "Visakhapatnam", "Andhra Pradesh", 3, "PP-01"],
            ["SUP-02", "Eastern Polymer Depot (old entry)", "Haldia", "West Bengal", 5, "HDPE-01"],  # bad: duplicate
        ],
        "Rate Quotes": [
            ["Vendor Code", "Item Code", "Rate (Rs/kg)", "Lead Time", "MOQ (kg)", "Monthly Capacity (kg)", "Quote Date", "Regular Supplier?"],
            ["SUP-01", "HDPE-01", 112, 6, 1000, 20000, T(-12), "Yes"],
            ["SUP-02", "HDPE-01", 116, 4, 500, 5000, T(-9), "No"],
            ["SUP-03", "HDPE-01", 114, 7, 1000, 2000, T(-15), "No"],
            ["SUP-01", "LDPE-01", 118, 6, 1000, 15000, T(-12), "Yes"],
            ["SUP-03", "LDPE-01", 121, 7, 1000, 3000, T(-15), "No"],
            ["SUP-05", "PP-01", 104, 3, 1000, 12000, T(-6), "Yes"],
            ["SUP-02", "PP-01", 107, 4, 500, 5000, T(-9), "No"],
            ["SUP-04", "MB-W", 260, 2, 25, 500, T(-20), "Yes"],
            ["SUP-04", "INK-01", 340, 2, 20, 300, T(-20), "Yes"],
            ["SUP-04", "ADH-01", 290, 2, 20, 400, T(-20), "Yes"],
        ],
        "BOM": [
            ["Product Code", "Product", "Sold Per", "Rate per Unit (Rs)", "Material Code", "Qty per Unit"],
            ["P-HB100", "HDPE Pharma Bottle 100 ml", "1000 pcs", 2400, "HDPE-01", 12],
            ["P-HB100", "HDPE Pharma Bottle 100 ml", "1000 pcs", 2400, "MB-W", 0.3],
            ["P-JC5L", "HDPE Jerry Can 5 L", "1000 pcs", 40000, "HDPE-01", 250],
            ["P-JC5L", "HDPE Jerry Can 5 L", "1000 pcs", 40000, "MB-W", 2],
            ["P-FP1K", "Laminated Food Pouch 1 kg", "1000 pcs", 4500, "LDPE-01", 6],
            ["P-FP1K", "Laminated Food Pouch 1 kg", "1000 pcs", 4500, "INK-01", 0.4],
            ["P-FP1K", "Laminated Food Pouch 1 kg", "1000 pcs", 4500, "ADH-01", 0.5],
            ["P-PC500", "PP Container 500 ml", "1000 pcs", 5200, "PP-01", 22],
            ["P-CAP28", "PP Cap 28 mm", "1000 pcs", 600, "PP-01", 2.2],
        ],
        "Sales Orders": [
            ["SO No", "Customer", "Segment", "Product Code", "Qty (1000 pcs)", "Delivery Due", "Order Value (Rs)", "Status"],
            ["SO-2411", "PharmaCare Labs", "Pharma", "P-HB100", 250, T(8), 600000, "Open"],
            ["SO-2412", "Coastal Agro Chemicals", "FMCG", "P-JC5L", 14, T(14), 560000, "Open"],
            ["SO-2413", "Utkal Edible Oils", "Food", "P-JC5L", 12, T(19), 480000, "Open"],
            ["SO-2420", "MediLife Pharma", "Pharma", "P-HB100", 250, T(25), 600000, "Open"],
            ["SO-2415", "FreshDairy Foods", "Food", "P-FP1K", 120, T(12), 540000, "Open"],
            ["SO-2419", "SnackWell Foods", "Food", "P-FP1K", 150, T(20), 675000, "Open"],
            ["SO-2416", "HomeKart Retail", "FMCG", "P-PC500", 100, T(11), 520000, "Open"],
            ["SO-2418", "HomeKart Retail", "FMCG", "P-CAP28", 800, T(18), 480000, "Open"],
            ["SO-2421", "Sunrise Snacks", "Food", "P-XX9", 50, T(30), 100000, "Open"],  # bad: unknown product
        ],
        "Production Plan": [
            ["Plan No", "Product Code", "Line", "Qty (1000 pcs)", "Start", "End", "Against SO"],
            ["PL-01", "P-HB100", "Blow Moulding 1", 250, T(0), T(5), "SO-2411"],
            ["PL-02", "P-JC5L", "Blow Moulding 2", 14, T(6), T(12), "SO-2412"],
            ["PL-03", "P-JC5L", "Blow Moulding 2", 12, T(13), T(18), "SO-2413"],
            ["PL-04", "P-HB100", "Blow Moulding 1", 250, T(19), T(24), "SO-2420"],
            ["PL-05", "P-FP1K", "Lamination & Pouching", 120, T(2), T(9), "SO-2415"],
            ["PL-06", "P-FP1K", "Lamination & Pouching", 150, T(12), T(18), "SO-2419"],
            ["PL-07", "P-PC500", "Injection Moulding 1", 100, T(1), T(8), "SO-2416"],
            ["PL-08", "P-CAP28", "Injection Moulding 2", 800, T(5), T(15), "SO-2418"],
        ],
        "Incoming POs": [
            ["PO No", "Vendor Code", "Item Code", "Qty (MT)", "Expected On", "Status"],
            ["PO-781", "SUP-01", "HDPE-01", 6, T(5), "Confirmed"],
            ["PO-784", "SUP-05", "PP-01", 4, T(3), "Confirmed"],
            ["PO-786", "SUP-04", "MB-W", 0.2, T(2), "Confirmed"],
        ],
    }


def _months_back(today: date, k: int, day: int) -> date:
    """`day` of the month that is `k` months before today's month, never after today."""
    y, mth = today.year, today.month - k
    while mth <= 0:
        y, mth = y - 1, mth + 12
    d = date(y, mth, min(day, 28))
    return min(d, today - timedelta(days=1)) if k == 0 else d


def finance_sheets(today: date) -> dict[str, list[list]]:
    """The team's demo ledger (Shakti Polypack), dated in the months up to today.

    Invoices are paid about two weeks after billing; the latest one is still unpaid,
    which shows up as a receivable."""
    M = lambda k, d: _months_back(today, k, d)  # noqa: E731
    paid = lambda k, d, after: min(M(k, d) + timedelta(days=after), today)  # noqa: E731
    inv = [
        # (months back, day, invoice, customer, product, description, qty, rate, discount, notes)
        (7, 18, "INV-001", "PharmaCare Labs", "P-HB100", "HDPE Pharma Bottle 100 ml (100k pcs)", 100, 2400, 0, "Delivered against PO-PC-441"),
        (6, 12, "INV-002", "Coastal Agro Chemicals", "P-JC5L", "HDPE Jerry Can 5 L (15k pcs)", 15, 40000, 12000, "Prompt payment discount 2%"),
        (5, 25, "INV-003", "Utkal Edible Oils", "P-JC5L", "HDPE Jerry Can 5 L (20k pcs)", 20, 40000, 16000, "Direct dispatch to Paradeep depot"),
        (4, 19, "INV-004", "MediLife Pharma", "P-HB100", "HDPE Pharma Bottle 100 ml (150k pcs)", 150, 2400, 0, "Repeat pharma grade order"),
        (3, 14, "INV-005", "FreshDairy Foods", "P-FP1K", "Laminated Food Pouch 1 kg (100k pcs)", 100, 4500, 9000, "High barrier pouches for dairy"),
        (2, 22, "INV-006", "SnackWell Foods", "P-FP1K", "Laminated Food Pouch 1 kg (120k pcs)", 120, 4500, 10800, "Pre-festive retail batch"),
        (1, 18, "INV-007", "HomeKart Retail", "P-PC500", "PP Container 500 ml (100k pcs)", 100, 5200, 10400, "FMCG containers dispatch"),
        (0, 10, "INV-008", "HomeKart Retail", "P-CAP28", "PP Cap 28 mm (1500k pcs)", 1500, 600, 6000, "High volume cap run"),
    ]
    sales = [["Invoice No", "Invoice Date", "Customer", "Product Code", "Description", "Qty (1000 pcs)",
              "Rate per Unit (Rs)", "Gross Amount (Rs)", "Discount (Rs)", "Net Amount (Rs)", "GST (Rs)",
              "Payment Status", "Payment Date", "Remarks"]]
    for i, (k, d, no, cust, prod, desc, q, rate, disc, note) in enumerate(inv):
        gross = q * rate
        net = gross - disc
        last = i == len(inv) - 1
        sales.append([no, M(k, d), cust, prod, desc, q, rate, gross, disc, net, round(net * 0.18),
                      "Pending" if last else "Paid", None if last else paid(k, d, 14), note])

    exp = [
        # (months back, day, id, category, type, vendor code, vendor, description, amount, gst, notes)
        (7, 5, "EXP-001", "Raw Materials", "COGS", "SUP-01", "Gujarat Polychem Traders", "HDPE Resin Blow Moulding Grade (10 MT)", 1120000, 201600, "Raw material purchase"),
        (7, 10, "EXP-002", "Direct Labour", "COGS", None, "Plant Payroll", "Blow moulding line operators and helpers", 120000, 0, "Wages for 14 shop-floor staff"),
        (7, 12, "EXP-003", "Electricity", "Operating", None, "State power utility (HT tariff)", "Industrial high-tension power bill", 68000, 0, "Grid electricity, Jagatpur plant"),
        (6, 8, "EXP-004", "Raw Materials", "COGS", "SUP-05", "Vizag Petro Supplies", "PP Homopolymer Injection Grade (5 MT)", 520000, 93600, "Advance purchase for HomeKart run"),
        (6, 15, "EXP-005", "Factory Rent", "Operating", None, "Jagatpur Industrial Estate", "Factory shed lease rental", 45000, 8100, "Monthly lease"),
        (5, 10, "EXP-006", "Direct Labour", "COGS", None, "Plant Payroll", "Extrusion and pouching operators", 125000, 0, "Wages including overtime"),
        (4, 4, "EXP-007", "Packaging", "COGS", "SUP-PKG", "Coastal Corrugators", "Corrugated boxes, strapping tape, shrink film", 86000, 15480, "Packing consumables"),
        (4, 15, "EXP-008", "Maintenance", "Operating", "SUP-MNT", "Jagatpur Engineering Works", "Blow moulding Line 1 overhaul", 52000, 9360, "Preventive maintenance"),
        (3, 10, "EXP-009", "Freight", "Operating", "LOG-01", "Express Cargo Carriers", "Outbound freight to Cuttack and Bhubaneswar", 95000, 4750, "Customer deliveries"),
        (2, 5, "EXP-010", "Raw Materials", "COGS", "SUP-04", "Kalinga Colour & Chem", "White masterbatch (350 kg) and flexo inks (200 kg)", 90000, 16200, "Additives"),
        (2, 12, "EXP-011", "Electricity", "Operating", None, "State power utility (HT tariff)", "Industrial high-tension power bill", 74000, 0, "Peak load for festive build"),
        (1, 15, "EXP-012", "Admin", "Operating", None, "Office Administration", "Compliance, software and audit fees", 42000, 0, "Pollution board and inspectorate fees"),
    ]
    expenses = [["Voucher No", "Date", "Expense Head", "Type", "Vendor Code", "Paid To", "Narration",
                 "Amount (Rs)", "GST (Rs)", "Payment Status", "Paid On", "Remarks"]]
    for (k, d, eid, cat, typ, vcode, vendor, desc, amt, gst, note) in exp:
        expenses.append([eid, M(k, d), cat, typ, vcode, vendor, desc, amt, gst, "Paid", paid(k, d, 15), note])
    # One bad row to show validation: "Capex" is neither COGS nor Operating.
    expenses.append(["EXP-013", M(1, 20), "Machinery", "Capex", None, "Toolroom Supplies", "New mould set", 210000, 37800, "Paid", M(1, 25), "Not an expense type ClearView knows"])
    return {"Sales Invoices": sales, "Expenses": expenses}


def workbook_bytes(today: date, include: tuple[str, ...] | None = None) -> bytes:
    wb = Workbook()
    wb.remove(wb.active)
    all_sheets = {**sheets(today), **finance_sheets(today)}
    for name, rows in all_sheets.items():
        if include and name not in include:
            continue
        ws = wb.create_sheet(name)
        for row in rows:
            ws.append(row)
        for cell in ws[1]:
            cell.font = Font(bold=True)
        for col in ws.columns:
            width = max(len(str(c.value)) if c.value is not None else 0 for c in col)
            ws.column_dimensions[col[0].column_letter].width = min(max(width + 2, 10), 40)
            for c in col:
                if isinstance(c.value, date):
                    c.number_format = "DD-MM-YYYY"
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


# Owner choices the demo pipeline confirms on the mapping screen.
DEMO_SHEET_OPTIONS = {
    "Incoming POs": {"quantity_unit": "tonne"},
}

# One earlier decision so the decision history and preference learning have context.
PAST_DECISION = {
    "title": "PP price rise before Diwali: buy early from regular supplier",
    "option_type": "buy_now",
    "choice": "accept",
    "reason": "Did not want to risk the HomeKart order.",
    "expected_outcome": "No stock-out of PP; avoid the expected price rise.",
    "actual_outcome": "No stock-out. Paid the old price on 5,000 kg.",
    "days_ago": 48,
}
