"""Tests for detection aggregation (spec section 4.2 & 11.1)."""

import pytest

from app.services.aggregate import aggregate_detections


def _make_scans(detections_list: list[tuple[str, float]]) -> list[dict]:
    """Wrap a list of (class, confidence) pairs into FarmAnalyzeRequest scan structure."""
    return [
        {
            "detections": [
                {"class": cls_name, "confidence": conf, "bbox": [0.1, 0.1, 0.2, 0.2]}
                for cls_name, conf in detections_list
            ]
        }
    ]


class TestAggregateDetections:
    def test_basic_split_and_sum_to_one(self):
        dets = [("ripe", 0.90)] * 30 + [("near_ripe", 0.80)] * 50 + [("unripe", 0.70)] * 20
        result = aggregate_detections(_make_scans(dets), 1000.0)
        assert result["counts"]["ripe"] == 30
        assert result["counts"]["nearly_ripe"] == 50
        assert result["counts"]["unripe"] == 20
        assert abs(sum(result["shares"].values()) - 1.0) < 0.001

    def test_shares_sum_to_one_non_round(self):
        dets = [("ripe", 0.85)] * 3 + [("unripe", 0.60)] * 7 + [("nearly_ripe", 0.75)] * 1
        result = aggregate_detections(_make_scans(dets), 500.0)
        assert abs(sum(result["shares"].values()) - 1.0) < 0.001

    def test_uncertain_excluded_from_shares(self):
        """Detections in [0.35, 0.50) are counted as uncertain and excluded from percentages."""
        dets = [("ripe", 0.90)] * 10 + [("ripe", 0.40)] * 5
        result = aggregate_detections(_make_scans(dets), 100.0)
        assert result["counts"]["ripe"] == 10
        assert result["counts"]["uncertain"] == 5
        assert result["shares"]["ripe"] == 1.0
        assert abs(result["uncertain_share"] - 5 / 15) < 0.001

    def test_below_035_discarded(self):
        """Detections below 0.35 are discarded completely."""
        dets = [("ripe", 0.90)] * 10 + [("ripe", 0.34)] * 5
        result = aggregate_detections(_make_scans(dets), 100.0)
        assert result["counts"]["ripe"] == 10
        assert result["counts"]["uncertain"] == 0
        assert result["uncertain_share"] == 0.0

    def test_confident_total_zero_raises_clear_error(self):
        dets = [("ripe", 0.20)] * 5 + [("unripe", 0.40)] * 2
        with pytest.raises(ValueError, match="No confident"):
            aggregate_detections(_make_scans(dets), 100.0)

    def test_uncertain_banner_and_min_fruits_warnings(self):
        dets = [("ripe", 0.90)] * 5 + [("ripe", 0.40)] * 5
        result = aggregate_detections(_make_scans(dets), 100.0)
        assert result["uncertain_share"] == 0.5
        assert any("Many fruits could not be classified confidently" in w for w in result["warnings"])
        assert any("Too few fruits detected" in w for w in result["warnings"])

    def test_quantities_proportional_to_shares(self):
        dets = [("ripe", 0.90)] * 3 + [("nearly_ripe", 0.80)] * 5 + [("unripe", 0.70)] * 2
        result = aggregate_detections(_make_scans(dets), 1000.0)
        assert result["quantities_kg"]["ripe"] == 300.0
        assert result["quantities_kg"]["nearly_ripe"] == 500.0
        assert result["quantities_kg"]["unripe"] == 200.0
