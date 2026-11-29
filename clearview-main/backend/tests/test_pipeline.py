"""End-to-end checks of the demo journey on the synthetic business."""
import io

import pytest
from openpyxl import Workbook


def _alert(c):
    today = c.get("/api/today").json()
    return today, today["priority"]


def test_signin_required(client):
    assert client.get("/api/today").status_code == 401
    assert client.get("/api/auth/state").json()["initialized"] is False


def test_passcode_rules(client):
    assert client.post("/api/auth/setup", json={"passcode": "short"}).status_code == 422
    r = client.post("/api/auth/setup", json={"passcode": "longenough1"})
    assert r.status_code == 200
    assert client.post("/api/auth/login", json={"passcode": "wrong-one"}).status_code == 401
    assert client.post("/api/auth/login", json={"passcode": "longenough1"}).status_code == 200


def test_demo_alert_numbers(demo):
    today, p = _alert(demo)
    assert p is not None and p["material_code"] == "HDPE-01"
    assert p["stock_cover_days"] == 18
    assert p["stockout_date"] == "2026-12-19"
    assert p["shortfall_days"] == 7
    assert p["order_value_exposed"] == 1080000
    assert p["extra_cost_buying_later"] == 45500
    assert p["baseline_cover_days"] == 30
    assert {e["event_id"] for e in p["events"]} == {"EV-WX-GJ-01", "EV-PR-PE-01"}  # rain + price batched (IMP-7)
    # Only HDPE crosses a threshold; LDPE is matched by the price event but is safe.
    assert [a["material_code"] for a in today["alerts"]] == ["HDPE-01"]
    assert "LDPE-01" in [w["material_code"] for w in today["watching"]]
    # The labelling rule is a notice, not an alert; cotton and Kerala rain do not touch this business.
    feed = demo.get("/api/feed").json()
    status = {i["event_id"]: i["match"]["status"] for i in feed["items"]}
    assert status["EV-PO-EPR-01"] == "notice"
    assert status["EV-PR-CT-01"] == "no_link"
    assert status["EV-WX-KL-01"] == "no_link"
    assert status["EV-OLD-DSL-01"] == "history"
    assert "EV-RU-AS-01" not in status and "EV-CO-GST-01" not in status  # unverified / contradicted held back


def test_options_are_from_quotes_only(demo):
    _, p = _alert(demo)
    imp = demo.get(f"/api/impacts/{p['id']}").json()
    opts = {o["key"]: o for o in imp["data"]["options"]}
    assert set(opts) == {"do_nothing", "buy_now_SUP-02", "split", "wait_review"}
    assert opts["buy_now_SUP-02"]["total_cost"] == 3500 * 116
    assert opts["split"]["suppliers"][0]["code"] == "SUP-03" and opts["split"]["suppliers"][0]["quantity"] == 2000
    assert opts["split"]["total_cost"] == 2000 * 114 + 1500 * 116
    # The flooded regular supplier is never offered as an alternative.
    assert all(s["code"] != "SUP-01" for o in opts.values() for s in o["suppliers"])
    assert opts["do_nothing"]["consequences"]["order_value_exposed"] == 1080000
    assert imp["data"]["recommended"] == "split"
    assert imp["data"]["provisional"] is False


def test_bad_rows_rejected_and_reported(demo):
    imports = demo.get("/api/imports").json()
    sheets = {s["name"]: s for s in imports[0]["sheets"]}
    assert sheets["Stock Register"]["rejected"] == 1
    assert sheets["Vendors"]["rejected"] == 1
    assert sheets["Sales Orders"]["rejected"] == 1
    csv = demo.get(f"/api/imports/{imports[0]['id']}/error-report").text
    assert "negative" in csv and "duplicate_key" in csv and "unknown_product" in csv


def test_tonnes_converted_to_kg(demo):
    ops = demo.get("/api/operations").json()
    sup = next(s for s in ops["suppliers"] if s["code"] == "SUP-01")
    assert sup["incoming"][0]["quantity"] == 6000
    assert sup["status"] == "affected"


