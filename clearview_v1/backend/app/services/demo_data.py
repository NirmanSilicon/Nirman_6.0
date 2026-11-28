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
            ["P-JC5L", "HDPE Jerry Can 5 L", "1000 pcs", 20000, "HDPE-01", 250],
            ["P-JC5L", "HDPE Jerry Can 5 L", "1000 pcs", 20000, "MB-W", 2],
            ["P-FP1K", "Laminated Food Pouch 1 kg", "1000 pcs", 4500, "LDPE-01", 6],
            ["P-FP1K", "Laminated Food Pouch 1 kg", "1000 pcs", 4500, "INK-01", 0.4],
            ["P-FP1K", "Laminated Food Pouch 1 kg", "1000 pcs", 4500, "ADH-01", 0.5],
            ["P-PC500", "PP Container 500 ml", "1000 pcs", 5200, "PP-01", 22],
            ["P-CAP28", "PP Cap 28 mm", "1000 pcs", 600, "PP-01", 2.2],
        ],
        "Sales Orders": [
            ["SO No", "Customer", "Segment", "Product Code", "Qty (1000 pcs)", "Delivery Due", "Order Value (Rs)", "Status"],
            ["SO-2411", "PharmaCare Labs", "Pharma", "P-HB100", 250, T(8), 600000, "Open"],
            ["SO-2412", "Coastal Agro Chemicals", "FMCG", "P-JC5L", 14, T(14), 280000, "Open"],
            ["SO-2413", "Utkal Edible Oils", "Food", "P-JC5L", 12, T(19), 240000, "Open"],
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


def workbook_bytes(today: date) -> bytes:
    wb = Workbook()
    wb.remove(wb.active)
    for name, rows in sheets(today).items():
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
