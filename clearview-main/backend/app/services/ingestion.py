"""File ingestion (feature 3.3, ING-1 to ING-13).

Flow: upload -> quarantine -> parse (allow-listed parsers only) -> suggest
mapping -> owner confirms mapping and units -> validate -> preview ->
owner approves -> one transaction commit -> twin updated.
"""
from __future__ import annotations

import csv
import difflib
import functools
import hashlib
import io
import json
import os
import re
from datetime import date, datetime, timedelta

from openpyxl import load_workbook
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..config import settings, today
from .vocab import canonical_material

ALLOWED_EXTENSIONS = {".csv", ".xlsx"}
ALLOWED_MIME = {
    ".csv": {"text/csv", "application/vnd.ms-excel", "text/plain", "application/octet-stream", ""},
    ".xlsx": {"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/octet-stream", ""},
}

# Import order matters: later categories reference codes from earlier ones.
ORDER = ["inventory", "suppliers", "quotes", "bom", "orders", "production_plan", "incoming", "revenue", "expenses"]

F = lambda name, req, typ, syn: {"name": name, "required": req, "type": typ, "synonyms": syn}  # noqa: E731

CATEGORIES: dict[str, dict] = {
    "inventory": {
        "sheet_words": ["stock", "inventory", "godown", "store"],
        "fields": [
            F("material_code", True, "str", ["item code", "material code", "code", "sku", "item id", "material id"]),
            F("material_name", True, "str", ["item description", "item name", "material", "material name", "description", "item"]),
            F("category", False, "str", ["type", "category", "material type", "group"]),
            F("unit", True, "str", ["uom", "unit", "units", "unit of measure"]),
            F("quantity", True, "num", ["closing stock", "stock", "qty", "quantity", "on hand", "balance", "stock qty"]),
            F("site", False, "str", ["godown", "warehouse", "site", "location", "store"]),
            F("as_of", False, "date", ["as on", "as of", "date", "stock date"]),
        ],
        "key": ["material_code", "site"],
    },
    "suppliers": {
        "sheet_words": ["vendor", "supplier", "party"],
        "fields": [
            F("supplier_code", True, "str", ["vendor code", "supplier code", "code", "vendor id", "supplier id"]),
            F("supplier_name", True, "str", ["vendor name", "supplier name", "name", "vendor", "supplier"]),
            F("city", False, "str", ["city", "town", "location"]),
            F("state", True, "str", ["state", "region"]),
            F("lead_time_days", False, "num", ["usual lead time days", "lead time", "lead time days", "delivery days"]),
            F("materials", False, "list", ["supplies", "materials", "items supplied", "material codes"]),
        ],
        "key": ["supplier_code"],
    },
    "quotes": {
        "sheet_words": ["quote", "rate", "price"],
        "fields": [
            F("supplier_code", True, "str", ["vendor code", "supplier code", "vendor", "supplier"]),
            F("material_code", True, "str", ["item code", "material code", "item", "material"]),
            F("price", True, "num", ["rate rs kg", "rate", "price", "price per kg", "rate per kg", "unit price"]),
            F("lead_time_days", False, "num", ["lead time", "lead time days", "delivery days"]),
            F("moq", False, "num", ["moq kg", "moq", "minimum order", "min order qty"]),
            F("monthly_capacity", False, "num", ["monthly capacity kg", "monthly capacity", "capacity"]),
            F("quote_date", False, "date", ["quote date", "date", "quoted on"]),
            F("is_primary", False, "bool", ["regular supplier", "primary", "preferred", "main supplier"]),
        ],
        "key": ["supplier_code", "material_code"],
    },
    "bom": {
        "sheet_words": ["bom", "recipe", "bill of material"],
        "fields": [
            F("product_code", True, "str", ["product code", "fg code", "sku"]),
            F("product_name", True, "str", ["product", "product name", "finished good"]),
            F("product_unit", False, "str", ["sold per", "unit", "uom", "sales unit"]),
            F("price", False, "num", ["rate per unit rs", "rate per unit", "price", "selling price", "rate"]),
            F("material_code", True, "str", ["material code", "rm code", "raw material code", "item code"]),
            F("qty_per_unit", True, "num", ["qty per unit", "quantity per unit", "consumption", "usage per unit"]),
        ],
        "key": ["product_code", "material_code"],
    },
    "orders": {
        "sheet_words": ["sales order", "orders", "order", "sales"],
        "fields": [
            F("order_ref", True, "str", ["so no", "order no", "order number", "so number", "order id"]),
            F("customer", True, "str", ["customer", "customer name", "party", "buyer"]),
            F("sector", False, "str", ["segment", "sector", "industry"]),
            F("product_code", True, "str", ["product code", "item code", "product"]),
            F("quantity", True, "num", ["qty 1000 pcs", "qty", "quantity", "order qty"]),
            F("due_date", True, "date", ["delivery due", "due date", "delivery date", "due"]),
            F("value", False, "num", ["order value rs", "order value", "value", "amount"]),
            F("status", False, "str", ["status"]),
        ],
        "key": ["order_ref"],
    },
    "production_plan": {
        "sheet_words": ["production", "plan", "schedule"],
        "fields": [
            F("plan_ref", True, "str", ["plan no", "plan id", "work order", "wo no"]),
            F("product_code", True, "str", ["product code", "item code", "product"]),
            F("line", False, "str", ["line", "machine", "production line"]),
            F("quantity", True, "num", ["qty 1000 pcs", "qty", "quantity", "planned qty"]),
            F("start_date", True, "date", ["start", "start date", "from"]),
            F("end_date", True, "date", ["end", "end date", "to", "finish"]),
            F("order_ref", False, "str", ["against so", "so no", "order no", "order ref"]),
        ],
        "key": ["plan_ref"],
    },
    "incoming": {
        "sheet_words": ["incoming", "purchase", "po"],
        "fields": [
            F("po_ref", True, "str", ["po no", "po number", "purchase order", "po"]),
            F("supplier_code", True, "str", ["vendor code", "supplier code", "vendor", "supplier"]),
            F("material_code", True, "str", ["item code", "material code", "item", "material"]),
            F("quantity", True, "num", ["qty mt", "qty", "quantity", "qty kg"]),
            F("expected_date", True, "date", ["expected on", "expected date", "eta", "delivery date", "due"]),
            F("status", False, "str", ["status"]),
        ],
        "key": ["po_ref"],
    },
    "revenue": {
        "sheet_words": ["invoice", "sales register", "revenue", "billing"],
        "fields": [
            F("invoice_no", True, "str", ["invoice no", "invoice number", "bill no", "inv no"]),
            F("date", True, "date", ["invoice date", "date", "bill date"]),
            F("customer", True, "str", ["customer", "party", "buyer", "billed to"]),
            F("product_code", False, "str", ["product code", "item code"]),
            F("description", False, "str", ["description", "particulars", "item"]),
            F("quantity", False, "num", ["qty 1000 pcs", "qty", "quantity"]),
            F("unit_price", False, "num", ["rate per unit rs", "rate", "unit price", "price"]),
            F("gross_amount", False, "num", ["gross amount rs", "gross amount", "gross", "taxable value"]),
            F("discount", False, "num", ["discount rs", "discount"]),
            F("net_amount", False, "num", ["net amount rs", "net amount", "net"]),
            F("gst_collected", False, "num", ["gst rs", "gst", "gst collected", "output gst"]),
            F("payment_status", False, "str", ["payment status", "status", "paid"]),
            F("payment_date", False, "date", ["payment date", "received on", "paid on"]),
            F("notes", False, "str", ["notes", "remarks"]),
        ],
        "key": ["invoice_no"],
    },
    "expenses": {
        "sheet_words": ["expense", "expenses", "purchase register", "costs"],
        "fields": [
            F("expense_id", True, "str", ["expense id", "voucher no", "voucher", "bill no", "expense no"]),
            F("date", True, "date", ["date", "voucher date", "bill date"]),
            F("category", True, "str", ["category", "head", "expense head", "ledger"]),
            F("classification", True, "str", ["type", "classification", "cogs or operating", "nature"]),
            F("vendor_code", False, "str", ["vendor code", "supplier code"]),
            F("vendor_name", True, "str", ["vendor", "vendor name", "paid to", "party"]),
            F("description", False, "str", ["description", "particulars", "narration"]),
            F("amount", True, "num", ["amount rs", "amount", "value"]),
            F("gst_paid", False, "num", ["gst rs", "gst", "gst paid", "input gst"]),
            F("payment_status", False, "str", ["payment status", "status"]),
            F("payment_date", False, "date", ["payment date", "paid on"]),
            F("notes", False, "str", ["notes", "remarks"]),
        ],
        "key": ["expense_id"],
    },
}


