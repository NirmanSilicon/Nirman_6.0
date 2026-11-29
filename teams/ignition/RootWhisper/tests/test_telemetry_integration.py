"""Comprehensive integration tests for RootWhisper ESP32 telemetry pipeline."""

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from datetime import datetime, timezone
from fastapi import HTTPException
from backend.app.database import SessionLocal
from backend.app.models.telemetry import Telemetry
from backend.app.models.device import Device
from backend.app.routers.telemetry import (
    ingest_sensor_telemetry,
    get_latest_telemetry,
    get_telemetry_history,
)
from backend.app.schemas.telemetry import TelemetryIngestRequest


def run_all_tests():
    db = SessionLocal()
    print("[1/8] Testing valid Phase 6 flat payload ingestion...", flush=True)
    payload = TelemetryIngestRequest(
        device_id="ESP32_PORTABLE_01",
        plant_id="TULSI_01",
        timestamp="2026-11-29T01:05:00Z",
        soil_moisture=45.0,
        ntc_adc=580.4,
        ntc_baseline_adc=620.0,
        ntc_delta_adc=-39.6,
        thermal_trend="CONSISTENTLY WARMER",
        ambient_temperature=24.2,
        humidity=58.0,
        light_intensity=18450.0,
        is_simulated=True
    )
    res = ingest_sensor_telemetry(payload, db)
    assert res.device_id == "ESP32_PORTABLE_01"
    assert res.plant_id == "TULSI_01"
    assert res.soil_moisture_pct == 45.0
    assert res.ntc_adc == 580.4
    assert res.thermal_trend == "CONSISTENTLY WARMER"
    assert res.screening_output in ["NORMAL", "POSSIBLE WATER-STRESS INDICATION", "INCONCLUSIVE"]
    print("      -> PASS: Telemetry ingested, ID:", res.telemetry_id, flush=True)

    print("[2/8] Testing retrieval of latest telemetry for TULSI_01...", flush=True)
    latest = get_latest_telemetry(device_id="TULSI_01", include_simulated=True, db=db)
    assert "telemetry" in latest
    t = latest["telemetry"]
    assert t["device_id"] == "ESP32_PORTABLE_01"
    assert t["plant_id"] == "TULSI_01"
    assert t["soil_moisture_pct"] == 45.0
    assert t["ntc_adc"] is not None and t["ntc_adc"] > 0
    assert t["thermal_trend"] in ["CONSISTENTLY WARMER", "SLIGHTLY WARMER", "STABLE"]
    print("      -> PASS: Latest record matched plant_id TULSI_01 correctly.", flush=True)

    print("[3/8] Testing retrieval of latest telemetry for ESP32_PORTABLE_01...", flush=True)
    latest_dev = get_latest_telemetry(device_id="ESP32_PORTABLE_01", include_simulated=True, db=db)
    assert latest_dev["telemetry"]["device_id"] == "ESP32_PORTABLE_01"
    print("      -> PASS: Query by hardware node ESP32_PORTABLE_01 succeeded.", flush=True)

    print("[4/8] Testing duplicate submission within 2 seconds...", flush=True)
    dup_res = ingest_sensor_telemetry(payload, db)
    assert "Duplicate submission acknowledged" in dup_res.scientific_reason
    assert dup_res.telemetry_id == res.telemetry_id
    print("      -> PASS: Duplicate submission safely handled without duplicate row.", flush=True)

    print("[5/8] Testing invalid device ID rejection...", flush=True)
    try:
        bad_dev_payload = TelemetryIngestRequest(
            device_id="INVALID_DEVICE_XYZ",
            plant_id="TULSI_01",
            soil_moisture=45.0,
            ntc_adc=580.4,
            ambient_temperature=24.2,
            humidity=58.0,
            light_intensity=18450.0
        )
        ingest_sensor_telemetry(bad_dev_payload, db)
        assert False, "Should have raised HTTPException 400"
    except HTTPException as e:
        assert e.status_code == 400
        assert "Unknown device_id" in str(e.detail)
        print("      -> PASS: Correctly rejected with 400 Bad Request.", flush=True)

    print("[6/8] Testing invalid plant ID rejection...", flush=True)
    try:
        bad_plant_payload = TelemetryIngestRequest(
            device_id="ESP32_PORTABLE_01",
            plant_id="CACTUS_99",
            soil_moisture=45.0,
            ntc_adc=580.4,
            ambient_temperature=24.2,
            humidity=58.0,
            light_intensity=18450.0
        )
        ingest_sensor_telemetry(bad_plant_payload, db)
        assert False, "Should have raised HTTPException 400"
    except HTTPException as e:
        assert e.status_code == 400
        assert "Invalid plant_id" in str(e.detail)
        print("      -> PASS: Correctly rejected with 400 Bad Request.", flush=True)

    print("[7/8] Testing out-of-range sensor values (soil moisture > 100%)...", flush=True)
    try:
        bad_sm_payload = TelemetryIngestRequest(
            device_id="ESP32_PORTABLE_01",
            plant_id="HIBISCUS_01",
            soil_moisture=120.0,
            ntc_adc=580.4,
            ambient_temperature=24.2,
            humidity=58.0,
            light_intensity=18450.0
        )
        ingest_sensor_telemetry(bad_sm_payload, db)
        assert False, "Should have raised HTTPException 422"
    except HTTPException as e:
        assert e.status_code == 422
        assert "soil_moisture" in str(e.detail)
        print("      -> PASS: Correctly rejected with 422 Unprocessable Entity.", flush=True)

    print("[8/8] Testing negative light lux value...", flush=True)
    try:
        bad_lux_payload = TelemetryIngestRequest(
            device_id="ESP32_PORTABLE_01",
            plant_id="MONEYPLANT_01",
            soil_moisture=45.0,
            ntc_adc=580.4,
            ambient_temperature=24.2,
            humidity=58.0,
            light_intensity=-5.0
        )
        ingest_sensor_telemetry(bad_lux_payload, db)
        assert False, "Should have raised HTTPException 422"
    except HTTPException as e:
        assert e.status_code == 422
        assert "light_intensity" in str(e.detail)
        print("      -> PASS: Correctly rejected with 422 Unprocessable Entity.", flush=True)

    from backend.app.routers.devices import get_device_assignment, set_device_assignment, DeviceAssignmentRequest

    print("[9/10] Testing portable node plant assignment query...", flush=True)
    assignment = get_device_assignment("ESP32_PORTABLE_01", db=db)
    assert assignment["device_id"] == "ESP32_PORTABLE_01"
    assert "assigned_plant_id" in assignment
    print(f"       -> PASS: Current assignment is '{assignment['assigned_plant_id']}'.", flush=True)

    print("[10/10] Testing explicit plant assignment switch to HIBISCUS_01...", flush=True)
    set_res = set_device_assignment("ESP32_PORTABLE_01", DeviceAssignmentRequest(plant_id="HIBISCUS_01"), db=db)
    assert set_res["status"] == "ASSIGNED"
    assert set_res["assigned_plant_id"] == "HIBISCUS_01"
    # Verify assignment query reflects updated plant
    updated_assignment = get_device_assignment("ESP32_PORTABLE_01", db=db)
    assert updated_assignment["assigned_plant_id"] == "HIBISCUS_01"
    # Reassign back to TULSI_01
    set_device_assignment("ESP32_PORTABLE_01", DeviceAssignmentRequest(plant_id="TULSI_01"), db=db)
    print("       -> PASS: Explicit plant assignment switch and acknowledgement verified.", flush=True)

    # History retrieval test
    hist = get_telemetry_history(device_id="TULSI_01", include_simulated=True, limit=10, db=db)
    assert hist["count"] >= 1
    print("\n>>> ALL 10 SOFTWARE INTEGRATION TESTS PASSED 100% SUCCESFULLY! <<<", flush=True)
    db.close()

if __name__ == "__main__":
    run_all_tests()
