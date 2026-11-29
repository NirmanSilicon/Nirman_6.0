"""Finance endpoints for the team's Finance & P&L page.

Same paths and `{"ok": true, "data": ...}` shapes as the team's original module,
now behind sign-in and computed from imported ledgers (services/finance.py).
"""
from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from .. import auth, models as m
from ..config import today
from ..db import get_db
from ..services import demo_data, engine, finance, ingestion

router = APIRouter(prefix="/api/finance", dependencies=[Depends(auth.require_admin)])


def ok(data):
    return {"ok": True, "data": data}


@router.get("/dashboard")
def get_dashboard(fy: str = "current", db: Session = Depends(get_db)):
    return ok(finance.dashboard(db, fy))


@router.get("/profit-loss")
def get_profit_loss(fy: str = "current", db: Session = Depends(get_db)):
    return ok(finance.profit_and_loss(db, fy))


@router.get("/monthly-performance")
def get_monthly(fy: str = "current", db: Session = Depends(get_db)):
    return ok(finance.monthly(db, fy))


@router.get("/expense-breakdown")
def get_expense_breakdown(fy: str = "current", db: Session = Depends(get_db)):
    return ok(finance.expense_breakdown(db, fy))


@router.get("/order-profitability")
def get_order_profitability(db: Session = Depends(get_db)):
    return ok(finance.order_profitability(db))


@router.get("/insights")
def get_insights(fy: str = "current", db: Session = Depends(get_db)):
    return ok(finance.insights(db, fy))


# --- Ledgers -------------------------------------------------------------------------

def _rev_out(r: m.RevenueTransaction) -> dict:
    return {"id": r.id, "invoice_no": r.invoice_no, "date": r.date.isoformat(), "customer": r.customer,
            "product_code": r.product_code, "description": r.description, "quantity": r.quantity,
            "unit_price": r.unit_price, "gross_amount": r.gross_amount, "discount": r.discount,
            "net_amount": r.net_amount, "gst_collected": r.gst_collected, "payment_status": r.payment_status,
            "payment_date": r.payment_date.isoformat() if r.payment_date else None, "notes": r.notes,
            "source": "manual" if r.import_id is None else "import"}


def _exp_out(e: m.ExpenseRecord) -> dict:
    return {"id": e.id, "expense_id": e.expense_id, "date": e.date.isoformat(), "category": e.category,
            "classification": e.classification, "vendor_code": e.vendor_code, "vendor_name": e.vendor_name,
            "description": e.description, "amount": e.amount, "gst_paid": e.gst_paid,
            "payment_status": e.payment_status, "payment_date": e.payment_date.isoformat() if e.payment_date else None,
            "notes": e.notes, "source": "manual" if e.import_id is None else "import"}


@router.get("/revenue")
def list_revenue(db: Session = Depends(get_db)):
    return ok([_rev_out(r) for r in db.scalars(select(m.RevenueTransaction).order_by(m.RevenueTransaction.date.desc()))])


@router.get("/expenses")
def list_expenses(db: Session = Depends(get_db)):
    return ok([_exp_out(e) for e in db.scalars(select(m.ExpenseRecord).order_by(m.ExpenseRecord.date.desc()))])


class RevenueIn(BaseModel):
    invoice_no: str | None = Field(default=None, max_length=40)
    date: date
    customer: str = Field(min_length=1, max_length=160)
    product_code: str | None = Field(default=None, max_length=40)
    description: str | None = Field(default=None, max_length=255)
    quantity: float = Field(default=1.0, ge=0)
    unit_price: float = Field(default=0.0, ge=0)
    gross_amount: float | None = Field(default=None, ge=0)
    discount: float = Field(default=0.0, ge=0)
    net_amount: float | None = Field(default=None, ge=0)
    gst_collected: float | None = Field(default=None, ge=0)
    payment_status: str = Field(default="Paid", pattern="^(Paid|Pending)$")
    payment_date: date | None = None
    notes: str | None = Field(default=None, max_length=2000)


class ExpenseIn(BaseModel):
    expense_id: str | None = Field(default=None, max_length=40)
    date: date
    category: str = Field(min_length=1, max_length=80)
    classification: str = Field(pattern="^(COGS|Operating)$")
    vendor_code: str | None = Field(default=None, max_length=40)
    vendor_name: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=255)
    amount: float = Field(gt=0)
    gst_paid: float = Field(default=0.0, ge=0)
    payment_status: str = Field(default="Paid", pattern="^(Paid|Pending)$")
    payment_date: date | None = None
    notes: str | None = Field(default=None, max_length=2000)


