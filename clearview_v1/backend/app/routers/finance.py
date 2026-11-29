"""Finance endpoints: Dashboard KPIs, P&L, Order Profitability, Expense breakdown, and Ledger CRUD."""
from __future__ import annotations

from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, delete
from sqlalchemy.orm import Session

from .. import auth, models as m
from ..db import get_db
from ..services import finance_engine

router = APIRouter(prefix="/api/finance")


# --- Pydantic Schemas -------------------------------------------------------------

class RevenueIn(BaseModel):
    invoice_no: str | None = None
    date: date
    customer: str
    product_code: str | None = None
    description: str | None = None
    quantity: float = 1.0
    unit_price: float = 0.0
    gross_amount: float | None = None
    discount: float = 0.0
    net_amount: float | None = None
    gst_collected: float | None = None
    payment_status: str = "Paid"
    payment_date: date | None = None
    notes: str | None = None


class ExpenseIn(BaseModel):
    expense_id: str | None = None
    date: date
    category: str
    classification: str = Field(pattern="^(COGS|Operating)$")
    vendor_code: str | None = None
    vendor_name: str
    description: str
    amount: float
    gst_paid: float = 0.0
    payment_status: str = "Paid"
    payment_date: date | None = None
    notes: str | None = None


# --- Analytics & Intelligence Endpoints ------------------------------------------

@router.get("/dashboard")
def get_dashboard(fy: str = "2026-27", db: Session = Depends(get_db)):
    return {"ok": True, "data": finance_engine.get_dashboard_metrics(db, fy)}


@router.get("/profit-loss")
def get_profit_loss(fy: str = "2026-27", db: Session = Depends(get_db)):
    return {"ok": True, "data": finance_engine.get_profit_and_loss(db, fy)}


@router.get("/monthly-performance")
def get_monthly_performance(fy: str = "2026-27", db: Session = Depends(get_db)):
    return {"ok": True, "data": finance_engine.get_monthly_performance(db, fy)}


@router.get("/expense-breakdown")
def get_expense_breakdown(db: Session = Depends(get_db)):
    return {"ok": True, "data": finance_engine.get_expense_breakdown(db)}


@router.get("/order-profitability")
def get_order_profitability(db: Session = Depends(get_db)):
    return {"ok": True, "data": finance_engine.get_order_profitability(db)}


@router.get("/insights")
def get_insights(db: Session = Depends(get_db)):
    return {"ok": True, "data": finance_engine.get_insights(db)}


# --- Revenue Transactions CRUD -----------------------------------------------------

@router.get("/revenue")
def list_revenue(db: Session = Depends(get_db)):
    rows = list(db.scalars(select(m.RevenueTransaction).order_by(m.RevenueTransaction.date.desc())))
    return {
        "ok": True,
        "data": [
            {
                "id": r.id,
                "invoice_no": r.invoice_no,
                "date": r.date.isoformat(),
                "customer": r.customer,
                "product_code": r.product_code,
                "description": r.description,
                "quantity": r.quantity,
                "unit_price": r.unit_price,
                "gross_amount": r.gross_amount,
                "discount": r.discount,
                "net_amount": r.net_amount,
                "gst_collected": r.gst_collected,
                "payment_status": r.payment_status,
                "payment_date": r.payment_date.isoformat() if r.payment_date else None,
                "notes": r.notes,
            }
            for r in rows
        ]
    }


@router.post("/revenue")
def create_revenue(body: RevenueIn, db: Session = Depends(get_db)):
    gross = body.gross_amount if body.gross_amount is not None else (body.quantity * body.unit_price)
    net = body.net_amount if body.net_amount is not None else (gross - body.discount)
    gst = body.gst_collected if body.gst_collected is not None else round(net * 0.18, 2)
    inv_no = body.invoice_no or f"INV-MAN-{int(date.today().strftime('%Y%m%d'))}-{db.scalar(select(m.RevenueTransaction.id).order_by(m.RevenueTransaction.id.desc())) or 0 + 1}"

    rec = m.RevenueTransaction(
        invoice_no=inv_no,
        date=body.date,
        customer=body.customer,
        product_code=body.product_code,
        description=body.description,
        quantity=body.quantity,
        unit_price=body.unit_price,
        gross_amount=gross,
        discount=body.discount,
        net_amount=net,
        gst_collected=gst,
        payment_status=body.payment_status,
        payment_date=body.payment_date,
        notes=body.notes
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"ok": True, "data": {"id": rec.id, "invoice_no": rec.invoice_no}}


@router.delete("/revenue/{item_id}")
def delete_revenue(item_id: int, db: Session = Depends(get_db)):
    rec = db.get(m.RevenueTransaction, item_id)
    if not rec:
        raise HTTPException(404, detail="Revenue transaction not found")
    db.delete(rec)
    db.commit()
    return {"ok": True}


# --- Expense Records CRUD ---------------------------------------------------------

@router.get("/expenses")
def list_expenses(db: Session = Depends(get_db)):
    rows = list(db.scalars(select(m.ExpenseRecord).order_by(m.ExpenseRecord.date.desc())))
    return {
        "ok": True,
        "data": [
            {
                "id": r.id,
                "expense_id": r.expense_id,
                "date": r.date.isoformat(),
                "category": r.category,
                "classification": r.classification,
                "vendor_code": r.vendor_code,
                "vendor_name": r.vendor_name,
                "description": r.description,
                "amount": r.amount,
                "gst_paid": r.gst_paid,
                "payment_status": r.payment_status,
                "payment_date": r.payment_date.isoformat() if r.payment_date else None,
                "notes": r.notes,
            }
            for r in rows
        ]
    }


@router.post("/expenses")
def create_expense(body: ExpenseIn, db: Session = Depends(get_db)):
    exp_id = body.expense_id or f"EXP-MAN-{int(date.today().strftime('%Y%m%d'))}-{db.scalar(select(m.ExpenseRecord.id).order_by(m.ExpenseRecord.id.desc())) or 0 + 1}"
    rec = m.ExpenseRecord(
        expense_id=exp_id,
        date=body.date,
        category=body.category,
        classification=body.classification,
        vendor_code=body.vendor_code,
        vendor_name=body.vendor_name,
        description=body.description,
        amount=body.amount,
        gst_paid=body.gst_paid,
        payment_status=body.payment_status,
        payment_date=body.payment_date,
        notes=body.notes
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"ok": True, "data": {"id": rec.id, "expense_id": rec.expense_id}}


@router.delete("/expenses/{item_id}")
def delete_expense(item_id: int, db: Session = Depends(get_db)):
    rec = db.get(m.ExpenseRecord, item_id)
    if not rec:
        raise HTTPException(404, detail="Expense record not found")
    db.delete(rec)
    db.commit()
    return {"ok": True}


# --- Reset Demo Financials --------------------------------------------------------

@router.post("/reset-demo")
def reset_demo(db: Session = Depends(get_db)):
    db.execute(delete(m.RevenueTransaction))
    db.execute(delete(m.ExpenseRecord))
    db.commit()
    finance_engine.ensure_seed_data(db)
    return {"ok": True, "message": "Demo financials reset to Shakti Polypack defaults"}