class IngestionError(Exception):
    """Plain-language problem with a file. `code` is translated in the UI."""

    def __init__(self, code: str, detail: str = ""):
        super().__init__(detail or code)
        self.code = code
        self.detail = detail


def _norm(s) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", str(s or "").lower())).strip()


def _cell(v):
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, str):
        return v.strip()
    return v


# --- Parsing ---------------------------------------------------------------------------

def check_upload(filename: str, content_type: str | None, size: int) -> str:
    ext = os.path.splitext(filename.lower())[1]
    if ext not in ALLOWED_EXTENSIONS:
        raise IngestionError("unsupported_type", ext or "none")
    if (content_type or "") not in ALLOWED_MIME[ext]:
        raise IngestionError("unsupported_type", content_type or "")
    if size > settings.upload_max_mb * 1024 * 1024:
        raise IngestionError("too_large", str(settings.upload_max_mb))
    if size == 0:
        raise IngestionError("empty_file")
    return ext


def parse_file(filename: str, data: bytes) -> list[dict]:
    """Allow-listed parsers only. Returns sheets of raw cell values."""
    ext = os.path.splitext(filename.lower())[1]
    sheets: list[dict] = []
    if ext == ".csv":
        try:
            text = data.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = data.decode("latin-1")
        rows = [r for r in csv.reader(io.StringIO(text)) if any(c.strip() for c in r)]
        sheets.append({"name": os.path.splitext(os.path.basename(filename))[0], "rows": rows})
    elif ext == ".xlsx":
        if data[:2] != b"PK":
            # Encrypted workbooks are OLE files, not zip files.
            raise IngestionError("password_or_corrupt")
        try:
            wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        except Exception as exc:  # noqa: BLE001
            raise IngestionError("password_or_corrupt", str(exc)[:200]) from exc
        for ws in wb.worksheets:
            rows = []
            for r in ws.iter_rows(values_only=True):
                vals = [_cell(v) for v in r]
                if any(v not in (None, "") for v in vals):
                    rows.append(vals)
            if rows:
                sheets.append({"name": ws.title, "rows": rows})
        wb.close()
    else:
        raise IngestionError("unsupported_type", ext)
    if not sheets:
        raise IngestionError("empty_file")

    out = []
    for s in sheets:
        header = [str(h).strip() if h is not None else "" for h in s["rows"][0]]
        body = [list(r) + [None] * (len(header) - len(r)) for r in s["rows"][1:]]
        body = [r[: len(header)] for r in body]
        out.append({
            "name": s["name"],
            "headers": header,
            "rows": body,
            "row_count": len(body),
            "column_types": [_guess_type([r[i] for r in body]) for i in range(len(header))],
        })
    return out