def _next_ref(db: Session, model, col, prefix: str) -> str:
    n = (db.scalar(select(func.count(model.id))) or 0) + 1
    while True:
        ref = f"{prefix}-{today():%Y%m%d}-{n:03d}"
        if not db.scalar(select(model.id).where(col == ref)):
            return ref
        n += 1


@router.post("/revenue")
def create_revenue(body: RevenueIn, db: Session = Depends(get_db)):
    gross = body.gross_amount if body.gross_amount is not None else body.quantity * body.unit_price
    net = body.net_amount if body.net_amount is not None else gross - body.discount
    if net < 0:
        raise HTTPException(400, detail={"code": "discount_too_large"})
    ref = body.invoice_no or _next_ref(db, m.RevenueTransaction, m.RevenueTransaction.invoice_no, "INV-MAN")
    if db.scalar(select(m.RevenueTransaction.id).where(m.RevenueTransaction.invoice_no == ref)):
        raise HTTPException(409, detail={"code": "duplicate_key"})
    rec = m.RevenueTransaction(
        invoice_no=ref, date=body.date, customer=body.customer, product_code=body.product_code,
        description=body.description, quantity=body.quantity, unit_price=body.unit_price, gross_amount=gross,
        discount=body.discount, net_amount=net,
        gst_collected=body.gst_collected if body.gst_collected is not None else round(net * 0.18, 2),
        payment_status=body.payment_status, payment_date=body.payment_date, notes=body.notes)
    db.add(rec)
    db.add(m.SecurityEvent(kind="finance_entry", detail=f"invoice {ref} added by hand"))
    db.commit()
    return ok({"id": rec.id, "invoice_no": rec.invoice_no})


@router.post("/expenses")
def create_expense(body: ExpenseIn, db: Session = Depends(get_db)):
    ref = body.expense_id or _next_ref(db, m.ExpenseRecord, m.ExpenseRecord.expense_id, "EXP-MAN")
    if db.scalar(select(m.ExpenseRecord.id).where(m.ExpenseRecord.expense_id == ref)):
        raise HTTPException(409, detail={"code": "duplicate_key"})
    rec = m.ExpenseRecord(
        expense_id=ref, date=body.date, category=body.category, classification=body.classification,
        vendor_code=body.vendor_code, vendor_name=body.vendor_name, description=body.description or body.category,
        amount=body.amount, gst_paid=body.gst_paid, payment_status=body.payment_status,
        payment_date=body.payment_date, notes=body.notes)
    db.add(rec)
    db.add(m.SecurityEvent(kind="finance_entry", detail=f"expense {ref} added by hand"))
    db.commit()
    return ok({"id": rec.id, "expense_id": rec.expense_id})


@router.delete("/revenue/{item_id}")
def delete_revenue(item_id: int, db: Session = Depends(get_db)):
    rec = db.get(m.RevenueTransaction, item_id)
    if not rec:
        raise HTTPException(404, detail={"code": "not_found"})
    db.delete(rec)
    db.add(m.SecurityEvent(kind="finance_entry", detail=f"invoice {rec.invoice_no} deleted"))
    db.commit()
    return {"ok": True}


@router.delete("/expenses/{item_id}")
def delete_expense(item_id: int, db: Session = Depends(get_db)):
    rec = db.get(m.ExpenseRecord, item_id)
    if not rec:
        raise HTTPException(404, detail={"code": "not_found"})
    db.delete(rec)
    db.add(m.SecurityEvent(kind="finance_entry", detail=f"expense {rec.expense_id} deleted"))
    db.commit()
    return {"ok": True}


@router.post("/reset-demo")
def reset_demo(db: Session = Depends(get_db)):
    """Put the demo ledgers back, through the normal import pipeline. Only for the demo business."""
    f = engine.facts(db)
    if f.get("business_name") != demo_data.DEMO_FACTS["business_name"]:
        raise HTTPException(409, detail={"code": "not_demo_workspace"})
    load_demo_ledgers(db, replace=True)
    return {"ok": True, "message": "Demo invoices and expenses restored"}


def load_demo_ledgers(db: Session, replace: bool = False) -> dict:
    if replace:
        db.execute(delete(m.RevenueTransaction))
        db.execute(delete(m.ExpenseRecord))
        db.commit()
    data = demo_data.workbook_bytes(today(), include=("Sales Invoices", "Expenses"))
    rec = ingestion.stage(db, "Shakti_Polypack_ledgers_DEMO.xlsx",
                          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", data)
    ingestion.validate(db, rec)
    return ingestion.commit(db, rec)
