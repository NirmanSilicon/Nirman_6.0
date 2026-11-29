"""Tests for stacking plan and single-lot Wastage Shield checks (spec sections 3.5, 8, 11.1)."""

from app.services.lot_check import check_single_lot
from app.services.stacking import compute_stacking_plan


class TestStackingPlan:
    def test_ripe_crates_always_in_tier3(self):
        crates = [
            {"id": "A", "weight_kg": 100, "dominant_class": "unripe"},
            {"id": "B", "weight_kg": 120, "dominant_class": "ripe"},
            {"id": "C", "weight_kg": 80, "dominant_class": "nearly_ripe"},
            {"id": "D", "weight_kg": 50, "composition": {"unripe": 0.8, "ripe": 0.2}},
        ]
        result = compute_stacking_plan(crates)
        assert "B" in result["tiers"]["tier_3_top"]
        assert "D" in result["tiers"]["tier_3_top"]
        assert any("Local sale only" in w for w in result["warnings"])

    def test_tier_counts_differ_by_at_most_one(self):
        crates = [
            {"id": f"C{i}", "weight_kg": 40 - i, "dominant_class": "unripe"}
            for i in range(7)
        ]
        result = compute_stacking_plan(crates)
        counts = [len(t) for t in result["tiers"].values()]
        assert max(counts) - min(counts) <= 1
        # Heaviest crates should be in tier 1
        assert "C0" in result["tiers"]["tier_1_floor"]

    def test_empty_crates(self):
        result = compute_stacking_plan([])
        assert result["tiers"]["tier_1_floor"] == []
        assert result["warnings"] == []


class TestSingleLotCheck:
    def test_ripe_share_over_5pct_flagged(self, config):
        res = check_single_lot(
            {"unripe": 0.5, "nearly_ripe": 0.4, "ripe": 0.1},
            distance_km=500,
            ambient_temp_c=25,
            reefer=True,
            config=config,
            reefer_setpoint_c=11.0,
        )
        assert "Not recommended for long haul as one lot" in res["status_text"]

    def test_approved_for_long_shipping(self, config):
        res = check_single_lot(
            {"unripe": 0.8, "nearly_ripe": 0.2, "ripe": 0.0},
            distance_km=400,
            ambient_temp_c=30,
            reefer=True,
            config=config,
            reefer_setpoint_c=13.5,
        )
        assert res["status"] == "approved"
        assert res["status_text"] == "Approved for long shipping"