def _guess_type(values: list) -> str:
    vals = [v for v in values if v not in (None, "")]
    if not vals:
        return "empty"
    if all(isinstance(v, (int, float)) or _num(v) is not None for v in vals):
        return "number"
    if all(isinstance(v, str) and re.match(r"^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}$", v) for v in vals):
        return "date"
    return "text"


# --- Mapping suggestions ---------------------------------------------------------------

def _field_score(header: str, field: dict) -> float:
    return _score(_norm(header), tuple(field["synonyms"]) + (field["name"].replace("_", " "),))


@functools.lru_cache(maxsize=8192)
def _score(h: str, synonyms: tuple[str, ...]) -> float:
    if not h:
        return 0.0
    best = 0.0
    for syn in synonyms:
        if h == syn:
            return 1.0
        if re.search(rf"{re.escape(syn)}", h):
            best = max(best, 0.85)
        sm = difflib.SequenceMatcher(None, h, syn)
        if sm.real_quick_ratio() * 0.9 > best and sm.quick_ratio() * 0.9 > best:  # cheap upper bounds first
            best = max(best, sm.ratio() * 0.9)
    return best


def suggest_mapping(headers: list[str], category: str) -> dict:
    fields = CATEGORIES[category]["fields"]
    candidates = []
    for ci, h in enumerate(headers):
        for f in fields:
            s = _field_score(h, f)
            if s >= 0.6:
                candidates.append((s, ci, f["name"]))
    candidates.sort(reverse=True)
    used_cols, used_fields = set(), set()
    columns: dict[str, dict] = {}
    for s, ci, fname in candidates:
        if ci in used_cols or fname in used_fields:
            continue
        used_cols.add(ci)
        used_fields.add(fname)
        columns[headers[ci]] = {"field": fname, "confidence": "sure" if s >= 0.95 else "check"}
    for ci, h in enumerate(headers):
        if h not in columns:
            columns[h] = {"field": None, "confidence": "unmapped"}
    missing_required = [f["name"] for f in fields if f["required"] and f["name"] not in used_fields]
    return {"columns": columns, "missing_required": missing_required}


