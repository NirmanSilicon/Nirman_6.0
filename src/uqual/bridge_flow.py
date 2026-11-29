"""Three-account invoice-finance demonstration. All balances and settlements are virtual."""
from datetime import date
import json
import time
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from .personal_api import store, user

router = APIRouter(prefix="/v1/bridge", tags=["Three-role invoice demo"])
UNITS = 1000
STARTING_INVESTOR_CASH = 100_000_00


class RoleInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["msme", "buyer", "investor"]


class InvoiceInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reference: str = Field(min_length=1, max_length=60)
    business: str = Field(min_length=2, max_length=100)
    buyer_email: str = Field(min_length=3, max_length=254)
    face_rupees: int = Field(ge=10_000, le=10_000_000, strict=True)
    due_date: date
    discount_bps: int = Field(ge=10, le=3000, strict=True)
    acknowledge_simulation: bool

    @field_validator("reference", "business", "buyer_email")
    @classmethod
    def trim(cls, value):
        return value.strip().casefold() if "@" in value else value.strip()

    @model_validator(mode="after")
    def check(self):
        if not self.acknowledge_simulation:
            raise ValueError("Acknowledge the virtual demo")
        if not 0 < (self.due_date - date.today()).days <= 365:
            raise ValueError("Choose a due date in the next 365 days")
        return self


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1, strict=True)
    accept: bool
    acknowledge_simulation: bool


