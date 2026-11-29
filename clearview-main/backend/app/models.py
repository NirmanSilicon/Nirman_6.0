"""Database tables. Works on PostgreSQL (Docker) and SQLite (tests)."""
from datetime import date, datetime, timezone

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


def now() -> datetime:
    return datetime.now(timezone.utc)


# --- Workspace, admin and security -------------------------------------------------

class Admin(Base):
    __tablename__ = "admin"
    id: Mapped[int] = mapped_column(primary_key=True)
    passcode_hash: Mapped[str] = mapped_column(String(256))
    salt: Mapped[str] = mapped_column(String(64))
    language: Mapped[str] = mapped_column(String(5), default="en")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class SessionToken(Base):
    __tablename__ = "session_token"
    token: Mapped[str] = mapped_column(String(128), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    last_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class SecurityEvent(Base):
    __tablename__ = "security_event"
    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(40))
    detail: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class AppSetting(Base):
    __tablename__ = "app_setting"
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[dict] = mapped_column(JSON)


# --- Business knowledge (versioned facts) -------------------------------------------

class Fact(Base):
    """One versioned piece of business knowledge (ONB-8, OTH-1)."""
    __tablename__ = "fact"
    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(64), index=True)
    value: Mapped[dict | list | str | float | None] = mapped_column(JSON, nullable=True)
    unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    source_type: Mapped[str] = mapped_column(String(30))  # conversation | file | system | demo
    confirmation: Mapped[str] = mapped_column(String(20))  # confirmed | candidate | ambiguous | skipped
    version: Mapped[int] = mapped_column(Integer, default=1)
    current: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ChatMessage(Base):
    __tablename__ = "chat_message"
    id: Mapped[int] = mapped_column(primary_key=True)
    channel: Mapped[str] = mapped_column(String(20))  # onboarding | ask
    role: Mapped[str] = mapped_column(String(20))  # assistant | user
    content: Mapped[str] = mapped_column(Text)
    meta: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Observation(Base):
    """Something the owner told us. Never promoted to a verified fact (ASK-5)."""
    __tablename__ = "observation"
    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str] = mapped_column(Text)
    entity_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    entity_code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    source: Mapped[str] = mapped_column(String(30), default="user_statement")
    verification_status: Mapped[str] = mapped_column(String(20), default="unverified")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


# --- Business twin entities -----------------------------------------------------------