def guess_category(sheet: dict) -> tuple[str, float]:
    best, best_score = "inventory", -1.0
    name = _norm(sheet["name"])
    for cat, spec in CATEGORIES.items():
        req = [f for f in spec["fields"] if f["required"]]
        score = 0.0
        for f in req:
            score += max((_field_score(h, f) for h in sheet["headers"]), default=0)
        score /= max(len(req), 1)
        if any(w in name for w in spec["sheet_words"]):
            score += 0.5
        if score > best_score:
            best, best_score = cat, score
    return best, best_score


def _detect_date_format(values: list) -> str:
    strs = [v for v in values if isinstance(v, str) and re.match(r"^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}$", v)]
    if not strs:
        return "auto"
    if all(re.match(r"^\d{4}", s) for s in strs):
        return "YYYY-MM-DD"
    seconds = [int(re.split(r"[-/.]", s)[1]) for s in strs]
    if any(x > 12 for x in seconds):
        return "MM-DD-YYYY"
    return "DD-MM-YYYY"  # Indian default; the owner confirms it on the mapping screen


def default_options(sheet: dict, category: str, mapping: dict) -> dict:
    opts: dict = {"currency": "INR"}
    rev = {v["field"]: k for k, v in mapping["columns"].items() if v["field"]}
    date_cols = [rev[f["name"]] for f in CATEGORIES[category]["fields"] if f["type"] == "date" and f["name"] in rev]
    values = []
    for c in date_cols:
        idx = sheet["headers"].index(c)
        values += [r[idx] for r in sheet["rows"]]
    opts["date_format"] = _detect_date_format(values)
    if "quantity" in rev:
        h = _norm(rev["quantity"])
        opts["quantity_unit"] = "tonne" if re.search(r"\b(mt|ton|tonne|tonnes)\b", h) else (
            "kg" if re.search(r"\bkg\b", h) else "as_recorded")
    if category == "inventory":
        opts["kind"] = "snapshot"
        if "site" not in rev:
            opts["site"] = "Main Plant"
    return opts


