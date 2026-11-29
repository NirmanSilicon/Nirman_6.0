"""Telemetry ingestion and query router."""

from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_

from backend.app.database import get_db
from backend.app.config import ACTIVE_DEVICES, VALID_PLANT_IDS, DEFAULT_PORTABLE_DEVICE_ID
from backend.app.models.device import Device
from backend.app.models.telemetry import Telemetry
from backend.app.models.screening import ScreeningResult
from backend.app.schemas.telemetry import TelemetryIngestRequest, ScreeningResponse
from backend.app.services.data_validator import validate_telemetry_payload
from backend.app.services.feature_calc import calculate_vpd_kpa, calculate_delta_t_c
from backend.app.services.screener import evaluate_water_stress

router = APIRouter(prefix="/api/v1/telemetry", tags=["telemetry"])


@router.post("", response_model=ScreeningResponse)
def ingest_sensor_telemetry(payload: TelemetryIngestRequest, db: Session = Depends(get_db)):
    """
    Standard ingestion endpoint for ESP32 portable hardware node (ESP32_PORTABLE_01)
    and monitored plants (TULSI_01, HIBISCUS_01, MONEYPLANT_01).

    Accepts both:
    1. Phase 6 flat payload:
       device_id, plant_id, timestamp, soil_moisture, ntc_adc, ntc_baseline_adc,
       ntc_delta_adc, thermal_trend, ambient_temperature, humidity, light_intensity
    2. Legacy nested payload:
       device_id, readings, diagnostics
    """
    # 1. Device and Plant identification
    device_id = payload.device_id.upper()
    if device_id not in ACTIVE_DEVICES and device_id != DEFAULT_PORTABLE_DEVICE_ID:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown device_id '{payload.device_id}'. Registered devices: {list(ACTIVE_DEVICES.keys())}"
        )

    # Resolve target plant ID:
    # Priority 1: Submitted plant_id in the packet must be preserved and not overwritten
    existing_dev = db.query(Device).filter(Device.device_id == device_id).first()
    if payload.plant_id and payload.plant_id.strip():
        plant_id = payload.plant_id.upper().strip()
    elif existing_dev and existing_dev.assigned_plant_id:
        plant_id = existing_dev.assigned_plant_id.upper().strip()
    elif device_id in VALID_PLANT_IDS:
        plant_id = device_id
    else:
        plant_id = "TULSI_01"  # Default fallback if unspecified

    if plant_id not in VALID_PLANT_IDS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid plant_id '{plant_id}'. Valid plants: {VALID_PLANT_IDS}"
        )

    # Note: Telemetry ingestion honors incoming validated plant_id without mutating
    # the device's persistent assignment in `existing_dev.assigned_plant_id`.
    # Explicit assignment is controlled exclusively by POST /api/v1/devices/{device_id}/assign.

    # 2. Timestamp resolution
    recorded_time = datetime.now(timezone.utc)
    if payload.timestamp:
        try:
            ts_str = payload.timestamp.replace("Z", "+00:00")
            parsed_ts = datetime.fromisoformat(ts_str)
            if parsed_ts.tzinfo is None:
                parsed_ts = parsed_ts.replace(tzinfo=timezone.utc)
            recorded_time = parsed_ts
        except Exception:
            pass  # Fallback to server arrival time

    # 3. Ensure device and plant records exist
    device = db.query(Device).filter(Device.device_id == device_id).first()
    if not device:
        dev_meta = ACTIVE_DEVICES.get(device_id, {
            "plant_name": "RootWhisper Portable Node",
            "species": "ESP32 DevKit V1",
            "description": "Portable physical node sequentially deployed across monitored plants.",
            "default_soil_dry_adc": 3000,
            "default_soil_wet_adc": 1200,
            "provisional_soil_dry_threshold_pct": 35.0,
            "provisional_temp_residual_threshold_c": 1.5,
        })
        device = Device(
            device_id=device_id,
            plant_name=dev_meta["plant_name"],
            species=dev_meta["species"],
            description=dev_meta.get("description", ""),
            soil_dry_adc=dev_meta.get("default_soil_dry_adc", 3000),
            soil_wet_adc=dev_meta.get("default_soil_wet_adc", 1200),
            provisional_soil_dry_threshold_pct=dev_meta.get("provisional_soil_dry_threshold_pct", 35.0),
            provisional_temp_residual_threshold_c=dev_meta.get("provisional_temp_residual_threshold_c", 1.5),
        )
        db.add(device)
        db.commit()
        db.refresh(device)

    plant_record = db.query(Device).filter(Device.device_id == plant_id).first()
    if not plant_record and plant_id in ACTIVE_DEVICES:
        pmeta = ACTIVE_DEVICES[plant_id]
        plant_record = Device(
            device_id=plant_id,
            plant_name=pmeta["plant_name"],
            species=pmeta["species"],
            description=pmeta.get("description", ""),
            soil_dry_adc=pmeta.get("default_soil_dry_adc", 3000),
            soil_wet_adc=pmeta.get("default_soil_wet_adc", 1200),
            provisional_soil_dry_threshold_pct=pmeta.get("provisional_soil_dry_threshold_pct", 35.0),
            provisional_temp_residual_threshold_c=pmeta.get("provisional_temp_residual_threshold_c", 1.5),
        )
        db.add(plant_record)
        db.commit()
        db.refresh(plant_record)

    # 4. Process sensor measurements (Flat Phase 6 vs Legacy Nested)
    is_flat_payload = (
        payload.soil_moisture is not None or
        payload.ntc_adc is not None or
        payload.ambient_temperature is not None or
        payload.humidity is not None or
        payload.light_intensity is not None
    )

    if is_flat_payload:
        # Validate required flat measurements
        missing_fields = []
        if payload.soil_moisture is None: missing_fields.append("soil_moisture")
        if payload.ntc_adc is None: missing_fields.append("ntc_adc")
        if payload.ambient_temperature is None: missing_fields.append("ambient_temperature")
        if payload.humidity is None: missing_fields.append("humidity")
        if payload.light_intensity is None: missing_fields.append("light_intensity")
        if missing_fields:
            raise HTTPException(status_code=422, detail=f"Missing required telemetry measurements: {missing_fields}")

        # Range and sanity bounds checking
        soil_pct = float(payload.soil_moisture)
        if not (0.0 <= soil_pct <= 100.0):
            raise HTTPException(status_code=422, detail=f"soil_moisture ({soil_pct}) outside valid range [0.0, 100.0]")

        ntc_val = float(payload.ntc_adc)
        if not (0.0 <= ntc_val <= 4095.0):
            raise HTTPException(status_code=422, detail=f"ntc_adc ({ntc_val}) outside valid ESP32 ADC range [0.0, 4095.0]")

        amb_temp = float(payload.ambient_temperature)
        if not (-10.0 <= amb_temp <= 65.0):
            raise HTTPException(status_code=422, detail=f"ambient_temperature ({amb_temp}°C) outside valid range [-10.0, 65.0]")

        rh = float(payload.humidity)
        if not (0.0 <= rh <= 100.0):
            raise HTTPException(status_code=422, detail=f"humidity ({rh}%) outside valid range [0.0, 100.0]")

        lux = float(payload.light_intensity)
        if lux < 0.0:
            raise HTTPException(status_code=422, detail=f"light_intensity ({lux} Lux) cannot be negative")

        calibrated_soil_pct = soil_pct
        dry_adc = (plant_record.soil_dry_adc if plant_record else 3000)
        wet_adc = (plant_record.soil_wet_adc if plant_record else 1200)
        soil_raw = int(dry_adc - (soil_pct / 100.0) * (dry_adc - wet_adc))

        ntc_base = float(payload.ntc_baseline_adc) if payload.ntc_baseline_adc is not None else 620.0
        ntc_delta = float(payload.ntc_delta_adc) if payload.ntc_delta_adc is not None else round(ntc_val - ntc_base, 1)

        if payload.thermal_trend:
            thermal_trend_str = payload.thermal_trend.upper()
        else:
            if ntc_delta < -15.0:
                thermal_trend_str = "WARMER"
            elif ntc_delta > 15.0:
                thermal_trend_str = "COOLER"
            else:
                thermal_trend_str = "STABLE"

        leaf_temp_val = amb_temp  # NTC thermistor gives relative ADC counts; we do not fabricate °C

        quality_status = "VALID"
        quality_issues = []
        if lux < 50.0:
            quality_status = "DEGRADED"
            quality_issues.append(f"Light intensity ({lux} Lux) indicates low-light/night conditions; stomata naturally closed")

        wifi_rssi_val = None
        mlx_conn = True
        aht_conn = True
        bh_conn = True
        soil_valid = True
        uptime_val = 0
    else:
        # Legacy nested payload processing
        if not payload.readings:
            raise HTTPException(status_code=422, detail="Missing sensor readings in payload")

        quality_status, quality_issues, calibrated_soil_pct = validate_telemetry_payload(payload, plant_record or device)
        soil_raw = payload.readings.soil_moisture_raw
        leaf_temp_val = payload.readings.leaf_temp_c
        amb_temp = payload.readings.ambient_temp_c
        rh = payload.readings.ambient_humidity_pct
        lux = payload.readings.light_lux

        ntc_val = payload.ntc_adc or 620.0
        ntc_base = payload.ntc_baseline_adc or 620.0
        ntc_delta = payload.ntc_delta_adc or (ntc_val - ntc_base)
        thermal_trend_str = payload.thermal_trend or "STABLE"

        diag = payload.diagnostics
        wifi_rssi_val = diag.wifi_rssi
        mlx_conn = diag.mlx_connected
        aht_conn = diag.aht_connected
        bh_conn = diag.bh1750_connected
        soil_valid = diag.soil_sensor_valid
        uptime_val = diag.uptime_seconds or 0

    # 5. Handle duplicate submissions safely (Phase 7)
    recent_dup = db.query(Telemetry).filter(
        Telemetry.device_id == device_id,
        Telemetry.plant_id == plant_id,
        Telemetry.timestamp >= recorded_time - timedelta(seconds=2),
        Telemetry.timestamp <= recorded_time + timedelta(seconds=2)
    ).order_by(desc(Telemetry.id)).first()

    if recent_dup:
        scr = db.query(ScreeningResult).filter(ScreeningResult.telemetry_id == recent_dup.id).first()
        if scr:
            return ScreeningResponse(
                telemetry_id=recent_dup.id,
                device_id=recent_dup.device_id,
                plant_id=recent_dup.plant_id,
                timestamp=recent_dup.timestamp.isoformat(),
                screening_output=scr.screening_output,
                confidence_score=scr.confidence_score,
                expected_leaf_temp_c=scr.expected_leaf_temp_c,
                actual_leaf_temp_c=recent_dup.leaf_temp_c,
                residual_c=scr.residual_c,
                adaptive_threshold_c=scr.residual_threshold_c,
                consecutive_elevated_count=scr.consecutive_elevated_count,
                soil_moisture_pct=recent_dup.soil_moisture_pct,
                soil_status=scr.soil_status,
                soil_moisture_trend=scr.soil_moisture_trend,
                thermal_status=scr.thermal_status,
                thermal_trend=recent_dup.thermal_trend,
                ntc_adc=recent_dup.ntc_adc,
                ntc_baseline_adc=recent_dup.ntc_baseline_adc,
                ntc_delta_adc=recent_dup.ntc_delta_adc,
                ambient_temperature=recent_dup.ambient_temp_c,
                humidity=recent_dup.ambient_humidity_pct,
                light_intensity=recent_dup.light_lux,
                evidence_sufficiency=scr.evidence_sufficiency,
                scientific_reason=scr.scientific_reason + " (Duplicate submission acknowledged)",
                is_simulated=recent_dup.is_simulated
            )

    # 6. Agronomic feature calculations
    vpd_kpa = calculate_vpd_kpa(ambient_temp_c=amb_temp, ambient_humidity_pct=rh)
    delta_t_c = calculate_delta_t_c(leaf_temp_c=leaf_temp_val, ambient_temp_c=amb_temp)

    # 7. Store raw & calculated telemetry
    telemetry_record = Telemetry(
        device_id=device_id,
        plant_id=plant_id,
        timestamp=recorded_time,
        soil_moisture_raw=soil_raw,
        soil_moisture_pct=calibrated_soil_pct,
        leaf_temp_c=leaf_temp_val,
        ambient_temp_c=amb_temp,
        ambient_humidity_pct=rh,
        light_lux=lux,
        ntc_adc=ntc_val,
        ntc_baseline_adc=ntc_base,
        ntc_delta_adc=ntc_delta,
        thermal_trend=thermal_trend_str,
        vpd_kpa=vpd_kpa,
        delta_t_c=delta_t_c,
        wifi_rssi=wifi_rssi_val,
        mlx_connected=mlx_conn,
        aht_connected=aht_conn,
        bh1750_connected=bh_conn,
        soil_sensor_valid=soil_valid,
        uptime_seconds=uptime_val,
        quality_status=quality_status,
        quality_issues="; ".join(quality_issues) if quality_issues else None,
        is_simulated=bool(payload.is_simulated)
    )
    db.add(telemetry_record)

    # Update heartbeat
    device.last_seen = recorded_time
    device.is_online = True
    if plant_record:
        plant_record.last_seen = recorded_time
        plant_record.is_online = True

    db.commit()
    db.refresh(telemetry_record)

    # 8. Run AI water-stress screening logic for the specific plant
    target_plant = plant_record or device
    screening_res = evaluate_water_stress(
        db=db,
        device=target_plant,
        telemetry=telemetry_record,
        quality_status=quality_status,
        quality_issues=quality_issues
    )

    return ScreeningResponse(
        telemetry_id=telemetry_record.id,
        device_id=device_id,
        plant_id=plant_id,
        timestamp=telemetry_record.timestamp.isoformat(),
        screening_output=screening_res.screening_output,
        confidence_score=screening_res.confidence_score,
        expected_leaf_temp_c=screening_res.expected_leaf_temp_c,
        actual_leaf_temp_c=telemetry_record.leaf_temp_c,
        residual_c=screening_res.residual_c,
        adaptive_threshold_c=screening_res.residual_threshold_c,
        consecutive_elevated_count=screening_res.consecutive_elevated_count,
        soil_moisture_pct=telemetry_record.soil_moisture_pct,
        soil_status=screening_res.soil_status,
        soil_moisture_trend=screening_res.soil_moisture_trend,
        thermal_status=screening_res.thermal_status,
        thermal_trend=telemetry_record.thermal_trend,
        ntc_adc=telemetry_record.ntc_adc,
        ntc_baseline_adc=telemetry_record.ntc_baseline_adc,
        ntc_delta_adc=telemetry_record.ntc_delta_adc,
        ambient_temperature=telemetry_record.ambient_temp_c,
        humidity=telemetry_record.ambient_humidity_pct,
        light_intensity=telemetry_record.light_lux,
        evidence_sufficiency=screening_res.evidence_sufficiency,
        scientific_reason=screening_res.scientific_reason,
        is_simulated=telemetry_record.is_simulated
    )


