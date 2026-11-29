"""
End-to-End Assignment Lifecycle & Decoupling Regression Test Suite
----------------------------------------------------------------------------
Validates the complete dynamic assignment system for RootWhisper:
- Exactly ONE physical hardware node (ESP32_PORTABLE_01).
- Three botanical plant stations (TULSI_01, HIBISCUS_01, MONEYPLANT_01).
- Dynamic sequential assignment across all three plants.
- Immediate persistence and availability via GET /assignment.
- Telemetry ingestion preservation (packet plant_id strictly preserved).
- Historical readings isolation (reassignment preserves past records).
- Failed assignment resilience (invalid plants rejected, existing assignment retained).
"""

import os
import sys
from pathlib import Path

# Safe isolated file-based SQLite test database
TEST_DB_PATH = Path(__file__).resolve().parent / "test_lifecycle.db"
if TEST_DB_PATH.exists():
    try:
        TEST_DB_PATH.unlink()
    except Exception:
        pass

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"
os.environ["ENVIRONMENT"] = "testing"

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import unittest
from datetime import datetime, timezone
from fastapi.testclient import TestClient

from backend.app.database import Base, engine, SessionLocal, get_db
from backend.app.main import app
from backend.app.models.device import Device
from backend.app.models.telemetry import Telemetry
from backend.app.models.screening import ScreeningResult