class Site(Base):
    __tablename__ = "site"
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True)
    name: Mapped[str] = mapped_column(String(120))
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class Supplier(Base):
    __tablename__ = "supplier"
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True)
    name: Mapped[str] = mapped_column(String(160))
    city: Mapped[str | None] = mapped_column(String(80), nullable=True)
    state: Mapped[str | None] = mapped_column(String(80), nullable=True)
    lead_time_days: Mapped[float | None] = mapped_column(Float, nullable=True)
    material_codes: Mapped[list] = mapped_column(JSON, default=list)
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class Material(Base):
    __tablename__ = "material"
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True)
    name: Mapped[str] = mapped_column(String(160))
    unit: Mapped[str] = mapped_column(String(20))
    category: Mapped[str | None] = mapped_column(String(60), nullable=True)
    canonical: Mapped[str | None] = mapped_column(String(40), nullable=True)  # e.g. HDPE
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class Quote(Base):
    """A supplier's price and terms for a material (the 'quotes' category)."""
    __tablename__ = "quote"
    id: Mapped[int] = mapped_column(primary_key=True)
    supplier_id: Mapped[int] = mapped_column(ForeignKey("supplier.id"))
    material_id: Mapped[int] = mapped_column(ForeignKey("material.id"))
    price: Mapped[float] = mapped_column(Float)  # INR per material unit
    lead_time_days: Mapped[float | None] = mapped_column(Float, nullable=True)
    moq: Mapped[float | None] = mapped_column(Float, nullable=True)
    monthly_capacity: Mapped[float | None] = mapped_column(Float, nullable=True)
    quote_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False)
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class Product(Base):
    __tablename__ = "product"
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True)
    name: Mapped[str] = mapped_column(String(160))
    unit: Mapped[str] = mapped_column(String(40))
    price: Mapped[float | None] = mapped_column(Float, nullable=True)  # INR per product unit
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class BomLine(Base):
    __tablename__ = "bom_line"
    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("product.id"))
    material_id: Mapped[int] = mapped_column(ForeignKey("material.id"))
    qty_per_unit: Mapped[float] = mapped_column(Float)
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class StockItem(Base):
    __tablename__ = "stock_item"
    id: Mapped[int] = mapped_column(primary_key=True)
    material_id: Mapped[int] = mapped_column(ForeignKey("material.id"))
    site_id: Mapped[int | None] = mapped_column(ForeignKey("site.id"), nullable=True)
    quantity: Mapped[float] = mapped_column(Float)
    as_of: Mapped[date | None] = mapped_column(Date, nullable=True)
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class IncomingDelivery(Base):
    __tablename__ = "incoming_delivery"
    id: Mapped[int] = mapped_column(primary_key=True)
    ref: Mapped[str] = mapped_column(String(40), unique=True)
    supplier_id: Mapped[int] = mapped_column(ForeignKey("supplier.id"))
    material_id: Mapped[int] = mapped_column(ForeignKey("material.id"))
    quantity: Mapped[float] = mapped_column(Float)
    expected_date: Mapped[date] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(20), default="confirmed")
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class CustomerOrder(Base):
    __tablename__ = "customer_order"
    id: Mapped[int] = mapped_column(primary_key=True)
    ref: Mapped[str] = mapped_column(String(40), unique=True)
    customer: Mapped[str] = mapped_column(String(160))
    sector: Mapped[str | None] = mapped_column(String(40), nullable=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("product.id"))
    quantity: Mapped[float] = mapped_column(Float)
    due_date: Mapped[date] = mapped_column(Date)
    value: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="open")
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


class ProductionPlan(Base):
    __tablename__ = "production_plan"
    id: Mapped[int] = mapped_column(primary_key=True)
    ref: Mapped[str] = mapped_column(String(40), unique=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("product.id"))
    line: Mapped[str | None] = mapped_column(String(80), nullable=True)
    quantity: Mapped[float] = mapped_column(Float)
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date] = mapped_column(Date)
    order_id: Mapped[int | None] = mapped_column(ForeignKey("customer_order.id"), nullable=True)
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)


# --- Imports (quarantine + provenance) ---------------------------------------------

class ImportRecord(Base):
    __tablename__ = "import_record"
    id: Mapped[int] = mapped_column(primary_key=True)
    filename: Mapped[str] = mapped_column(String(255))
    source_hash: Mapped[str] = mapped_column(String(64))
    idempotency_key: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(20), default="staged")  # staged|reviewed|committed|discarded|failed
    mapping: Mapped[dict] = mapped_column(JSON, default=dict)
    mapping_version: Mapped[int] = mapped_column(Integer, default=1)
    staged: Mapped[dict] = mapped_column(JSON, default=dict)  # parsed sheets (quarantine copy)
    report: Mapped[dict] = mapped_column(JSON, default=dict)  # validation result
    uploaded_by: Mapped[str] = mapped_column(String(40), default="admin")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    committed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


# --- External feed, impacts, decisions ---------------------------------------------

class FeedSnapshot(Base):
    __tablename__ = "feed_snapshot"
    id: Mapped[int] = mapped_column(primary_key=True)
    version: Mapped[str] = mapped_column(String(40))
    published_at: Mapped[str] = mapped_column(String(40))
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    items: Mapped[list] = mapped_column(JSON, default=list)
    coverage: Mapped[dict] = mapped_column(JSON, default=dict)


