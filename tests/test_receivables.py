from datetime import date, timedelta
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from uqual.accounts import Accounts, AccountError
from uqual.api import create_app
from uqual.receivables import Applications, ApplicationInput, ReviewInput, CHECKS


@pytest.fixture
def workflow(tmp_path):
    accounts = Accounts(tmp_path / "vault")
    accounts.password_hash = lambda password, salt: password.encode()
    users = [
        accounts.register(name, name + "@example.test", "test-long-passphrase", "peer")["user"]["id"]
        for name in ["seller", "reviewer", "other"]
    ]
    app = Applications(accounts)
    with accounts.db() as db:
        db.execute("INSERT INTO finance_roles VALUES(?,'reviewer')", (users[1],))
    return accounts, app, *users


def draft(app, owner):
    return app.create(
        owner,
        ApplicationInput(
            business_name="Real seller",
            buyer_name="Buyer Ltd",
            reference="INV-001",
            face_rupees=100000,
            invoice_date=date.today(),
            due_date=date.today() + timedelta(days=30),
            consent=True,
        ),
    )


def submitted(app, owner):
    row = draft(app, owner)
    for kind in ["invoice", "delivery"]:
        app.add_document(owner, row["id"], kind, kind + ".pdf", b"%PDF-1.4\nprivate-financial-evidence")
    return app.submit(owner, row["id"])


def decision(version, action="complete_review"):
    return ReviewInput(
        expected_version=version,
        decision=action,
        notes="Manual review of submitted records only.",
        evidence_references="Uploaded documents and recorded review notes.",
        checks={k: "reviewed" for k in CHECKS},
    )


def test_real_application_review_never_enables_funding(workflow):
    accounts, app, seller, reviewer, _ = workflow
    row = submitted(app, seller)
    assert row["status"] == "submitted"
    assert len(row["documents"]) == 2
    assert app.list(reviewer, True)[0]["id"] == row["id"]
    reviewed = app.review(reviewer, row["id"], decision(row["version"]))
    assert reviewed["status"] == "partner_required"
    assert reviewed["funding_enabled"] is False and reviewed["third_party_verified"] is False
    assert len(reviewed["events"]) == 5
    assert b"private-financial-evidence" not in accounts.path.read_bytes()
    assert b"Real seller" not in accounts.path.read_bytes()
    with pytest.raises(HTTPException):
        app.review(reviewer, row["id"], decision(row["version"]))


def test_owner_isolation_reviewer_role_and_self_review(workflow):
    _, app, seller, reviewer, other = workflow
    row = submitted(app, seller)
    with pytest.raises(HTTPException):
        app.list(other, True)
    with pytest.raises(HTTPException):
        app.review(other, row["id"], decision(row["version"]))
    with pytest.raises(HTTPException):
        app.document(other, row["id"], row["documents"][0]["id"])
    with pytest.raises(HTTPException):
        app.add_document(reviewer, row["id"], "other", "x.pdf", b"%PDF-1.4")
    own = submitted(app, reviewer)
    with pytest.raises(HTTPException):
        app.review(reviewer, own["id"], decision(own["version"]))


def test_missing_evidence_and_more_information_roundtrip(workflow):
    _, app, seller, reviewer, _ = workflow
    row = draft(app, seller)
    with pytest.raises(HTTPException):
        app.submit(seller, row["id"])
    for kind in ["invoice", "delivery"]:
        app.add_document(seller, row["id"], kind, kind + ".pdf", b"%PDF-1.4")
    row = app.submit(seller, row["id"])
    again = app.submit(seller, row["id"])
    assert row["version"] == again["version"]
    row = app.review(reviewer, row["id"], decision(row["version"], "request_information"))
    assert row["status"] == "needs_information"
    app.add_document(seller, row["id"], "other", "x.pdf", b"%PDF-1.4\nmore")
    row = app.submit(seller, row["id"])
    row = app.review(reviewer, row["id"], decision(row["version"], "reject"))
    assert row["status"] == "rejected"
    with pytest.raises(HTTPException):
        app.submit(seller, row["id"])