def stage(db: Session, filename: str, content_type: str | None, data: bytes) -> m.ImportRecord:
    check_upload(filename, content_type, len(data))
    sheets = parse_file(filename, data)
    source_hash = hashlib.sha256(data).hexdigest()
    os.makedirs(settings.quarantine_dir, exist_ok=True)
    with open(os.path.join(settings.quarantine_dir, f"{source_hash}{os.path.splitext(filename)[1]}"), "wb") as fh:
        fh.write(data)

    mapping_sheets = []
    for s in sheets:
        cat, score = guess_category(s)
        mp = suggest_mapping(s["headers"], cat)
        mapping_sheets.append({
            "name": s["name"],
            "include": True,
            "category": cat,
            "category_confidence": "sure" if score >= 1.2 else "check",
            "columns": mp["columns"],
            "missing_required": mp["missing_required"],
            "options": default_options(s, cat, mp),
        })
    rec = m.ImportRecord(
        filename=os.path.basename(filename), source_hash=source_hash, status="staged",
        staged={"sheets": sheets}, mapping={"sheets": mapping_sheets}, mapping_version=1, report={},
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    log_security(db, "import_staged", f"{rec.filename} ({len(data)} bytes)")
    return rec


# --- Validation ------------------------------------------------------------------------

def _num(v) -> float | None:
    if v is None or v == "":
        return None
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = re.sub(r"(?i)(rs\.?|inr|₹|,|\s)", "", str(v))
    try:
        return float(s)
    except ValueError:
        return None


def _date(v, fmt: str) -> date | None:
    if v is None or v == "":
        return None
    if isinstance(v, date):
        return v
    s = str(v).strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", s):
        return date.fromisoformat(s)
    parts = re.split(r"[-/.]", s)
    if len(parts) != 3:
        return None
    try:
        a, b, c = (int(p) for p in parts)
        if fmt == "MM-DD-YYYY":
            return date(c if c > 99 else 2000 + c, a, b)
        if fmt == "YYYY-MM-DD":
            return date(a, b, c)
        return date(c if c > 99 else 2000 + c, b, a)
    except ValueError:
        return None


def _bool(v) -> bool:
    return str(v or "").strip().lower() in {"yes", "y", "true", "1", "primary", "regular", "haan", "हाँ"}


MASS_TO_KG = {"kg": 1.0, "tonne": 1000.0}


def validate(db: Session, rec: m.ImportRecord) -> dict:
    """Validate every included sheet. Returns and stores the preview report."""
    t = today()
    sheets = {s["name"]: s for s in rec.staged["sheets"]}
    msheets = sorted([s for s in rec.mapping["sheets"] if s.get("include")],
                     key=lambda s: ORDER.index(s["category"]))

    known = {
        "material": {x.code: x.unit for x in db.scalars(select(m.Material))},
        "supplier": set(db.scalars(select(m.Supplier.code))),
        "product": set(db.scalars(select(m.Product.code))),
        "order": set(db.scalars(select(m.CustomerOrder.ref))),
    }
    report_sheets = []
    for ms in msheets:
        sheet = sheets[ms["name"]]
        cat = ms["category"]
        spec = CATEGORIES[cat]
        opts = ms.get("options", {})
        col_for = {v["field"]: k for k, v in ms["columns"].items() if v.get("field")}
        idx = {f: sheet["headers"].index(c) for f, c in col_for.items() if c in sheet["headers"]}
        missing_fields = [f["name"] for f in spec["fields"] if f["required"] and f["name"] not in idx]
        accepted, rejected, warnings = [], [], []
        seen_keys = set()
        if missing_fields:
            report_sheets.append({
                "name": ms["name"], "category": cat, "accepted": 0, "rejected": [],
                "warnings": [], "preview": [], "blocking": {"code": "missing_required_columns", "fields": missing_fields},
                "total": sheet["row_count"],
            })
            continue
        for ri, raw in enumerate(sheet["rows"], start=2):  # row 1 is the header
            row, errs = {}, []
            for f in spec["fields"]:
                if f["name"] not in idx:
                    continue
                v = raw[idx[f["name"]]]
                if f["type"] == "num":
                    n = _num(v)
                    if v not in (None, "") and n is None:
                        errs.append({"field": f["name"], "code": "not_a_number", "value": str(v)})
                    row[f["name"]] = n
                elif f["type"] == "date":
                    d = _date(v, opts.get("date_format", "auto"))
                    if v not in (None, "") and d is None:
                        errs.append({"field": f["name"], "code": "bad_date", "value": str(v)})
                    row[f["name"]] = d
                elif f["type"] == "bool":
                    row[f["name"]] = _bool(v)
                elif f["type"] == "list":
                    row[f["name"]] = [p.strip() for p in re.split(r"[;,]", str(v or "")) if p.strip()]
                else:
                    row[f["name"]] = str(v).strip() if v not in (None, "") else None
                if f["required"] and row.get(f["name"]) in (None, "", []):
                    if not any(e["field"] == f["name"] for e in errs):
                        errs.append({"field": f["name"], "code": "required_missing"})

            _row_rules(cat, row, opts, known, errs, warnings, ri, t)

            key = tuple(row.get(k) or opts.get(k) or "" for k in spec["key"])
            if not errs and not (cat == "inventory" and opts.get("kind") == "transactions"):
                if key in seen_keys:
                    errs.append({"field": spec["key"][0], "code": "duplicate_key", "value": " / ".join(map(str, key))})
                seen_keys.add(key)

            if errs:
                rejected.append({"row": ri, "values": [str(c) if c is not None else "" for c in raw], "errors": errs})
            else:
                accepted.append({k: (v.isoformat() if isinstance(v, date) else v) for k, v in row.items()})
                _remember(cat, row, opts, known)

        report_sheets.append({
            "name": ms["name"], "category": cat, "accepted": len(accepted), "rejected": rejected,
            "warnings": warnings, "preview": accepted[:8], "rows": accepted, "total": sheet["row_count"],
        })

    report = {"sheets": report_sheets, "validated_at": datetime.now().isoformat(timespec="seconds"),
              "can_commit": any(s["accepted"] for s in report_sheets)}
    rec.report = report
    rec.status = "reviewed"
    db.commit()
    return report


def _row_rules(cat, row, opts, known, errs, warnings, ri, t: date):
    nonneg = ["quantity", "price", "value", "lead_time_days", "moq", "monthly_capacity"]
    for f in nonneg:
        if row.get(f) is not None and row[f] < 0:
            errs.append({"field": f, "code": "negative", "value": row[f]})
    if cat == "bom" and row.get("qty_per_unit") is not None and row["qty_per_unit"] <= 0:
        errs.append({"field": "qty_per_unit", "code": "must_be_positive"})

    def need(kind, code_field):
        code = row.get(code_field)
        if code and code not in known[kind]:
            errs.append({"field": code_field, "code": f"unknown_{kind}", "value": code})

    far_past, far_future = t - timedelta(days=365), t + timedelta(days=730)
    for f in ("due_date", "expected_date", "start_date", "end_date", "quote_date", "as_of", "date", "payment_date"):
        d = row.get(f)
        if d and not (far_past <= d <= far_future):
            errs.append({"field": f, "code": "date_out_of_range", "value": d.isoformat()})

    if cat == "inventory":
        code, unit = row.get("material_code"), (row.get("unit") or "").lower()
        if code in known["material"] and known["material"][code] and unit and known["material"][code].lower() != unit:
            errs.append({"field": "unit", "code": "unit_mismatch", "value": f"{unit} vs {known['material'][code]}"})
        if row.get("as_of") and row["as_of"] > t:
            warnings.append({"row": ri, "field": "as_of", "code": "future_stock_date"})
    elif cat == "quotes":
        need("supplier", "supplier_code")
        need("material", "material_code")
        if row.get("quote_date") and (t - row["quote_date"]).days > 90:
            warnings.append({"row": ri, "field": "quote_date", "code": "old_quote"})
    elif cat == "bom":
        need("material", "material_code")
    elif cat == "orders":
        need("product", "product_code")
        if row.get("due_date") and row["due_date"] < t and (row.get("status") or "open").lower() == "open":
            warnings.append({"row": ri, "field": "due_date", "code": "overdue_order"})
    elif cat == "production_plan":
        need("product", "product_code")
        if row.get("start_date") and row.get("end_date") and row["end_date"] < row["start_date"]:
            errs.append({"field": "end_date", "code": "end_before_start"})
        if row.get("order_ref") and row["order_ref"] not in known["order"]:
            warnings.append({"row": ri, "field": "order_ref", "code": "unknown_order_link"})
    elif cat == "expenses":
        cl = (row.get("classification") or "").strip().lower()
        if cl in ("cogs", "direct", "cost of goods sold"):
            row["classification"] = "COGS"
        elif cl in ("operating", "opex", "indirect", "overhead"):
            row["classification"] = "Operating"
        elif cl:
            errs.append({"field": "classification", "code": "bad_classification", "value": row["classification"]})
    elif cat == "revenue":
        if row.get("net_amount") is None and row.get("gross_amount") is None and not (row.get("quantity") and row.get("unit_price")):
            errs.append({"field": "net_amount", "code": "required_missing"})
    elif cat == "incoming":
        need("supplier", "supplier_code")
        need("material", "material_code")
        qu = opts.get("quantity_unit", "as_recorded")
        munit = (known["material"].get(row.get("material_code")) or "").lower()
        if qu in MASS_TO_KG and munit and munit not in MASS_TO_KG:
            errs.append({"field": "quantity", "code": "unit_mismatch", "value": f"{qu} vs {munit}"})


def _remember(cat, row, opts, known):
    if cat == "inventory":
        known["material"][row["material_code"]] = row.get("unit")
    elif cat == "suppliers":
        known["supplier"].add(row["supplier_code"])
    elif cat == "bom":
        known["product"].add(row["product_code"])
    elif cat == "orders":
        known["order"].add(row["order_ref"])


# --- Commit ----------------------------------------------------------------------------

def idempotency_key(rec: m.ImportRecord) -> str:
    blob = rec.source_hash + json.dumps(rec.mapping, sort_keys=True, default=str)
    return hashlib.sha256(blob.encode()).hexdigest()


def commit(db: Session, rec: m.ImportRecord) -> dict:
    """Write accepted rows in a single transaction (ING-10, QUA-2)."""
    key = idempotency_key(rec)
    dup = db.scalar(select(m.ImportRecord).where(m.ImportRecord.idempotency_key == key,
                                                 m.ImportRecord.status == "committed"))
    if dup:
        return {"status": "already_imported", "import_id": dup.id}
    if not rec.report or not rec.report.get("can_commit"):
        raise IngestionError("nothing_to_commit")

    opts_by_sheet = {s["name"]: s.get("options", {}) for s in rec.mapping["sheets"]}
    counts: dict[str, int] = {}
    try:
        for sheet in sorted(rec.report["sheets"], key=lambda s: ORDER.index(s["category"])):
            rows = sheet.get("rows", [])
            if not rows:
                continue
            handler = _COMMITTERS[sheet["category"]]
            handler(db, rows, opts_by_sheet.get(sheet["name"], {}), rec.id)
            db.flush()
            counts[sheet["category"]] = counts.get(sheet["category"], 0) + len(rows)
        rec.status = "committed"
        rec.idempotency_key = key
        rec.committed_at = datetime.now()
        # Raw rows were only needed in quarantine; keep the summary, drop full row copies.
        rec.report = {**rec.report, "sheets": [{k: v for k, v in s.items() if k != "rows"} for s in rec.report["sheets"]]}
        db.commit()
    except Exception:
        db.rollback()
        raise
    log_security(db, "import_committed", f"{rec.filename}: {counts}")
    return {"status": "committed", "import_id": rec.id, "counts": counts}


def _upsert(db, model, where: dict, values: dict):
    obj = db.scalar(select(model).filter_by(**where))
    if obj is None:
        obj = model(**where, **values)
        db.add(obj)
    else:
        for k, v in values.items():
            setattr(obj, k, v)
    return obj


def _d(s):
    return date.fromisoformat(s) if isinstance(s, str) else s


def _commit_inventory(db, rows, opts, import_id):
    kind = opts.get("kind", "snapshot")
    for r in rows:
        site_name = r.get("site") or opts.get("site") or "Main Plant"
        site = _upsert(db, m.Site, {"code": site_name.upper().replace(" ", "-")[:40]}, {"name": site_name, "import_id": import_id})
        mat = _upsert(db, m.Material, {"code": r["material_code"]}, {
            "name": r["material_name"], "unit": r["unit"], "category": r.get("category"),
            "canonical": canonical_material(r["material_name"], r["material_code"]), "import_id": import_id,
        })
        db.flush()
        existing = db.scalar(select(m.StockItem).filter_by(material_id=mat.id, site_id=site.id))
        if existing and kind == "transactions":
            existing.quantity += r["quantity"]
            existing.import_id = import_id
            existing.as_of = _d(r.get("as_of")) or today()
        elif existing:
            existing.quantity = r["quantity"]
            existing.as_of = _d(r.get("as_of")) or today()
            existing.import_id = import_id
        else:
            db.add(m.StockItem(material_id=mat.id, site_id=site.id, quantity=r["quantity"],
                               as_of=_d(r.get("as_of")) or today(), import_id=import_id))


def _commit_suppliers(db, rows, opts, import_id):
    for r in rows:
        _upsert(db, m.Supplier, {"code": r["supplier_code"]}, {
            "name": r["supplier_name"], "city": r.get("city"), "state": r.get("state"),
            "lead_time_days": r.get("lead_time_days"), "material_codes": r.get("materials") or [],
            "import_id": import_id,
        })


def _id(db, model, **kw):
    return db.scalar(select(model.id).filter_by(**kw))


def _commit_quotes(db, rows, opts, import_id):
    for r in rows:
        sid = _id(db, m.Supplier, code=r["supplier_code"])
        mid = _id(db, m.Material, code=r["material_code"])
        _upsert(db, m.Quote, {"supplier_id": sid, "material_id": mid}, {
            "price": r["price"], "lead_time_days": r.get("lead_time_days"), "moq": r.get("moq"),
            "monthly_capacity": r.get("monthly_capacity"), "quote_date": _d(r.get("quote_date")),
            "is_primary": bool(r.get("is_primary")), "import_id": import_id,
        })


def _commit_bom(db, rows, opts, import_id):
    for r in rows:
        prod = _upsert(db, m.Product, {"code": r["product_code"]}, {
            "name": r["product_name"], "unit": r.get("product_unit") or "unit", "price": r.get("price"),
            "import_id": import_id,
        })
        db.flush()
        mid = _id(db, m.Material, code=r["material_code"])
        _upsert(db, m.BomLine, {"product_id": prod.id, "material_id": mid},
                {"qty_per_unit": r["qty_per_unit"], "import_id": import_id})


def _commit_orders(db, rows, opts, import_id):
    for r in rows:
        pid = _id(db, m.Product, code=r["product_code"])
        _upsert(db, m.CustomerOrder, {"ref": r["order_ref"]}, {
            "customer": r["customer"], "sector": (r.get("sector") or "").lower() or None, "product_id": pid,
            "quantity": r["quantity"], "due_date": _d(r["due_date"]), "value": r.get("value"),
            "status": (r.get("status") or "open").lower(), "import_id": import_id,
        })


def _commit_plans(db, rows, opts, import_id):
    for r in rows:
        pid = _id(db, m.Product, code=r["product_code"])
        oid = _id(db, m.CustomerOrder, ref=r["order_ref"]) if r.get("order_ref") else None
        _upsert(db, m.ProductionPlan, {"ref": r["plan_ref"]}, {
            "product_id": pid, "line": r.get("line"), "quantity": r["quantity"],
            "start_date": _d(r["start_date"]), "end_date": _d(r["end_date"]), "order_id": oid,
            "import_id": import_id,
        })


def _commit_incoming(db, rows, opts, import_id):
    factor = MASS_TO_KG.get(opts.get("quantity_unit", "as_recorded"), 1.0)
    for r in rows:
        sid = _id(db, m.Supplier, code=r["supplier_code"])
        mat = db.scalar(select(m.Material).filter_by(code=r["material_code"]))
        f = factor if (mat and mat.unit.lower() in MASS_TO_KG) else 1.0
        if mat and mat.unit.lower() == "tonne":
            f = f / 1000.0
        _upsert(db, m.IncomingDelivery, {"ref": r["po_ref"]}, {
            "supplier_id": sid, "material_id": mat.id, "quantity": r["quantity"] * f,
            "expected_date": _d(r["expected_date"]), "status": (r.get("status") or "confirmed").lower(),
            "import_id": import_id,
        })


def _status(v) -> str:
    return "Pending" if str(v or "").strip().lower() in ("pending", "unpaid", "due", "outstanding") else "Paid"


def _commit_revenue(db, rows, opts, import_id):
    for r in rows:
        qty_, price = r.get("quantity") or 1.0, r.get("unit_price") or 0.0
        gross = r.get("gross_amount") if r.get("gross_amount") is not None else qty_ * price
        disc = r.get("discount") or 0.0
        net = r.get("net_amount") if r.get("net_amount") is not None else gross - disc
        _upsert(db, m.RevenueTransaction, {"invoice_no": r["invoice_no"]}, {
            "date": _d(r["date"]), "customer": r["customer"], "product_code": r.get("product_code"),
            "description": r.get("description"), "quantity": qty_, "unit_price": price, "gross_amount": gross,
            "discount": disc, "net_amount": net,
            "gst_collected": r.get("gst_collected") if r.get("gst_collected") is not None else round(net * 0.18, 2),
            "payment_status": _status(r.get("payment_status")), "payment_date": _d(r.get("payment_date")),
            "notes": r.get("notes"), "import_id": import_id,
        })


def _commit_expenses(db, rows, opts, import_id):
    for r in rows:
        _upsert(db, m.ExpenseRecord, {"expense_id": r["expense_id"]}, {
            "date": _d(r["date"]), "category": r["category"], "classification": r["classification"],
            "vendor_code": r.get("vendor_code"), "vendor_name": r["vendor_name"],
            "description": r.get("description") or r["category"], "amount": r["amount"],
            "gst_paid": r.get("gst_paid") or 0.0, "payment_status": _status(r.get("payment_status")),
            "payment_date": _d(r.get("payment_date")), "notes": r.get("notes"), "import_id": import_id,
        })


_COMMITTERS = {
    "inventory": _commit_inventory, "suppliers": _commit_suppliers, "quotes": _commit_quotes,
    "bom": _commit_bom, "orders": _commit_orders, "production_plan": _commit_plans,
    "incoming": _commit_incoming, "revenue": _commit_revenue, "expenses": _commit_expenses,
}


def error_report_csv(rec: m.ImportRecord) -> str:
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["sheet", "row", "field", "problem", "value", "original row"])
    for s in rec.report.get("sheets", []):
        if s.get("blocking"):
            w.writerow([s["name"], "", ",".join(s["blocking"]["fields"]), s["blocking"]["code"], "", ""])
        for r in s.get("rejected", []):
            for e in r["errors"]:
                w.writerow([s["name"], r["row"], e["field"], e["code"], e.get("value", ""), " | ".join(r["values"])])
        for wn in s.get("warnings", []):
            w.writerow([s["name"], wn["row"], wn["field"], "warning: " + wn["code"], "", ""])
    return buf.getvalue()


def log_security(db: Session, kind: str, detail: str = "") -> None:
    db.add(m.SecurityEvent(kind=kind, detail=detail[:2000]))
    db.commit()