@router.get("/{device_id}/latest")
def get_latest_telemetry(
    device_id: str,
    plant_id: Optional[str] = None,
    include_simulated: bool = False,
    db: Session = Depends(get_db)
):
    """
    Fetches the most recent sensor reading and screening output for a specific plant or device.
    Supports queries by plant_id (TULSI_01) or hardware node (ESP32_PORTABLE_01).
    """
    target = device_id.upper()
    if isinstance(plant_id, str) and plant_id.strip():
        p_target = plant_id.upper().strip()
        query = db.query(Telemetry).filter(Telemetry.plant_id == p_target)
    elif target in VALID_PLANT_IDS:
        query = db.query(Telemetry).filter(Telemetry.plant_id == target)
    else:
        query = db.query(Telemetry).filter(Telemetry.device_id == target)

    if not include_simulated:
        query = query.filter(Telemetry.is_simulated == False)
    latest_telemetry = query.order_by(desc(Telemetry.id)).first()

    if not latest_telemetry:
        raise HTTPException(
            status_code=404,
            detail=f"No genuine telemetry readings recorded for {device_id} (plant: {plant_id or device_id})."
        )

    latest_screening = db.query(ScreeningResult).filter(
        ScreeningResult.telemetry_id == latest_telemetry.id
    ).first()

    return {
        "telemetry": latest_telemetry.to_dict(),
        "screening": latest_screening.to_dict() if latest_screening else None
    }