def test_reimport_is_idempotent(demo):
    from app.db import SessionLocal
    from app.services import demo_data, ingestion
    from app.config import today
    db = SessionLocal()
    import os
    from app.config import settings
    from app import models as m
    first = db.get(m.ImportRecord, 1)
    with open(os.path.join(settings.quarantine_dir, first.source_hash + ".xlsx"), "rb") as fh:
        same_bytes = fh.read()  # the exact file uploaded before
    rec = ingestion.stage(db, "again.xlsx", "", same_bytes)
    rec.mapping = first.mapping
    db.commit()
    ingestion.validate(db, rec)
    assert ingestion.commit(db, rec)["status"] == "already_imported"
    db.close()


def test_decision_and_learning(demo):
    _, p = _alert(demo)
    r = demo.post(f"/api/impacts/{p['id']}/decide",
                  json={"option_key": "split", "choice": "accept", "reason": "Cannot risk MediLife order"})
    assert r.status_code == 200
    d = r.json()
    assert "Purchase request" in d["draft"] and d["evidence"]["analysis"]["shortfall_days"] == 7
    decisions = demo.get("/api/decisions").json()
    assert len(decisions) == 2  # the synthetic earlier one plus this one
    prefs = demo.get("/api/preferences").json()
    assert [x["key"] for x in prefs] == ["prefers_avoiding_stockouts"]
    assert prefs[0]["state"] == "proposed"  # not active until the owner confirms (LRN-4)
    today, _ = _alert(demo)
    assert today["priority"] is None  # decided alerts leave the Today queue


def test_defer_needs_date(demo):
    _, p = _alert(demo)
    assert demo.post(f"/api/impacts/{p['id']}/decide", json={"choice": "defer"}).status_code == 400
    assert demo.post(f"/api/impacts/{p['id']}/decide", json={"choice": "accept"}).status_code == 400


def test_feed_request_carries_no_business_data(demo, fake_orchestrator):
    business_words = {"shakti", "polypack", "hdpe", "gujarat polychem", "cuttack", "medilife"}
    for req in fake_orchestrator:
        blob = str(req).lower()
        assert not any(w in blob for w in business_words), req


def test_targeted_search_whitelist(demo):
    from app.db import SessionLocal
    from app.services.outbound import OutboundBlocked, propose_targeted_search
    db = SessionLocal()
    with pytest.raises(OutboundBlocked):
        propose_targeted_search(db, "x", {"supplier_name": "Gujarat Polychem Traders"})
    with pytest.raises(OutboundBlocked):
        propose_targeted_search(db, "x", {"material_category": "Shakti secret blend"})
    ok = propose_targeted_search(db, "x", {"material_category": "HDPE", "region_state": "Odisha"})
    assert ok.status == "proposed"
    db.close()


def _ask(c, text):
    import json
    with c.stream("POST", "/api/ask", json={"text": text}) as r:
        events = [json.loads(line[6:]) for line in r.iter_lines() if line.startswith("data: ")]
    text = "".join(e["text"] for e in events if e["type"] == "token")
    rep = [e for e in events if e["type"] == "replace"]
    return (rep[-1]["text"] if rep else text), events


def test_ask_stock_uses_engine_numbers(demo):
    answer, events = _ask(demo, "How long will HDPE last?")
    assert "18 days" in answer and "₹10.8 lakh" in answer
    assert events[0]["card"]["stock_cover_days"] == 18


def test_ask_owner_statement_is_unverified(demo):
    answer, events = _ask(demo, "Gujarat Polychem told me they are shutting down in six months")
    assert events[0]["intent"] == "report_event"
    assert "not as a verified fact" in answer
    from app.db import SessionLocal
    from app import models as m
    db = SessionLocal()
    obs = db.query(m.Observation).one()
    assert obs.source == "user_statement" and obs.verification_status == "unverified"
    db.close()


def test_ask_search_needs_approval(demo):
    _, events = _ask(demo, "Search online for other HDPE suppliers")
    prop = events[0]["proposal"]
    assert prop["fields"] == {"material_category": "HDPE", "region_state": "Odisha"}
    r = demo.post(f"/api/ask/search/{prop['id']}", json={"approve": False})
    assert r.json()["status"] == "declined"
    log = demo.get("/api/privacy").json()["outbound_log"]
    assert log[0]["status"] == "declined"