def test_evidence_limits_duplicates_and_deletion(workflow):
    accounts, app, seller, _, _ = workflow
    row = draft(app, seller)
    for filename, source in [
        ("a.csv", b"%PDF-1.4"),
        ("a.pdf", b"not a pdf"),
        ("a.pdf", b"%PDF-" + b"x" * (10 * 1024 * 1024)),
    ]:
        with pytest.raises(HTTPException):
            app.add_document(seller, row["id"], "invoice", filename, source)
    app.add_document(seller, row["id"], "invoice", "a.pdf", b"%PDF-1.4")
    with pytest.raises(HTTPException):
        app.add_document(seller, row["id"], "invoice", "a.pdf", b"%PDF-1.4")
    with pytest.raises(HTTPException):
        draft(app, seller)
    accounts.delete_account(seller, "test-long-passphrase")
    with accounts.db() as db:
        assert db.execute("SELECT count(*) FROM finance_documents").fetchone()[0] == 0
        assert db.execute("SELECT count(*) FROM finance_events").fetchone()[0] == 0


def test_http_flow_authentication_and_review_permissions(workflow):
    accounts, _, seller, _, _ = workflow
    api = create_app()
    api.state.accounts = accounts
    client = TestClient(api)
    assert client.get("/v1/business/applications").status_code == 401
    token = accounts.login("seller@example.test", "test-long-passphrase", "peer")["token"]
    headers = {"Authorization": "Bearer " + token}
    body = ApplicationInput(
        business_name="Seller Ltd",
        buyer_name="Buyer Ltd",
        reference="API-001",
        face_rupees=50000,
        invoice_date=date.today(),
        due_date=date.today() + timedelta(days=30),
        consent=True,
    ).model_dump(mode="json")
    row = client.post("/v1/business/applications", json=body, headers=headers).json()
    assert row["status"] == "draft"
    for kind in ["invoice", "delivery"]:
        response = client.post(
            "/v1/business/applications/" + row["id"] + "/documents",
            headers=headers,
            data={"kind": kind},
            files={"file": ("a.pdf", b"%PDF-1.4\nproof", "application/pdf")},
        )
        assert response.status_code == 201
    assert (
        client.post("/v1/business/applications/" + row["id"] + "/submit", headers=headers).json()["status"]
        == "submitted"
    )
    assert client.get("/v1/business/review-queue", headers=headers).status_code == 403
    assert client.get("/v1/business/capabilities").json()["real_money"] is False


def test_auth_rate_limit_survives_reopening_and_keeps_peer_private(workflow):
    accounts, _, _, _, _ = workflow
    for _ in range(20):
        accounts.throttle("private-client-address")
    reopened = Accounts(accounts.path.parent)
    with pytest.raises(AccountError) as exc:
        reopened.throttle("private-client-address")
    assert exc.value.status == 429
    assert b"private-client-address" not in accounts.path.read_bytes()


def test_revisions_need_correct_owner_state_and_version(workflow):
    from uqual.receivables import RevisionInput

    accounts, app, seller, reviewer, other = workflow
    row = draft(app, seller)
    original = ApplicationInput(
        business_name="Updated seller",
        buyer_name="Buyer Ltd",
        reference="INV-001",
        face_rupees=150000,
        invoice_date=date.today(),
        due_date=date.today() + timedelta(days=45),
        consent=True,
    )
    revision = RevisionInput(expected_version=row["version"], application=original)
    with pytest.raises(HTTPException):
        app.revise(other, row["id"], revision)
    updated = app.revise(seller, row["id"], revision)
    assert updated["face_rupees"] == 150000 and updated["version"] == row["version"] + 1
    with pytest.raises(HTTPException):
        app.revise(seller, row["id"], revision)
    for kind in ["invoice", "delivery"]:
        app.add_document(seller, row["id"], kind, "a.pdf", b"%PDF-1.4")
    sent = app.submit(seller, row["id"])
    with pytest.raises(HTTPException):
        app.revise(seller, row["id"], RevisionInput(expected_version=sent["version"], application=original))


def test_launch_readiness_does_not_misrepresent_partner_availability(workflow):
    accounts, _, _, _, _ = workflow
    app = create_app()
    app.state.accounts = accounts
    response = TestClient(app).get("/health/launch").json()
    assert response["public_financial_launch_ready"] is False
    assert response["real_money_enabled"] is False
    assert len(response["blocking_items"]) >= 5


def test_incomplete_review_can_request_information_but_not_finish(workflow):
    from pydantic import ValidationError

    _, app, seller, reviewer, _ = workflow
    row = submitted(app, seller)
    body = dict(
        expected_version=row["version"],
        decision="request_information",
        notes="Missing independent buyer acceptance evidence.",
        evidence_references="Invoice and delivery files only.",
        checks={key: "not_checked" for key in CHECKS},
    )
    result = app.review(reviewer, row["id"], ReviewInput(**body))
    assert result["status"] == "needs_information"
    body["decision"] = "complete_review"
    with pytest.raises(ValidationError):
        ReviewInput(**body)