@router.get("/{device_id}/history")
def get_telemetry_history(
    device_id: str,
    plant_id: Optional[str] = None,
    limit: int = 100,
    include_simulated: bool = False,
    db: Session = Depends(get_db)
):
    """
    Retrieves chronological history of readings and screening results for plotting.
    Supports queries by plant_id or hardware node.
    """
    target = device_id.upper()
    if isinstance(plant_id, str) and plant_id.strip():
        p_target = plant_id.upper().strip()
        query = db.query(Telemetry).filter(Telemetry.plant_id == p_target)
    elif target in VALID_PLANT_IDS:
        query = db.query(Telemetry).filter(Telemetry.plant_id == target)
    else:
        query = db.query(Telemetry).filter(Telemetry.device_id == target)

    if not include_simulated:
        query = query.filter(Telemetry.is_simulated == False)

    readings = query.order_by(desc(Telemetry.timestamp)).limit(limit).all()
    readings.reverse()  # Chronological order

    results = []
    for r in readings:
        scr = db.query(ScreeningResult).filter(ScreeningResult.telemetry_id == r.id).first()
        results.append({
            "telemetry": r.to_dict(),
            "screening": scr.to_dict() if scr else None
        })

    return {"device_id": device_id, "plant_id": plant_id or device_id, "count": len(results), "history": results}
