"""Finance module and live external signals."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "orchestrator"))


def _ask(c, text):
    from tests.test_pipeline import _ask as ask
    return ask(c, text)


# --- Finance ---------------------------------------------------------------------------

def test_finance_needs_signin(client):
    assert client.get("/api/finance/dashboard").status_code == 401


def test_empty_workspace_has_no_invented_money(authed):
    d = authed.get("/api/finance/dashboard").json()["data"]
    assert d["actual"]["annualTurnover"] == 0 and d["actual"]["verifiedInvoicesCount"] == 0
    assert authed.get("/api/finance/revenue").json()["data"] == []  # nothing seeded behind the owner's back


def test_demo_ledgers_go_through_import(demo):
    sheets = {s["name"]: s for i in demo.get("/api/imports").json() for s in i["sheets"]}
    assert sheets["Sales Invoices"]["accepted"] == 8
    assert sheets["Expenses"]["accepted"] == 12 and sheets["Expenses"]["rejected"] == 1  # "Capex" is refused


def test_demo_profit_and_loss(demo):
    a = demo.get("/api/finance/dashboard").json()["data"]["actual"]
    # 8 invoices: gross 44,10,000 less discounts 64,200 = net 43,45,800
    assert a["grossTurnover"] == 4410000 and a["discounts"] == 64200 and a["annualTurnover"] == 4345800
    assert a["cogs"] == 1120000 + 120000 + 520000 + 125000 + 86000 + 90000
    assert a["operatingExpenses"] == 68000 + 45000 + 52000 + 95000 + 74000 + 42000
    assert a["grossProfit"] == a["annualTurnover"] - a["cogs"]
    assert a["netProfit"] == round(a["ebitda"] * 0.75, 2)
    assert a["receivables"] == 894000 + round(894000 * 0.18)  # the last invoice is unpaid
    pnl = demo.get("/api/finance/profit-loss").json()["data"]
    assert pnl["sections"][-1]["items"][-1]["amount"] == a["netProfit"]


def test_order_margin_and_price_risk(demo):
    orders = {o["orderNo"]: o for o in demo.get("/api/finance/order-profitability").json()["data"]}
    assert orders["SO-2411"]["estimatedMaterialCost"] == round(250 * (12 * 112 + 0.3 * 260), 2)
    insights = demo.get("/api/finance/insights").json()["data"]
    risk = next(i for i in insights if i["tag"] == "Margin risk")
    assert "45,500" in risk["detail"]  # same figure as the HDPE alert: 3,500 kg x Rs 13


def test_manual_entries_and_reset(demo):
    r = demo.post("/api/finance/expenses", json={"date": "2026-11-20", "category": "Freight", "classification": "Operating",
                                                 "vendor_name": "Local tempo", "description": "Urgent delivery", "amount": 5000})
    assert r.json()["ok"]
    assert demo.post("/api/finance/expenses", json={"date": "2026-11-20", "category": "X", "classification": "Capex",
                                                    "vendor_name": "Y", "amount": 1}).status_code == 422
    assert demo.post("/api/finance/reset-demo").json()["ok"]
    assert len(demo.get("/api/finance/expenses").json()["data"]) == 12


def test_overview_uses_finance(demo):
    answer, events = _ask(demo, "will my company survive?")
    assert any("net turnover" in f for f in events[0]["facts"])
    assert "turnover" in answer and "loans" in answer


# --- Live signals (no network: sample data) -------------------------------------------

def test_weather_levels_follow_imd_categories():
    import live
    assert live.level(70, 10, 30) == "heavy_rain"
    assert live.level(120, 10, 30) == "very_heavy_rain"
    assert live.level(210, 10, 30) == "extremely_heavy_rain"
    assert live.level(5, 70, 30) == "gale"
    assert live.level(0, 10, 46) == "heat_wave"
    assert live.level(10, 20, 33) == "normal"


def test_weather_event_matches_supplier_city(demo):
    import live
    dates = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
    calm = {"time": dates, "precipitation_sum": [0] * 4, "wind_gusts_10m_max": [10] * 4, "temperature_2m_max": [30] * 4}
    storm = {**calm, "precipitation_sum": [0, 130, 20, 0]}
    data = [{"daily": storm if h["id"] == "haldia" else calm} for h in live.HUBS]
    events = live.weather_events(live.parse_weather(data))
    assert len(events) == 1 and events[0]["geography"] == ["Haldia"]
    assert events[0]["expected_effect"] == {"kind": "logistics_delay", "min_days": 2, "max_days": 4}
    from app.db import SessionLocal
    from app.services import engine, twin
    db = SessionLocal()
    res = engine.match_item(events[0], twin.load(db), engine.facts(db))
    db.close()
    assert res["status"] == "affects" and res["suppliers"] == ["SUP-02"]  # Eastern Polymers Depot, Haldia


def test_news_corroboration_needs_two_publishers():
    import live
    a = {"title": "HDPE prices rise as polyethylene supply tightens", "link": "a", "outlet": "Paper A (Economy)",
         "official": False, "published": None, "materials": ["HDPE"], "topics": ["price"], "places": []}
    b = {**a, "title": "Polyethylene supply tightens, HDPE prices rise further", "outlet": "Paper B (Industry)", "link": "b"}
    same_paper = {**a, "outlet": "Paper A (Commodities)", "link": "c"}
    assert live.corroborate([a, same_paper])[0]["status"] == "unverified"  # two sections of one paper
    assert live.corroborate([a, b])[0]["status"] == "corroborated"
    lone = {**a, "title": "Something else entirely happened here"}
    items = live.news_events(live.corroborate([a, b]) + live.corroborate([lone]))
    assert len(items) == 1 and items[0]["expected_effect"] == {"kind": "news_notice"}  # unverified never routed


def test_rss_parsing_keeps_only_tagged_headlines():
    import live
    rss = b"""<?xml version="1.0"?><rss><channel>
      <item><title>Cyclone warning shuts Paradeep port for two days</title><link>https://x/1</link></item>
      <item><title>Cricket team wins the series</title><link>https://x/2</link></item>
      <item><title>Polypropylene import duty cut announced</title><link>https://x/3</link></item>
    </channel></rss>"""
    items = live.parse_feed(rss, {"name": "Test paper"})
    assert [i["title"] for i in items] == ["Cyclone warning shuts Paradeep port for two days",
                                           "Polypropylene import duty cut announced"]
    assert "Paradeep" in items[0]["places"] and "weather" in items[0]["topics"]
    assert "PP" in items[1]["materials"] and "policy" in items[1]["topics"]


def test_live_notice_never_becomes_an_alert(demo):
    from app.db import SessionLocal
    from app.services import engine, twin
    item = {"event_id": "LIVE-NEWS-x", "event_type": "news", "expected_effect": {"kind": "news_notice"},
            "affected_materials": ["HDPE"], "sectors": ["price"], "geography": ["Surat"]}
    db = SessionLocal()
    res = engine.match_item(item, twin.load(db), engine.facts(db))
    db.close()
    assert res["status"] == "notice" and {r["code"] for r in res["reasons"]} == {"uses_material", "supplier_in_area"}
