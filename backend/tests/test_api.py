"""API integration and HTTP 422 validation tests (spec sections 6.2, 6.3, 9)."""

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers.advisor import router as advisor_router
from app.routers.config_router import router as config_router
from app.routers.farm import router as farm_router
from app.routers.passport import router as passport_router

try:
    from app.main import app as _app
except ModuleNotFoundError:
    # Allow running router/schema tests in environments without opencv-python-headless
    _app = FastAPI()
    _app.include_router(farm_router)
    _app.include_router(advisor_router)
    _app.include_router(passport_router)
    _app.include_router(config_router)

client = TestClient(_app)


class TestConfigEndpoint:
    def test_get_config(self):
        resp = client.get("/config")
        assert resp.status_code == 200
        data = resp.json()
        assert "classes" in data
        assert set(data["classes"].keys()) == {"unripe", "nearly_ripe", "ripe"}


class TestFarmAnalyzeEndpoint:
    def test_analyze_success(self):
        payload = {
            "scans": [
                {
                    "detections": [
                        {"class": "ripe", "confidence": 0.87, "bbox": [0.1, 0.1, 0.3, 0.3]},
                        {"class": "near_ripe", "confidence": 0.82, "bbox": [0.2, 0.2, 0.4, 0.4]},
                        {"class": "unripe", "confidence": 0.78, "bbox": [0.3, 0.3, 0.5, 0.5]},
                    ]
                }
            ],
            "total_weight_kg": 1000,
        }
        resp = client.post("/farm/analyze", json=payload)
        assert resp.status_code == 200
        body = resp.json()
        assert abs(sum(body["shares"].values()) - 1.0) < 0.001
        assert body["counts"]["nearly_ripe"] == 1

    def test_negative_weight_rejected_422(self):
        payload = {
            "scans": [{"detections": [{"class": "ripe", "confidence": 0.9}]}],
            "total_weight_kg": -10,
        }
        resp = client.post("/farm/analyze", json=payload)
        assert resp.status_code == 422


class TestAdvisorEndpointValidation:
    def _base_payload(self):
        return {
            "quantities_kg": {"unripe": 200, "nearly_ripe": 500, "ripe": 300},
            "ambient_temp_c": 30,
            "local": {"name": "Local mandi", "price_per_kg": 20, "distance_km": 15, "reefer": False},
            "distant": {
                "name": "Distant market",
                "price_per_kg": 30,
                "distance_km": 800,
                "reefer": True,
                "reefer_setpoint_c": 11,
            },
        }

    def test_recommend_success(self):
        resp = client.post("/advisor/recommend", json=self._base_payload())
        assert resp.status_code == 200
        body = resp.json()
        assert "per_class" in body
        assert "totals" in body
        assert body["totals"]["uplift_vs_best_single_market"] >= 0

    def test_invalid_quantity_keys_rejected_422(self):
        payload = self._base_payload()
        payload["quantities_kg"] = {"unripe": 500, "semi_ripe": 500}
        resp = client.post("/advisor/recommend", json=payload)
        assert resp.status_code == 422

    def test_negative_quantity_rejected_422(self):
        payload = self._base_payload()
        payload["quantities_kg"]["ripe"] = -5
        resp = client.post("/advisor/recommend", json=payload)
        assert resp.status_code == 422

    def test_negative_distance_rejected_422(self):
        payload = self._base_payload()
        payload["local"]["distance_km"] = -1
        resp = client.post("/advisor/recommend", json=payload)
        assert resp.status_code == 422

    def test_non_positive_price_rejected_422(self):
        payload = self._base_payload()
        payload["distant"]["price_per_kg"] = 0
        resp = client.post("/advisor/recommend", json=payload)
        assert resp.status_code == 422

    def test_temperature_out_of_range_rejected_422(self):
        payload = self._base_payload()
        payload["ambient_temp_c"] = 60
        resp = client.post("/advisor/recommend", json=payload)
        assert resp.status_code == 422

        payload2 = self._base_payload()
        payload2["ambient_temp_c"] = -10
        resp2 = client.post("/advisor/recommend", json=payload2)
        assert resp2.status_code == 422


class TestPassportEndpoint:
    def test_passport_with_temperature_deviation_and_whatsapp_length(self):
        payload = {
            "farmer_name": "Asha Patil",
            "destination_market": {
                "name": "Distant market",
                "price_per_kg": 30,
                "distance_km": 800,
                "reefer": False,
            },
            "quantities_kg": {"unripe": 700, "nearly_ripe": 300, "ripe": 0},
            "ambient_temp_c": 32,
            "shares": {"unripe": 0.7, "nearly_ripe": 0.3, "ripe": 0.0},
            "total_weight_kg": 1000,
            "crates": [
                {"id": "C1", "weight_kg": 50, "dominant_class": "unripe"},
                {"id": "C2", "weight_kg": 40, "dominant_class": "nearly_ripe"},
                {"id": "C3", "weight_kg": 30, "dominant_class": "unripe"},
            ],
        }
        resp = client.post("/passport", json=payload)
        assert resp.status_code == 200
        body = resp.json()
        assert body["lot_id"].startswith("ISH-")
        assert len(body["whatsapp_text"]) < 1000
        assert body["passport"]["temperature"]["temperature_warning"] is not None
        assert "shrinks" in body["passport"]["temperature"]["temperature_warning"]
        assert body["passport"]["stacking"] is not None
