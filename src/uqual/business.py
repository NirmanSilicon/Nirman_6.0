"""Isolated invoice-finance sandboxes. No real money, legal assignments or risk model."""
from datetime import date, timedelta
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, field_validator
from .personal_api import user, store

router = APIRouter(prefix='/v1/business', tags=['Invoice finance sandbox'])
UNITS = 1000


class InvoiceInput(BaseModel):
    model_config = ConfigDict(extra='forbid')
    reference: str = Field(min_length=1, max_length=60)
    business: str = Field(min_length=2, max_length=100)
    buyer: str = Field(min_length=2, max_length=100)
    face_rupees: int = Field(ge=10000, le=100000000)
    due_date: date
    discount_bps: int = Field(ge=10, le=3000)
    acknowledged: bool

    @field_validator('reference', 'business', 'buyer')
    @classmethod
    def nonempty(cls, value):
        if not value.strip():
            raise ValueError('Enter a non-blank value')
        return value.strip()


class Order(BaseModel):
    model_config = ConfigDict(extra='forbid')
    invoice_id: str = Field(min_length=1, max_length=64)
    units: int = Field(ge=1, le=UNITS)
    action: str = Field(pattern='^(buy|sell)$')
    request_id: str = Field(pattern=r'^[a-zA-Z0-9_-]{8,80}$')
    acknowledge_simulation: bool