class Impact(Base):
    __tablename__ = "impact"
    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(200), index=True)
    material_code: Mapped[str] = mapped_column(String(40))
    event_ids: Mapped[list] = mapped_column(JSON, default=list)
    alert: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(20), default="active")  # active|decided|deferred|resolved
    data: Mapped[dict] = mapped_column(JSON, default=dict)
    feed_version: Mapped[str | None] = mapped_column(String(40), nullable=True)
    scenario: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Decision(Base):
    __tablename__ = "decision"
    id: Mapped[int] = mapped_column(primary_key=True)
    impact_id: Mapped[int | None] = mapped_column(ForeignKey("impact.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(255), default="")
    option_key: Mapped[str | None] = mapped_column(String(40), nullable=True)
    option_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    option_snapshot: Mapped[dict] = mapped_column(JSON, default=dict)
    recommended_key: Mapped[str | None] = mapped_column(String(40), nullable=True)
    choice: Mapped[str] = mapped_column(String(20))  # accept|modify|defer|reject
    reason: Mapped[str] = mapped_column(Text, default="")
    modification: Mapped[str] = mapped_column(Text, default="")
    review_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    expected_outcome: Mapped[str] = mapped_column(Text, default="")
    actual_outcome: Mapped[str] = mapped_column(Text, default="")
    outcome_better_alternative: Mapped[str] = mapped_column(Text, default="")
    outcome_recorded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    evidence: Mapped[dict] = mapped_column(JSON, default=dict)
    feed_version: Mapped[str | None] = mapped_column(String(40), nullable=True)
    draft: Mapped[str] = mapped_column(Text, default="")
    synthetic: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Preference(Base):
    __tablename__ = "preference"
    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(40))
    description: Mapped[str] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(20), default="proposed")  # proposed|confirmed|dismissed
    evidence_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class OutboundLog(Base):
    """Every targeted search proposal, approved or declined (PRV-4, PRV-5)."""
    __tablename__ = "outbound_log"
    id: Mapped[int] = mapped_column(primary_key=True)
    purpose: Mapped[str] = mapped_column(Text)
    fields: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(20), default="proposed")  # proposed|approved|declined|failed
    response_summary: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


# --- Finance ledgers (revenue invoices and expenses) --------------------------------
# Same tables as the team's Finance module, plus `import_id` so every figure traces back
# to the file it was imported from (provenance, OPS-5).

class RevenueTransaction(Base):
    __tablename__ = "revenue_transaction"
    id: Mapped[int] = mapped_column(primary_key=True)
    invoice_no: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    date: Mapped[date] = mapped_column(Date)
    customer: Mapped[str] = mapped_column(String(160))
    product_code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    description: Mapped[str | None] = mapped_column(String(255), nullable=True)
    quantity: Mapped[float] = mapped_column(Float, default=1.0)
    unit_price: Mapped[float] = mapped_column(Float, default=0.0)
    gross_amount: Mapped[float] = mapped_column(Float, default=0.0)
    discount: Mapped[float] = mapped_column(Float, default=0.0)
    net_amount: Mapped[float] = mapped_column(Float, default=0.0)
    gst_collected: Mapped[float] = mapped_column(Float, default=0.0)
    payment_status: Mapped[str] = mapped_column(String(20), default="Paid")
    payment_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ExpenseRecord(Base):
    __tablename__ = "expense_record"
    id: Mapped[int] = mapped_column(primary_key=True)
    expense_id: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    date: Mapped[date] = mapped_column(Date)
    category: Mapped[str] = mapped_column(String(80))
    classification: Mapped[str] = mapped_column(String(20))  # COGS | Operating
    vendor_code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    vendor_name: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(String(255))
    amount: Mapped[float] = mapped_column(Float)
    gst_paid: Mapped[float] = mapped_column(Float, default=0.0)
    payment_status: Mapped[str] = mapped_column(String(20), default="Paid")
    payment_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    import_id: Mapped[int | None] = mapped_column(ForeignKey("import_record.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
