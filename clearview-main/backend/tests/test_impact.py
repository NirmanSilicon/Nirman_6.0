"""Deterministic formulas (IMP-3, IMP-4, QUA-1) checked against SRS Appendix B.3."""
from datetime import date, timedelta

from app.services.impact import (Delivery, MaterialSituation, OrderNeed, analyse_material, extra_cost_of_buying_later,
                                 order_value_exposed, production_shortfall_units, projected_stockout_date,
                                 shortfall_days, stock_cover_days)

TODAY = date(2026, 12, 1)


def test_srs_worked_example():
    # 9,000 kg held, 500 kg/day -> 18 days; biggest order due in 25 days -> about 7 days stopped.
    cover = stock_cover_days(9000, 500)
    assert cover == 18
    assert projected_stockout_date(TODAY, cover) == TODAY + timedelta(days=18)
    assert shortfall_days(25, cover) == 7


def test_formula_edges():
    assert stock_cover_days(100, 0) is None
    assert projected_stockout_date(TODAY, None) is None
    assert shortfall_days(10, 30) == 0
    assert shortfall_days(10, None) == 0
    assert production_shortfall_units(250, 12, 3000) == 0
    assert production_shortfall_units(250, 12, 0) == 250
    assert production_shortfall_units(10, 0, 0) == 0
    assert extra_cost_of_buying_later(125, 112, 3500) == 45500
    assert extra_cost_of_buying_later(100, 112, 10) == -120  # cheaper later is a saving, not hidden


def _orders():
    T = lambda n: TODAY + timedelta(days=n)  # noqa: E731
    return [
        OrderNeed("SO-A", "A", "P1", "Bottle", 250, 12, T(8), 600000),
        OrderNeed("SO-B", "B", "P2", "Can", 14, 250, T(14), 280000),
        OrderNeed("SO-C", "C", "P2", "Can", 12, 250, T(19), 240000),
        OrderNeed("SO-D", "D", "P1", "Bottle", 250, 12, T(25), 600000),
    ]


def test_order_value_exposed():
    assert order_value_exposed(_orders(), TODAY + timedelta(days=18)) == 840000
    assert order_value_exposed(_orders(), None) == 0


def test_analysis_with_delayed_delivery_matches_demo_story():
    late = Delivery("PO-1", "S1", "Supplier 1", 6000, TODAY + timedelta(days=5), delay_days=21, delay_event_id="EV")
    s = MaterialSituation("HDPE-01", "HDPE", "kg", on_hand=9000, plan_need=12500, deliveries=[late],
                          orders=_orders(), current_price=112, later_price=125, price_effective=TODAY + timedelta(days=10))
    a = analyse_material(s, TODAY)
    assert a["avg_daily_use"] == 500
    assert a["stock_cover_days"] == 18
    assert a["stockout_date"] == "2026-12-19"
    assert a["shortfall_days"] == 7
    assert a["gap_qty"] == 3500
    assert a["order_value_exposed"] == 840000
    assert a["exposed_order_refs"] == ["SO-C", "SO-D"]
    assert a["extra_cost_buying_later"] == 45500
    assert [d["ref"] for d in a["deliveries_not_counted"]] == ["PO-1"]
    by_ref = {o["ref"]: o for o in a["orders"]}
    assert by_ref["SO-D"]["units_short"] == 250
    assert by_ref["SO-C"]["units_short"] == 2
    assert by_ref["SO-A"]["units_short"] == 0


def test_on_time_delivery_is_counted():
    ok = Delivery("PO-1", "S1", "Supplier 1", 6000, TODAY + timedelta(days=5))
    s = MaterialSituation("HDPE-01", "HDPE", "kg", on_hand=9000, plan_need=12500, deliveries=[ok], orders=_orders())
    a = analyse_material(s, TODAY)
    assert a["stock_cover_days"] == 30
    assert a["shortfall_days"] == 0
    assert a["order_value_exposed"] == 0


def test_same_inputs_same_outputs():
    s = MaterialSituation("X", "X", "kg", on_hand=1234.5, plan_need=987.6, orders=_orders())
    assert analyse_material(s, TODAY) == analyse_material(s, TODAY)