class Engine:
    def __init__(self, accounts):
        self.accounts = accounts
        with accounts.db() as db:
            db.executescript('''
              CREATE TABLE IF NOT EXISTS bridge_wallet(owner TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                cash INTEGER NOT NULL CHECK(cash>=0));
              CREATE TABLE IF NOT EXISTS bridge_invoice(id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                reference_hash TEXT NOT NULL, metadata BLOB NOT NULL, face INTEGER NOT NULL, price INTEGER NOT NULL,
                available INTEGER NOT NULL CHECK(available BETWEEN 0 AND 1000), held INTEGER NOT NULL DEFAULT 0 CHECK(held BETWEEN 0 AND 1000),
                is_sample INTEGER NOT NULL, UNIQUE(owner,reference_hash));
              CREATE TABLE IF NOT EXISTS bridge_order(id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                request_id TEXT NOT NULL, payload BLOB NOT NULL, UNIQUE(owner,request_id));
            ''')

    def _add(self, db, owner, values, sample=False):
        identifier = uuid.uuid4().hex
        data = values.model_dump(mode='json')
        # Each unit represents 1/1000 of face value. Integer paise prevents float drift.
        face = values.face_rupees * 100
        price = (face * (10000-values.discount_bps) + 5000000) // 10000000
        if price < 1:
            raise HTTPException(422, 'Invoice unit price is too small')
        reference_hash = self.accounts.email_digest('invoice:' + values.reference.casefold())
        prior = db.execute('SELECT id FROM bridge_invoice WHERE owner=? AND reference_hash=?',
                           (owner, reference_hash)).fetchone()
        if prior:
            raise HTTPException(409, 'This invoice reference already exists in your sandbox')
        db.execute('INSERT INTO bridge_invoice VALUES(?,?,?,?,?,?,?,0,?)',
                   (identifier, owner, reference_hash, self.accounts.seal(json.dumps(data).encode(), identifier),
                    face, price, UNITS, int(sample)))
        return identifier

    def _init(self, db, owner):
        db.execute('INSERT OR IGNORE INTO bridge_wallet VALUES(?,?)', (owner, 10000000))
        if db.execute('SELECT 1 FROM bridge_invoice WHERE owner=?', (owner,)).fetchone():
            return
        for i, (business, buyer, amount, days, bps) in enumerate([
            ('Demo textiles', 'Example retail buyer', 250000, 45, 180),
            ('Demo packaging', 'Example manufacturing buyer', 180000, 60, 240),
            ('Demo food supply', 'Example hospitality buyer', 120000, 30, 120),
        ]):
            self._add(db, owner, InvoiceInput(reference=f'DEMO-{i+1}', business=business, buyer=buyer,
                face_rupees=amount, due_date=date.today()+timedelta(days=days), discount_bps=bps,
                acknowledged=True), True)

    def _view(self, row):
        data = json.loads(self.accounts.unseal(row['metadata'], row['id']))
        days = (date.fromisoformat(data['due_date']) - date.today()).days
        flags = ['No buyer confirmation', 'No GST/e-invoice verification', 'No assignment or duplicate-financing registry check']
        if days <= 0:
            flags.append('Due date reached: trading disabled')
        return {**data, 'id': row['id'], 'face_paise': row['face'], 'price_per_unit_paise': row['price'],
                'total_units': UNITS, 'available_units': row['available'], 'held_units': row['held'],
                'sample': bool(row['is_sample']), 'days_remaining': days, 'checks': flags,
                'verification_status': 'unverified', 'risk_score': None,
                'held_face_paise': row['face'] * row['held'] // UNITS,
                'held_quote_paise': row['price'] * row['held']}

    def dashboard(self, owner):
        with self.accounts.db() as db:
            db.execute('BEGIN IMMEDIATE')
            self._init(db, owner)
            invoices = [self._view(r) for r in db.execute('SELECT * FROM bridge_invoice WHERE owner=? ORDER BY rowid', (owner,))]
            orders = [json.loads(self.accounts.unseal(r['payload'], r['id'])) for r in db.execute(
                'SELECT * FROM bridge_order WHERE owner=? ORDER BY rowid DESC LIMIT 30', (owner,))]
            cash = db.execute('SELECT cash FROM bridge_wallet WHERE owner=?', (owner,)).fetchone()[0]
        return {'mode': 'simulation_only', 'real_money_enabled': False, 'cash_paise': cash,
                'invoices': invoices, 'orders': orders, 'portfolio_quote_paise': sum(i['held_quote_paise'] for i in invoices),
                'business_receivables_paise': sum(i['face_paise'] for i in invoices if not i['sample']),
                'disclosure': 'Private sandbox. Fictional counterparties, virtual funds and simulated allocations. No legal ownership, real investment, guaranteed return or liquidity.'}

    def create(self, owner, body):
        if not body.acknowledged:
            raise HTTPException(422, 'Acknowledge that this creates an unverified sandbox invoice')
        if not 0 < (body.due_date-date.today()).days <= 365:
            raise HTTPException(422, 'Choose a due date within the next 365 days')
        with self.accounts.db() as db:
            db.execute('BEGIN IMMEDIATE')
            self._init(db, owner)
            identifier = self._add(db, owner, body)
        return {'id': identifier, 'status': 'unverified_sandbox_listing'}

    def trade(self, owner, body):
        if not body.acknowledge_simulation:
            raise HTTPException(422, 'Confirm this is a virtual transaction')
        fingerprint = body.model_dump()
        with self.accounts.db() as db:
            db.execute('BEGIN IMMEDIATE')
            self._init(db, owner)
            prior = db.execute('SELECT * FROM bridge_order WHERE owner=? AND request_id=?', (owner,body.request_id)).fetchone()
            if prior:
                saved = json.loads(self.accounts.unseal(prior['payload'], prior['id']))
                if saved['request'] != fingerprint:
                    raise HTTPException(409, 'Request identifier was already used for another order')
                return saved
            row = db.execute('SELECT * FROM bridge_invoice WHERE id=? AND owner=?', (body.invoice_id,owner)).fetchone()
            if row is None:
                raise HTTPException(404, 'Invoice not found')
            view = self._view(row)
            if view['days_remaining'] <= 0:
                raise HTTPException(409, 'Invoice has reached its due date')
            if not row['is_sample']:
                raise HTTPException(409, 'Your submitted invoice needs partner verification. Only fictional market examples can be traded here.')
            amount = row['price'] * body.units
            balance = db.execute('SELECT cash FROM bridge_wallet WHERE owner=?', (owner,)).fetchone()[0]
            buying = body.action == 'buy'
            if buying and (body.units > row['available'] or amount > balance):
                raise HTTPException(409, 'Not enough available units or virtual funds')
            if not buying and body.units > row['held']:
                raise HTTPException(409, 'You cannot sell more units than you hold')
            delta = body.units if buying else -body.units
            db.execute('UPDATE bridge_invoice SET available=available-?,held=held+? WHERE id=?', (delta,delta,row['id']))
            db.execute('UPDATE bridge_wallet SET cash=cash+? WHERE owner=?', (-amount if buying else amount,owner))
            identifier = uuid.uuid4().hex
            result = {'id': identifier, 'request': fingerprint, 'action': body.action, 'units': body.units,
                      'amount_paise': amount, 'reference': view['reference'], 'mode': 'simulation_only',
                      'execution': 'Sandbox liquidity provider at original quote; no real market or guaranteed exit'}
            db.execute('INSERT INTO bridge_order VALUES(?,?,?,?)', (identifier,owner,body.request_id,
                       self.accounts.seal(json.dumps(result).encode(),identifier)))
        return result


def engine(request: Request):
    return Engine(store(request))


@router.get('/dashboard')
def dashboard(request: Request, current=Depends(user)):
    return engine(request).dashboard(current['id'])


@router.post('/invoices', status_code=201)
def create_invoice(body: InvoiceInput, request: Request, current=Depends(user)):
    return engine(request).create(current['id'], body)


@router.post('/orders', status_code=201)
def trade(body: Order, request: Request, current=Depends(user)):
    return engine(request).trade(current['id'], body)
