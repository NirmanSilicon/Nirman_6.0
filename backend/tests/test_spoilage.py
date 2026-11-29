"""Tests for the spoilage fraction and runway model (spec section 3.3 & 11.1)."""

from app.services.spoilage import (
    compute_runway,
    compute_spoilage_for_option,
    compute_spoilage_fraction,
    compute_transit_days,
)


class TestSpoilageModel:
    def test_transit_days(self):
        # (800 / 40 + 4) / 24 = 24 / 24 = 1.0
        assert abs(compute_transit_days(800, 40, 4) - 1.0) < 1e-6

    def test_s_within_bounds(self):
        for u in [0.0, 0.2, 0.5, 0.8, 1.0, 1.5, 3.0]:
            for d in [0.0, 50.0, 500.0, 1500.0]:
                s0 = min(0.10, 0.02 + 0.0001 * d)
                s = compute_spoilage_fraction(u, d)
                assert s >= s0 - 1e-9
                assert s <= 0.90 + 1e-9

    def test_s_non_decreasing_in_distance(self, config):
        prev = 0.0
        for d in [0, 50, 100, 300, 600, 1000]:
            res = compute_spoilage_for_option("nearly_ripe", d, 25.0, False, config)
            assert res["spoilage_fraction"] >= prev - 1e-4
            prev = res["spoilage_fraction"]

    def test_s_non_decreasing_in_temp_above_t_opt(self, config):
        prev = 0.0
        for temp in [13.5, 18.0, 25.0, 32.0, 40.0]:
            res = compute_spoilage_for_option("unripe", 400, temp, False, config)
            assert res["spoilage_fraction"] >= prev - 1e-4
            prev = res["spoilage_fraction"]

    def test_s_near_zero_utilisation_and_monotonic_at_u1(self):
        d = 100.0
        s0 = min(0.10, 0.02 + 0.0001 * d)
        s_near_zero = compute_spoilage_fraction(0.01, d)
        assert abs(s_near_zero - s0) < 0.005

        s_half = compute_spoilage_fraction(0.5, d)
        s_one = compute_spoilage_fraction(1.0, d)
        assert s_one > s_half

    def test_chilling_penalty_reduces_runway(self):
        r_normal = compute_runway(14.0, 13.5, 12.0, 12.5)
        r_chilled = compute_runway(14.0, 13.5, 12.0, 9.0)
        assert r_chilled < r_normal
        assert abs(r_chilled - 14.0 * 0.7) < 1e-6

    def test_u_gt_1_sets_feasible_false(self, config):
        # Ripe at 35°C has tiny runway; 2000km exceeds it easily
        res = compute_spoilage_for_option("ripe", 2000.0, 35.0, False, config)
        assert res["utilisation"] > 1.0
        assert res["feasible"] is False
        assert res["reason"] == "Transit time exceeds estimated runway"
