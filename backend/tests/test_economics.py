"""Tests for the economics engine and recommendation rules (spec section 3 & 11.1)."""

import pytest

from app.services.economics import (
    compute_market_option,
    compute_recommendation,
    recommend_for_class,
)


class TestFormulaFixture:
    """Fixture from spec 11.1 calling the economics function with injected s and TC."""

    @pytest.mark.parametrize(
        "cls_name,q,mp_base,s,tc,expected_profit",
        [
            ("unripe", 300, 20, 0.03, 150, 5670),
            ("unripe", 300, 30, 0.04, 900, 7740),
            ("ripe", 300, 20, 0.03, 150, 5670),
            ("ripe", 300, 30, 0.35, 900, 4950),
        ],
    )
    def test_formula_with_injected_s_and_tc(
        self, config, cls_name, q, mp_base, s, tc, expected_profit
    ):
        # Set price_multiplier=1.0 in a local copy so MP equals the fixture MP directly
        cfg = {
            **config,
            "classes": {
                **config["classes"],
                cls_name: {**config["classes"][cls_name], "price_multiplier": 1.0},
            },
        }
        market = {"name": "Fixture", "price_per_kg": mp_base, "distance_km": 15, "reefer": False}
        res = compute_market_option(
            cls_name,
            q,
            market,
            ambient_temp_c=25.0,
            config=cfg,
            spoilage_override=s,
            tc_override=tc,
        )
        assert abs(res["profit"] - expected_profit) < 0.01


class TestRecommendations:
    def test_ripe_long_distant_no_reefer_recommends_local(self, config):
        res = recommend_for_class(
            "ripe",
            300.0,
            {"name": "Local", "price_per_kg": 20, "distance_km": 15, "reefer": False},
            {"name": "Distant", "price_per_kg": 30, "distance_km": 800, "reefer": False},
            30.0,
            config,
        )
        assert res["options"]["distant"]["feasible"] is False
        assert res["recommendation"] == "local"

    def test_unripe_high_distant_price_with_reefer_recommends_distant(self, config):
        res = recommend_for_class(
            "unripe",
            300.0,
            {"name": "Local", "price_per_kg": 20, "distance_km": 15, "reefer": False},
            {
                "name": "Distant",
                "price_per_kg": 35,
                "distance_km": 600,
                "reefer": True,
                "reefer_setpoint_c": 13.5,
            },
            30.0,
            config,
        )
        assert res["recommendation"] == "distant"

    def test_similar_profit_note(self, config):
        res = recommend_for_class(
            "unripe",
            300.0,
            {"name": "Local", "price_per_kg": 20, "distance_km": 15, "reefer": False},
            {"name": "Near", "price_per_kg": 20, "distance_km": 15, "reefer": False},
            13.5,
            config,
        )
        assert res["confidence_note"] == "Similar profit: choose by convenience"

    def test_both_non_positive_yields_hold_or_process(self, config):
        res = recommend_for_class(
            "ripe",
            100.0,
            {"name": "Local", "price_per_kg": 0.1, "distance_km": 100, "reefer": False},
            {"name": "Distant", "price_per_kg": 0.1, "distance_km": 800, "reefer": False},
            40.0,
            config,
        )
        assert res["recommendation"] == "hold_or_process"
        assert "Loss expected in both markets" in (res["confidence_note"] or "")

    def test_uplift_non_negative(self, config):
        res = compute_recommendation(
            {"unripe": 200.0, "nearly_ripe": 500.0, "ripe": 300.0},
            {"name": "Local", "price_per_kg": 20, "distance_km": 15, "reefer": False},
            {
                "name": "Distant",
                "price_per_kg": 30,
                "distance_km": 800,
                "reefer": True,
                "reefer_setpoint_c": 11.0,
            },
            30.0,
            config,
        )
        assert res["totals"]["uplift_vs_best_single_market"] >= 0.0