def test_onboarding_conversation(authed):
    s = authed.get("/api/onboarding").json()
    assert s["question"]["key"] == "owner_name"
    s = authed.post("/api/onboarding/answer", json={"key": "owner_name", "text": "My name is Rakesh"}).json()
    assert s["question"]["key"] == "business_name" and "Rakesh" in s["question"]["text"]
    s = authed.post("/api/onboarding/answer", json={"key": "business_name", "text": "Shakti Polypack"}).json()
    s = authed.post("/api/onboarding/answer", json={"key": "sector", "values": ["manufacturing"]}).json()
    assert s["pending_confirmation"]["key"] == "sector"  # consequential: confirm first (ONB-7)
    s = authed.post("/api/onboarding/confirm", json={"key": "sector", "accept": True}).json()
    s = authed.post("/api/onboarding/answer", json={"key": "subtype", "text": "not sure really"}).json()
    assert s["pending_confirmation"]["value"] == "unknown"  # never inferred (ONB-10)
    s = authed.post("/api/onboarding/confirm", json={"key": "subtype", "accept": True}).json()
    s = authed.post("/api/onboarding/answer", json={"key": "products", "text": "bottles, jerry cans and pouches"}).json()
    s = authed.post("/api/onboarding/answer", json={"key": "location", "text": "Cuttack"}).json()
    assert s["question"]["key"] == "location" and "state" in s["question"]["text"].lower()
    s = authed.post("/api/onboarding/answer", json={"key": "location", "text": "Odisha"}).json()
    assert s["pending_confirmation"]["value"] == {"city": "Cuttack", "state": "Odisha"}
    s = authed.post("/api/onboarding/confirm", json={"key": "location", "accept": True}).json()
    s = authed.post("/api/onboarding/answer", json={"key": "materials", "values": ["HDPE", "PP"]}).json()
    s = authed.post("/api/onboarding/skip", json={"key": "main_suppliers"}).json()
    s = authed.post("/api/onboarding/answer", json={"key": "customer_sectors", "text": "food and pharma companies"}).json()
    s = authed.post("/api/onboarding/answer", json={"key": "cash_for_purchases", "text": "about 5 lakh"}).json()
    assert s["pending_confirmation"]["value"] == 500000
    s = authed.post("/api/onboarding/confirm", json={"key": "cash_for_purchases", "accept": True}).json()
    assert s["question"]["key"] == "records"
    assert s["progress"]["done"] == 8


def test_upload_rejects_bad_files(authed):
    r = authed.post("/api/imports", files={"file": ("notes.exe", b"MZ...", "application/octet-stream")})
    assert r.json()["detail"]["code"] == "unsupported_type"
    r = authed.post("/api/imports", files={"file": ("x.xlsx", b"not a zip", "application/octet-stream")})
    assert r.json()["detail"]["code"] == "password_or_corrupt"


def test_csv_mapping_flow(authed):
    wb = Workbook()
    ws = wb.active
    ws.title = "stock"
    ws.append(["Code", "Item", "Unit", "Qty on hand"])
    ws.append(["HDPE-01", "HDPE resin", "kg", "1,200"])
    buf = io.BytesIO()
    wb.save(buf)
    r = authed.post("/api/imports", files={"file": ("stock.xlsx", buf.getvalue(), "application/octet-stream")})
    rec = r.json()
    sheet = rec["mapping"]["sheets"][0]
    assert sheet["category"] == "inventory"
    fields = {k: v["field"] for k, v in sheet["columns"].items()}
    assert fields["Qty on hand"] == "quantity"
    r = authed.put(f"/api/imports/{rec['id']}/mapping", json={"sheets": rec["mapping"]["sheets"]})
    assert r.json()["report"]["sheets"][0]["accepted"] == 1
    r = authed.post(f"/api/imports/{rec['id']}/commit")
    assert r.json()["status"] == "committed"


def test_open_questions_get_an_overview(demo):
    a1, e1 = _ask(demo, "hello")
    a2, e2 = _ask(demo, "will my company survive?")
    assert e1[0]["intent"] == e2[0]["intent"] == "overview"
    assert "HDPE" in a2 and "profit" in a2  # names the real risk and what it cannot know
    assert any("AT RISK" in f for f in e2[0]["facts"])


def test_off_topic_is_redirected(demo):
    answer, events = _ask(demo, "will you marry me?")
    assert events[0]["intent"] == "off_topic"
    assert "outside what I can help with" in answer and "lakh" not in answer
