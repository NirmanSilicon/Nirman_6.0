from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from uqual.accounts import Accounts
from uqual.api import create_app
from uqual.business import Engine, InvoiceInput, Order

PASSWORD = 'test-business-passphrase-123'

@pytest.fixture
def setup(tmp_path):
    accounts = Accounts(tmp_path / 'vault')
    accounts.password_hash = lambda password, salt: password.encode()  # isolate invoice accounting from scrypt cost
    a = accounts.register('Alice', 'a@example.test', PASSWORD, 'one')['user']['id']
    b = accounts.register('Bob', 'b@example.test', PASSWORD, 'two')['user']['id']
    return accounts, Engine(accounts), a, b


def order(invoice, key='request_001', units=10, action='buy'):
    return Order(invoice_id=invoice, request_id=key, units=units, action=action, acknowledge_simulation=True)


def test_buy_sell_conservation_and_idempotency(setup):
    accounts, engine, owner, _ = setup
    before = engine.dashboard(owner)
    inv = before['invoices'][0]
    assert before['cash_paise'] == 10000000
    bought = engine.trade(owner, order(inv['id']))
    assert engine.trade(owner, order(inv['id'])) == bought
    after = engine.dashboard(owner)
    assert after['cash_paise'] == before['cash_paise'] - inv['price_per_unit_paise']*10
    assert after['invoices'][0]['held_units'] == 10
    assert after['invoices'][0]['available_units'] == 990
    with pytest.raises(HTTPException) as exc:
        engine.trade(owner, order(inv['id'], units=11))
    assert exc.value.status_code == 409
    engine.trade(owner, order(inv['id'], 'request_002', action='sell'))
    final = engine.dashboard(owner)
    assert final['cash_paise'] == before['cash_paise']
    assert final['invoices'][0]['held_units'] == 0
    assert len(final['orders']) == 2
    assert b'Demo textiles' not in accounts.path.read_bytes()


def test_owner_isolation_and_cascade(setup):
    accounts, engine, owner, other = setup
    inv = engine.dashboard(owner)['invoices'][0]
    with pytest.raises(HTTPException) as exc:
        engine.trade(other, order(inv['id']))
    assert exc.value.status_code == 404
    assert engine.dashboard(other)['cash_paise'] == 10000000
    accounts.delete_account(owner, PASSWORD)
    with accounts.db() as db:
        for table in ['bridge_wallet', 'bridge_invoice', 'bridge_order']:
            assert db.execute(f'SELECT count(*) FROM {table} WHERE owner=?', (owner,)).fetchone()[0] == 0


def test_insufficient_funds_oversell_and_due_date(setup):
    accounts, engine, owner, _ = setup
    inv = engine.dashboard(owner)['invoices'][0]
    for request in [order(inv['id'], units=1000), order(inv['id'], action='sell')]:
        with pytest.raises(HTTPException):
            engine.trade(owner, request)
    assert engine.dashboard(owner)['cash_paise'] == 10000000
    with accounts.db() as db:
        row = db.execute('SELECT * FROM bridge_invoice WHERE id=?', (inv['id'],)).fetchone()
        import json
        value = json.loads(accounts.unseal(row['metadata'], inv['id']))
        value['due_date'] = str(date.today())
        db.execute('UPDATE bridge_invoice SET metadata=? WHERE id=?', (accounts.seal(json.dumps(value).encode(), inv['id']), inv['id']))
    with pytest.raises(HTTPException):
        engine.trade(owner, order(inv['id']))


def test_invoice_validation_duplicate_and_no_self_financing(setup):
    _, engine, owner, _ = setup
    body = InvoiceInput(reference='private-001', business='My business', buyer='Example buyer',
        face_rupees=100000, due_date=date.today()+timedelta(days=30), discount_bps=150, acknowledged=True)
    created = engine.create(owner, body)
    with pytest.raises(HTTPException):
        engine.create(owner, body)
    with pytest.raises(HTTPException):
        engine.trade(owner, order(created['id']))
    with pytest.raises(HTTPException):
        engine.create(owner, body.model_copy(update={'reference':'old','due_date':date.today()}))
    invoice = next(i for i in engine.dashboard(owner)['invoices'] if i['id']==created['id'])
    assert invoice['risk_score'] is None
    assert invoice['verification_status'] == 'unverified'


def test_concurrent_duplicate_buy_is_once(setup):
    _, engine, owner, _ = setup
    inv = engine.dashboard(owner)['invoices'][0]
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda _: engine.trade(owner, order(inv['id'])), range(4)))
    assert len({r['id'] for r in results}) == 1
    assert engine.dashboard(owner)['invoices'][0]['held_units'] == 10


def test_business_api_requires_personal_session(setup):
    accounts, _, _, _ = setup
    app = create_app()
    app.state.accounts = accounts
    client = TestClient(app)  # Do not enter lifespan: model artifacts are unrelated to these endpoints.
    assert client.get('/v1/business/dashboard').status_code == 401
    assert client.get('/v1/business/dashboard', headers={'Authorization':'Bearer developer-key'}).status_code == 401
    session = accounts.login('a@example.test', PASSWORD, 'three')
    headers = {'Authorization':'Bearer '+session['token']}
    response = client.get('/v1/business/dashboard', headers=headers)
    assert response.status_code == 200
    assert response.json()['real_money_enabled'] is False
    invoice = response.json()['invoices'][0]
    response = client.post('/v1/business/orders', headers=headers, json=order(invoice['id']).model_dump())
    assert response.status_code == 201
    assert response.json()['amount_paise'] == invoice['price_per_unit_paise']*10
    bad = order(invoice['id']).model_dump()
    bad['units'] = -1
    assert client.post('/v1/business/orders', headers=headers, json=bad).status_code == 422
    bad['units'] = 1
    bad['acknowledge_simulation'] = False
    assert client.post('/v1/business/orders', headers=headers, json=bad).status_code == 422


def test_concurrent_orders_cannot_overdraw_and_survive_restart(setup):
    accounts, engine, owner, _ = setup
    inv = engine.dashboard(owner)['invoices'][0]
    def buy(key):
        try:
            return engine.trade(owner, order(inv['id'], key, units=400))
        except HTTPException as exc:
            return exc.status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        result = list(pool.map(buy, ['request_one', 'request_two']))
    assert sum(isinstance(r, dict) for r in result) == 1
    assert 409 in result
    reopened = Engine(Accounts(accounts.path.parent))
    after = reopened.dashboard(owner)
    assert after['cash_paise'] == 10000000 - 400*inv['price_per_unit_paise']
    assert after['invoices'][0]['available_units'] + after['invoices'][0]['held_units'] == 1000
    assert after['invoices'][0]['held_units'] == 400