class Investment(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1, strict=True)
    units: int = Field(ge=1, le=UNITS, strict=True)
    request_id: str = Field(min_length=8, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    acknowledge_simulation: bool


class Settlement(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1, strict=True)
    acknowledge_simulation: bool


class Flow:
    def __init__(self, accounts):
        self.accounts = accounts
        with accounts.db() as db:
            db.executescript("""
              CREATE TABLE IF NOT EXISTS bridge_flow_roles(owner TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                role TEXT NOT NULL CHECK(role IN ('msme','buyer','investor')));
              CREATE TABLE IF NOT EXISTS bridge_flow_wallets(owner TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                cash_paise INTEGER NOT NULL DEFAULT 0 CHECK(cash_paise>=0));
              CREATE TABLE IF NOT EXISTS bridge_flow_invoices(id TEXT PRIMARY KEY,
                seller TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                buyer TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                reference_digest TEXT NOT NULL, payload BLOB NOT NULL,
                face_paise INTEGER NOT NULL, unit_price_paise INTEGER NOT NULL,
                status TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
                available_units INTEGER NOT NULL DEFAULT 1000 CHECK(available_units BETWEEN 0 AND 1000),
                created INTEGER NOT NULL, UNIQUE(seller, reference_digest));
              CREATE TABLE IF NOT EXISTS bridge_flow_investments(id TEXT PRIMARY KEY,
                invoice TEXT NOT NULL REFERENCES bridge_flow_invoices(id) ON DELETE CASCADE,
                investor TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                units INTEGER NOT NULL, paid_paise INTEGER NOT NULL,
                payout_paise INTEGER NOT NULL DEFAULT 0, request_id TEXT NOT NULL,
                UNIQUE(investor,request_id));
              CREATE TABLE IF NOT EXISTS bridge_flow_events(id TEXT PRIMARY KEY,
                invoice TEXT NOT NULL REFERENCES bridge_flow_invoices(id) ON DELETE CASCADE,
                action TEXT NOT NULL, actor TEXT NOT NULL, created INTEGER NOT NULL,
                amount_paise INTEGER NOT NULL DEFAULT 0);
            """)

    @staticmethod
    def role(db, actor, expected=None):
        row = db.execute("SELECT role FROM bridge_flow_roles WHERE owner=?", (actor,)).fetchone()
        role = row[0] if row else None
        if expected and role != expected:
            raise HTTPException(403, f"{expected.capitalize()} role required")
        return role

    @staticmethod
    def event(db, invoice, action, actor, amount=0):
        db.execute("INSERT INTO bridge_flow_events VALUES(?,?,?,?,?,?)",
                   (uuid.uuid4().hex, invoice, action, actor, int(time.time()), amount))

    def view(self, db, row, actor, role):
        data = json.loads(self.accounts.unseal(row["payload"], row["id"] + ":flow"))
        if role == "investor":
            data.pop("buyer_email", None)
        own = db.execute("SELECT COALESCE(SUM(units),0),COALESCE(SUM(paid_paise),0),COALESCE(SUM(payout_paise),0) FROM bridge_flow_investments WHERE invoice=? AND investor=?", (row["id"], actor)).fetchone()
        funded = UNITS - row["available_units"]
        return {**data, "id": row["id"], "status": row["status"], "version": row["version"],
                "face_paise": row["face_paise"], "unit_price_paise": row["unit_price_paise"],
                "total_units": UNITS, "available_units": row["available_units"],
                "funded_units": funded, "my_units": own[0], "my_paid_paise": own[1],
                "my_payout_paise": own[2], "is_seller": row["seller"] == actor,
                "is_buyer": row["buyer"] == actor, "funding_visible": row["status"] in ("buyer_confirmed", "part_funded", "fully_funded")}

    def dashboard(self, actor):
        with self.accounts.db() as db:
            role = self.role(db, actor)
            if role == "msme":
                rows = db.execute("SELECT * FROM bridge_flow_invoices WHERE seller=? ORDER BY created DESC,id DESC", (actor,)).fetchall()
            elif role == "buyer":
                rows = db.execute("SELECT * FROM bridge_flow_invoices WHERE buyer=? ORDER BY created DESC,id DESC", (actor,)).fetchall()
            elif role == "investor":
                rows = db.execute("""SELECT DISTINCT i.* FROM bridge_flow_invoices i
                    LEFT JOIN bridge_flow_investments x ON x.invoice=i.id AND x.investor=?
                    WHERE i.status IN ('buyer_confirmed','part_funded','fully_funded') OR x.id IS NOT NULL
                    ORDER BY i.created DESC,i.id DESC""", (actor,)).fetchall()
            else:
                rows = []
            wallet = db.execute("SELECT cash_paise FROM bridge_flow_wallets WHERE owner=?", (actor,)).fetchone()
            return {"role": role, "cash_paise": wallet[0] if wallet else 0,
                    "invoices": [self.view(db, r, actor, role) for r in rows],
                    "mode": "simulation_only", "real_money_enabled": False,
                    "disclosure": "Virtual funds and simulated settlement only. Buyer confirmation is an in-app demo acknowledgement; email ownership, invoice authenticity, legal assignment and payment are not verified."}

    def choose_role(self, actor, role):
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            prior = self.role(db, actor)
            if prior and prior != role:
                raise HTTPException(409, "This account already has a business role. Use a separate account for each demo role.")
            db.execute("INSERT OR IGNORE INTO bridge_flow_roles VALUES(?,?)", (actor, role))
            db.execute("INSERT OR IGNORE INTO bridge_flow_wallets VALUES(?,?)",
                       (actor, STARTING_INVESTOR_CASH if role == "investor" else 0))
        return self.dashboard(actor)

    def create(self, actor, body):
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            self.role(db, actor, "msme")
            buyer = db.execute("SELECT u.id FROM users u JOIN bridge_flow_roles r ON r.owner=u.id AND r.role='buyer' WHERE u.email_digest=?",
                               (self.accounts.email_digest(body.buyer_email),)).fetchone()
            if buyer is None:
                raise HTTPException(422, "The buyer must first register and select the Buyer role using this email")
            if buyer[0] == actor:
                raise HTTPException(422, "Buyer and MSME must use separate accounts")
            ref = self.accounts.email_digest("flow:" + body.reference.casefold())
            if db.execute("SELECT 1 FROM bridge_flow_invoices WHERE seller=? AND reference_digest=?", (actor, ref)).fetchone():
                raise HTTPException(409, "This invoice reference is already listed")
            identifier = uuid.uuid4().hex
            face = body.face_rupees * 100
            price = (face * (10_000 - body.discount_bps) + 5_000_000) // 10_000_000
            if price < 1:
                raise HTTPException(422, "Unit price is too small")
            payload = json.dumps(body.model_dump(mode="json")).encode()
            db.execute("INSERT INTO bridge_flow_invoices VALUES(?,?,?,?,?,?,?,?,1,1000,?)",
                       (identifier, actor, buyer[0], ref, self.accounts.seal(payload, identifier + ":flow"),
                        face, price, "awaiting_buyer", int(time.time())))
            self.event(db, identifier, "listed", actor)
            return self.view(db, db.execute("SELECT * FROM bridge_flow_invoices WHERE id=?", (identifier,)).fetchone(), actor, "msme")

    def invoice(self, db, identifier):
        row = db.execute("SELECT * FROM bridge_flow_invoices WHERE id=?", (identifier,)).fetchone()
        if row is None:
            raise HTTPException(404, "Invoice not found")
        return row

    def decide(self, actor, identifier, body):
        if not body.acknowledge_simulation:
            raise HTTPException(422, "Acknowledge this is a simulated buyer confirmation")
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            self.role(db, actor, "buyer")
            row = self.invoice(db, identifier)
            if row["buyer"] != actor:
                raise HTTPException(404, "Invoice not found")
            if row["version"] != body.expected_version or row["status"] != "awaiting_buyer":
                raise HTTPException(409, "Invoice has changed or is no longer awaiting confirmation")
            status = "buyer_confirmed" if body.accept else "buyer_declined"
            db.execute("UPDATE bridge_flow_invoices SET status=?,version=version+1 WHERE id=?", (status, identifier))
            self.event(db, identifier, status, actor)
            return self.view(db, self.invoice(db, identifier), actor, "buyer")

    def invest(self, actor, identifier, body):
        if not body.acknowledge_simulation:
            raise HTTPException(422, "Acknowledge this is a virtual allocation")
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            self.role(db, actor, "investor")
            prior = db.execute("SELECT * FROM bridge_flow_investments WHERE investor=? AND request_id=?", (actor, body.request_id)).fetchone()
            if prior:
                if prior["invoice"] != identifier or prior["units"] != body.units:
                    raise HTTPException(409, "Request identifier was reused for a different investment")
                return self.view(db, self.invoice(db, identifier), actor, "investor")
            row = self.invoice(db, identifier)
            if row["status"] not in ("buyer_confirmed", "part_funded"):
                raise HTTPException(409, "Buyer confirmation is required before investor allocation")
            if row["version"] != body.expected_version or body.units > row["available_units"]:
                raise HTTPException(409, "Invoice availability changed; reload and try again")
            data = json.loads(self.accounts.unseal(row["payload"], identifier + ":flow"))
            if date.fromisoformat(data["due_date"]) <= date.today():
                raise HTTPException(409, "Invoice is past its due date")
            amount = row["unit_price_paise"] * body.units
            if db.execute("SELECT cash_paise FROM bridge_flow_wallets WHERE owner=?", (actor,)).fetchone()[0] < amount:
                raise HTTPException(409, "Not enough virtual funds")
            db.execute("UPDATE bridge_flow_wallets SET cash_paise=cash_paise-? WHERE owner=?", (amount, actor))
            db.execute("UPDATE bridge_flow_wallets SET cash_paise=cash_paise+? WHERE owner=?", (amount, row["seller"]))
            remaining = row["available_units"] - body.units
            db.execute("UPDATE bridge_flow_invoices SET available_units=?,status=?,version=version+1 WHERE id=?",
                       (remaining, "fully_funded" if remaining == 0 else "part_funded", identifier))
            db.execute("INSERT INTO bridge_flow_investments VALUES(?,?,?,?,?,0,?)",
                       (uuid.uuid4().hex, identifier, actor, body.units, amount, body.request_id))
            self.event(db, identifier, "virtual_funding", actor, amount)
            return self.view(db, self.invoice(db, identifier), actor, "investor")

    def settle(self, actor, identifier, body):
        if not body.acknowledge_simulation:
            raise HTTPException(422, "Acknowledge this is a simulated buyer payment")
        with self.accounts.db() as db:
            db.execute("BEGIN IMMEDIATE")
            self.role(db, actor, "buyer")
            row = self.invoice(db, identifier)
            if row["buyer"] != actor:
                raise HTTPException(404, "Invoice not found")
            if row["version"] != body.expected_version or row["status"] not in ("buyer_confirmed", "part_funded", "fully_funded"):
                raise HTTPException(409, "Invoice has changed or cannot be settled")
            investments = db.execute("SELECT * FROM bridge_flow_investments WHERE invoice=?", (identifier,)).fetchall()
            if not investments:
                raise HTTPException(409, "At least one investor allocation is required before this demo settlement")
            payout_total = 0
            for investment in investments:
                payout = row["face_paise"] * investment["units"] // UNITS
                payout_total += payout
                db.execute("UPDATE bridge_flow_wallets SET cash_paise=cash_paise+? WHERE owner=?", (payout, investment["investor"]))
                db.execute("UPDATE bridge_flow_investments SET payout_paise=? WHERE id=?", (payout, investment["id"]))
                self.event(db, identifier, "virtual_investor_payout", investment["investor"], payout)
            seller_remainder = row["face_paise"] - payout_total
            db.execute("UPDATE bridge_flow_wallets SET cash_paise=cash_paise+? WHERE owner=?", (seller_remainder, row["seller"]))
            db.execute("UPDATE bridge_flow_invoices SET status='settled',version=version+1 WHERE id=?", (identifier,))
            self.event(db, identifier, "virtual_buyer_settlement", actor, row["face_paise"])
            return self.view(db, self.invoice(db, identifier), actor, "buyer")


def flow(request: Request):
    return Flow(store(request))


@router.get("/dashboard")
def dashboard(request: Request, current=Depends(user)):
    return flow(request).dashboard(current["id"])


@router.post("/role")
def choose_role(body: RoleInput, request: Request, current=Depends(user)):
    return flow(request).choose_role(current["id"], body.role)


@router.post("/invoices", status_code=201)
def create_invoice(body: InvoiceInput, request: Request, current=Depends(user)):
    return flow(request).create(current["id"], body)


@router.post("/invoices/{identifier}/buyer-decision")
def buyer_decision(identifier: str, body: Decision, request: Request, current=Depends(user)):
    return flow(request).decide(current["id"], identifier, body)


@router.post("/invoices/{identifier}/investments", status_code=201)
def invest(identifier: str, body: Investment, request: Request, current=Depends(user)):
    return flow(request).invest(current["id"], identifier, body)


@router.post("/invoices/{identifier}/settlement")
def settle(identifier: str, body: Settlement, request: Request, current=Depends(user)):
    return flow(request).settle(current["id"], identifier, body)