class TestEndToEndAssignmentLifecycle(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        Base.metadata.create_all(bind=engine)
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
        if TEST_DB_PATH.exists():
            try:
                TEST_DB_PATH.unlink()
            except Exception:
                pass
        app.dependency_overrides.clear()

    def test_01_initial_fleet_composition(self):
        """1. Confirm only one physical device exists and is displayed once."""
        res = self.client.get("/api/v1/devices")
        self.assertEqual(res.status_code, 200)
        devices = res.json()
        
        hardware_nodes = [d for d in devices if d.get("is_hardware") or d["device_id"] == "ESP32_PORTABLE_01"]
        plant_stations = [d for d in devices if not d.get("is_hardware") and d["device_id"] != "ESP32_PORTABLE_01"]
        
        self.assertEqual(len(hardware_nodes), 1, "Exactly 1 physical hardware node must exist.")
        self.assertEqual(hardware_nodes[0]["device_id"], "ESP32_PORTABLE_01")
        self.assertEqual(len(plant_stations), 3, "Exactly 3 botanical plant stations must exist.")
        self.assertEqual(set(p["device_id"] for p in plant_stations), {"TULSI_01", "HIBISCUS_01", "MONEYPLANT_01"})

    def test_02_assign_tulsi_and_verify_telemetry(self):
        """2. Assign Tulsi; GET assignment must return TULSI_01; packet must store under TULSI_01."""
        # A. Assign to Tulsi
        assign_res = self.client.post("/api/v1/devices/ESP32_PORTABLE_01/assign", json={"plant_id": "TULSI_01"})
        self.assertEqual(assign_res.status_code, 200)
        self.assertEqual(assign_res.json()["assigned_plant_id"], "TULSI_01")
        self.assertEqual(assign_res.json()["status"], "ASSIGNED")

        # B. GET assignment check
        get_res = self.client.get("/api/v1/devices/ESP32_PORTABLE_01/assignment")
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["assigned_plant_id"], "TULSI_01")

        # C. Post telemetry under TULSI_01
        tele_payload = {
            "device_id": "ESP32_PORTABLE_01",
            "plant_id": "TULSI_01",
            "timestamp": "2026-11-29T06:00:00Z",
            "soil_moisture": 75.0,
            "ntc_adc": 580.0,
            "ntc_baseline_adc": 620.0,
            "ntc_delta_adc": -40.0,
            "thermal_trend": "WARMER",
            "ambient_temperature": 27.5,
            "humidity": 52.0,
            "light_intensity": 150.0,
            "is_simulated": False
        }
        post_tele = self.client.post("/api/v1/telemetry", json=tele_payload)
        self.assertEqual(post_tele.status_code, 200)
        self.assertEqual(post_tele.json()["plant_id"], "TULSI_01")
        self.assertEqual(post_tele.json()["device_id"], "ESP32_PORTABLE_01")

        # D. Verify query isolation
        latest_tulsi = self.client.get("/api/v1/telemetry/TULSI_01/latest")
        self.assertEqual(latest_tulsi.status_code, 200)
        self.assertEqual(latest_tulsi.json()["telemetry"]["plant_id"], "TULSI_01")
        self.assertEqual(latest_tulsi.json()["telemetry"]["soil_moisture_pct"], 75.0)

        # E. Hibiscus and Money Plant must NOT have received Tulsi's readings
        latest_hibiscus = self.client.get("/api/v1/telemetry/HIBISCUS_01/latest")
        self.assertEqual(latest_hibiscus.status_code, 404, "Hibiscus must have no readings yet.")

    def test_03_assign_hibiscus_and_verify_telemetry(self):
        """3. Assign Hibiscus; GET assignment must return HIBISCUS_01; packet must store under HIBISCUS_01."""
        # A. Assign to Hibiscus
        assign_res = self.client.post("/api/v1/devices/ESP32_PORTABLE_01/assign", json={"plant_id": "HIBISCUS_01"})
        self.assertEqual(assign_res.status_code, 200)
        self.assertEqual(assign_res.json()["assigned_plant_id"], "HIBISCUS_01")

        # B. GET assignment check
        get_res = self.client.get("/api/v1/devices/ESP32_PORTABLE_01/assignment")
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["assigned_plant_id"], "HIBISCUS_01")

        # C. Post telemetry under HIBISCUS_01
        tele_payload = {
            "device_id": "ESP32_PORTABLE_01",
            "plant_id": "HIBISCUS_01",
            "timestamp": "2026-11-29T06:05:00Z",
            "soil_moisture": 62.0,
            "ntc_adc": 610.0,
            "ntc_baseline_adc": 620.0,
            "ntc_delta_adc": -10.0,
            "thermal_trend": "STABLE",
            "ambient_temperature": 28.0,
            "humidity": 48.0,
            "light_intensity": 220.0,
            "is_simulated": False
        }
        post_tele = self.client.post("/api/v1/telemetry", json=tele_payload)
        self.assertEqual(post_tele.status_code, 200)
        self.assertEqual(post_tele.json()["plant_id"], "HIBISCUS_01")

        # D. Verify Hibiscus now has its own genuine telemetry
        latest_hibiscus = self.client.get("/api/v1/telemetry/HIBISCUS_01/latest")
        self.assertEqual(latest_hibiscus.status_code, 200)
        self.assertEqual(latest_hibiscus.json()["telemetry"]["plant_id"], "HIBISCUS_01")
        self.assertEqual(latest_hibiscus.json()["telemetry"]["soil_moisture_pct"], 62.0)

        # E. Verify Tulsi's historical record was NOT overwritten or relabeled
        latest_tulsi = self.client.get("/api/v1/telemetry/TULSI_01/latest")
        self.assertEqual(latest_tulsi.status_code, 200)
        self.assertEqual(latest_tulsi.json()["telemetry"]["plant_id"], "TULSI_01")
        self.assertEqual(latest_tulsi.json()["telemetry"]["soil_moisture_pct"], 75.0)

    def test_04_assign_moneyplant_and_verify_telemetry(self):
        """4. Assign Money Plant; GET assignment must return MONEYPLANT_01; packet must store under MONEYPLANT_01."""
        # A. Assign to Money Plant
        assign_res = self.client.post("/api/v1/devices/ESP32_PORTABLE_01/assign", json={"plant_id": "MONEYPLANT_01"})
        self.assertEqual(assign_res.status_code, 200)
        self.assertEqual(assign_res.json()["assigned_plant_id"], "MONEYPLANT_01")

        # B. GET assignment check
        get_res = self.client.get("/api/v1/devices/ESP32_PORTABLE_01/assignment")
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["assigned_plant_id"], "MONEYPLANT_01")

        # C. Post telemetry under MONEYPLANT_01
        tele_payload = {
            "device_id": "ESP32_PORTABLE_01",
            "plant_id": "MONEYPLANT_01",
            "timestamp": "2026-11-29T06:10:00Z",
            "soil_moisture": 82.0,
            "ntc_adc": 630.0,
            "ntc_baseline_adc": 620.0,
            "ntc_delta_adc": 10.0,
            "thermal_trend": "COOLER",
            "ambient_temperature": 26.8,
            "humidity": 55.0,
            "light_intensity": 180.0,
            "is_simulated": False
        }
        post_tele = self.client.post("/api/v1/telemetry", json=tele_payload)
        self.assertEqual(post_tele.status_code, 200)
        self.assertEqual(post_tele.json()["plant_id"], "MONEYPLANT_01")

        # D. Verify Money Plant latest telemetry
        latest_money = self.client.get("/api/v1/telemetry/MONEYPLANT_01/latest")
        self.assertEqual(latest_money.status_code, 200)
        self.assertEqual(latest_money.json()["telemetry"]["plant_id"], "MONEYPLANT_01")
        self.assertEqual(latest_money.json()["telemetry"]["soil_moisture_pct"], 82.0)

        # E. Confirm history endpoints for all three plants remain separate and chronological
        tulsi_hist = self.client.get("/api/v1/telemetry/TULSI_01/history")
        hibiscus_hist = self.client.get("/api/v1/telemetry/HIBISCUS_01/history")
        money_hist = self.client.get("/api/v1/telemetry/MONEYPLANT_01/history")

        self.assertEqual(tulsi_hist.json()["count"], 1)
        self.assertEqual(tulsi_hist.json()["history"][0]["telemetry"]["plant_id"], "TULSI_01")

        self.assertEqual(hibiscus_hist.json()["count"], 1)
        self.assertEqual(hibiscus_hist.json()["history"][0]["telemetry"]["plant_id"], "HIBISCUS_01")

        self.assertEqual(money_hist.json()["count"], 1)
        self.assertEqual(money_hist.json()["history"][0]["telemetry"]["plant_id"], "MONEYPLANT_01")

    def test_05_invalid_assignment_rejection_and_retention(self):
        """5. Confirm invalid assignment rejected with 400 and does NOT silently change active plant."""
        # Current active plant is MONEYPLANT_01 from test_04
        bad_res = self.client.post("/api/v1/devices/ESP32_PORTABLE_01/assign", json={"plant_id": "ROSE_01"})
        self.assertEqual(bad_res.status_code, 400)
        self.assertIn("Invalid plant_id", bad_res.json()["detail"])

        # Confirm assignment was retained
        get_res = self.client.get("/api/v1/devices/ESP32_PORTABLE_01/assignment")
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()["assigned_plant_id"], "MONEYPLANT_01", "Must retain MONEYPLANT_01.")


if __name__ == "__main__":
    unittest.main()
