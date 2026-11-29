"""Cross-account invoice demo: buyer gate, allocation, settlement, and role isolation."""
from datetime import date, timedelta

import pytest
from fastapi import HTTPException

from uqual.accounts import Accounts
from uqual.bridge_flow import Decision, Flow, Investment, InvoiceInput, Settlement


@pytest.fixture
def actors(tmp_path):
    accounts = Accounts(tmp_path / "vault")
    accounts.password_hash = lambda password, salt: password.encode()
    seller = accounts.register("Seller", "seller@example.test", "test-password-12345", "seller")["user"]["id"]
    buyer = accounts.register("Buyer", "buyer@example.test", "test-password-12345", "buyer")["user"]["id"]
    investor = accounts.register("Investor", "investor@example.test", "test-password-12345", "investor")["user"]["id"]
    other = accounts.register("Other", "other@example.test", "test-password-12345", "other")["user"]["id"]
    flow = Flow(accounts)
    for actor, role in [(seller, "msme"), (buyer, "buyer"), (investor, "investor"), (other, "buyer")]:
        flow.choose_role(actor, role)
    return flow, seller, buyer, investor, other


def invoice_body(buyer_email="buyer@example.test"):
    return InvoiceInput(reference="INV-001", business="Demo supplier", buyer_email=buyer_email,
                        face_rupees=100000, due_date=date.today() + timedelta(days=45),
                        discount_bps=200, acknowledge_simulation=True)


def test_buyer_gate_fractional_funding_and_settlement(actors):
    flow, seller, buyer, investor, other = actors
    created = flow.create(seller, invoice_body())
    identifier = created["id"]
    assert created["status"] == "awaiting_buyer"
    assert flow.dashboard(investor)["invoices"] == []
    with pytest.raises(HTTPException) as error:
        flow.invest(investor, identifier, Investment(expected_version=1, units=100,
                    request_id="request-001", acknowledge_simulation=True))
    assert error.value.status_code == 409
    with pytest.raises(HTTPException) as error:
        flow.decide(other, identifier, Decision(expected_version=1, accept=True, acknowledge_simulation=True))
    assert error.value.status_code == 404
    confirmed = flow.decide(buyer, identifier, Decision(expected_version=1, accept=True, acknowledge_simulation=True))
    assert confirmed["status"] == "buyer_confirmed"
    assert flow.dashboard(investor)["invoices"][0]["id"] == identifier
    assert "buyer_email" not in flow.dashboard(investor)["invoices"][0]
    funded = flow.invest(investor, identifier, Investment(expected_version=2, units=100,
                         request_id="request-001", acknowledge_simulation=True))
    assert funded["status"] == "part_funded" and funded["my_units"] == 100
    assert funded["available_units"] == 900
    assert flow.dashboard(seller)["cash_paise"] == funded["my_paid_paise"]
    again = flow.invest(investor, identifier, Investment(expected_version=2, units=100,
                        request_id="request-001", acknowledge_simulation=True))
    assert again["my_units"] == 100
    paid = flow.settle(buyer, identifier, Settlement(expected_version=3, acknowledge_simulation=True))
    assert paid["status"] == "settled"
    assert flow.dashboard(investor)["invoices"][0]["my_payout_paise"] == 1_000_000
    assert flow.dashboard(seller)["cash_paise"] == funded["my_paid_paise"] + 9_000_000
    with pytest.raises(HTTPException) as error:
        flow.settle(buyer, identifier, Settlement(expected_version=4, acknowledge_simulation=True))
    assert error.value.status_code == 409


def test_decline_and_role_binding(actors):
    flow, seller, buyer, investor, _ = actors
    with pytest.raises(HTTPException) as error:
        flow.choose_role(seller, "investor")
    assert error.value.status_code == 409
    created = flow.create(seller, invoice_body())
    flow.decide(buyer, created["id"], Decision(expected_version=1, accept=False, acknowledge_simulation=True))
    assert flow.dashboard(investor)["invoices"] == []
    with pytest.raises(HTTPException) as error:
        flow.create(investor, invoice_body())
    assert error.value.status_code == 403


def test_registered_buyer_required(actors):
    flow, seller, *_ = actors
    with pytest.raises(HTTPException) as error:
        flow.create(seller, invoice_body("missing@example.test"))
    assert error.value.status_code == 422
