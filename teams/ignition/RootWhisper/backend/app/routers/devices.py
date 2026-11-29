"""Device management and configuration router."""

from datetime import datetime, timezone
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.config import ACTIVE_DEVICES, DEVICE_OFFLINE_TIMEOUT_SECONDS
from backend.app.models.device import Device
from backend.app.schemas.telemetry import DeviceConfigUpdate

router = APIRouter(prefix="/api/v1/devices", tags=["devices"])


@router.get("", response_model=List[Dict[str, Any]])
def list_devices(db: Session = Depends(get_db)):
    """
    Returns all registered plant devices with connection status,
    probe calibration parameters, and provisional thresholds.
    """
    now = datetime.now(timezone.utc)

    # Ensure active devices exist in DB
    for dev_id, meta in ACTIVE_DEVICES.items():
        existing = db.query(Device).filter(Device.device_id == dev_id).first()
        if not existing:
            dev = Device(
                device_id=dev_id,
                plant_name=meta["plant_name"],
                species=meta["species"],
                description=meta["description"],
                soil_dry_adc=meta["default_soil_dry_adc"],
                soil_wet_adc=meta["default_soil_wet_adc"],
                provisional_soil_dry_threshold_pct=meta["provisional_soil_dry_threshold_pct"],
                provisional_temp_residual_threshold_c=meta["provisional_temp_residual_threshold_c"],
            )
            db.add(dev)
    db.commit()

    devices = db.query(Device).all()
    # First update connection status on all devices based on heartbeat
    for d in devices:
        if d.last_seen:
            last_seen_dt = d.last_seen
            if last_seen_dt.tzinfo is None:
                last_seen_dt = last_seen_dt.replace(tzinfo=timezone.utc)
            delta_sec = (now - last_seen_dt).total_seconds()
            d.is_online = (delta_sec <= DEVICE_OFFLINE_TIMEOUT_SECONDS)
        else:
            d.is_online = False

    # Identify physical hardware device and its active dynamic assignment
    hw_dev = next((d for d in devices if d.device_id == "ESP32_PORTABLE_01"), None)
    active_assignment = hw_dev.assigned_plant_id if hw_dev else "TULSI_01"
    hw_online = hw_dev.is_online if hw_dev else False

    out = []
    for d in devices:
        info = d.to_dict()
        is_hw = (d.device_id == "ESP32_PORTABLE_01")
        if is_hw:
            info["device_type"] = "hardware"
            info["is_hardware"] = True
            info["assigned_plant_id"] = active_assignment
        else:
            info["device_type"] = "plant"
            info["is_hardware"] = False
            # Display physical device ID as hardware metadata associated with its assigned plant
            if d.device_id == active_assignment:
                info["hardware_node_id"] = hw_dev.device_id if hw_dev else "ESP32_PORTABLE_01"
                info["is_online"] = hw_online
            else:
                info["hardware_node_id"] = None
                info["is_online"] = False
        out.append(info)

    db.commit()
    return out


@router.put("/{device_id}/config")
def update_device_config(device_id: str, config: DeviceConfigUpdate, db: Session = Depends(get_db)):
    """Updates provisional thresholds or soil probe calibration values for a plant."""
    device_id = device_id.upper()
    device = db.query(Device).filter(Device.device_id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail=f"Device {device_id} not found.")

    if config.soil_dry_adc is not None:
        device.soil_dry_adc = config.soil_dry_adc
    if config.soil_wet_adc is not None:
        device.soil_wet_adc = config.soil_wet_adc
    if config.provisional_soil_dry_threshold_pct is not None:
        device.provisional_soil_dry_threshold_pct = config.provisional_soil_dry_threshold_pct
    if config.provisional_temp_residual_threshold_c is not None:
        device.provisional_temp_residual_threshold_c = config.provisional_temp_residual_threshold_c
    if config.persistence_window_size is not None:
        device.persistence_window_size = config.persistence_window_size

    db.commit()
    db.refresh(device)
    return {"message": f"Configuration updated for {device_id}", "device": device.to_dict()}


from pydantic import BaseModel, Field

class DeviceAssignmentRequest(BaseModel):
    plant_id: str = Field(..., description="Target plant ID: TULSI_01, HIBISCUS_01, or MONEYPLANT_01")


@router.get("/{device_id}/assignment")
def get_device_assignment(device_id: str, db: Session = Depends(get_db)):
    """Returns the current plant assignment for a portable hardware node."""
    device_id = device_id.upper()
    device = db.query(Device).filter(Device.device_id == device_id).first()
    if not device:
        if device_id == "ESP32_PORTABLE_01":
            device = Device(
                device_id=device_id,
                plant_name="RootWhisper Portable Node",
                species="ESP32 DevKit V1",
                description="Single portable physical sensor node sequentially deployed across monitored plants.",
                assigned_plant_id="TULSI_01",
                soil_dry_adc=3000,
                soil_wet_adc=1200,
                provisional_soil_dry_threshold_pct=35.0,
                provisional_temp_residual_threshold_c=1.5,
            )
            db.add(device)
            db.commit()
            db.refresh(device)
        else:
            raise HTTPException(status_code=404, detail=f"Device {device_id} not found.")

    assigned_plant = device.assigned_plant_id if device.assigned_plant_id else "TULSI_01"
    plant_device = db.query(Device).filter(Device.device_id == assigned_plant).first()
    return {
        "device_id": device_id,
        "assigned_plant_id": assigned_plant,
        "plant_name": plant_device.plant_name if plant_device else assigned_plant,
        "species": plant_device.species if plant_device else "",
        "updated_at": device.last_seen.isoformat() if device.last_seen else None
    }


@router.post("/{device_id}/assign")
def set_device_assignment(device_id: str, payload: DeviceAssignmentRequest, db: Session = Depends(get_db)):
    """Explicitly assigns the portable ESP32 node to a monitored plant."""
    from backend.app.config import VALID_PLANT_IDS
    device_id = device_id.upper()
    target_plant = payload.plant_id.upper()
    if target_plant not in VALID_PLANT_IDS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid plant_id '{payload.plant_id}'. Valid plants: {VALID_PLANT_IDS}"
        )

    device = db.query(Device).filter(Device.device_id == device_id).first()
    if not device:
        if device_id == "ESP32_PORTABLE_01":
            device = Device(
                device_id=device_id,
                plant_name="RootWhisper Portable Node",
                species="ESP32 DevKit V1",
                description="Single portable physical sensor node sequentially deployed across monitored plants.",
                assigned_plant_id=target_plant,
                soil_dry_adc=3000,
                soil_wet_adc=1200,
                provisional_soil_dry_threshold_pct=35.0,
                provisional_temp_residual_threshold_c=1.5,
            )
            db.add(device)
        else:
            raise HTTPException(status_code=404, detail=f"Device {device_id} not found.")
    else:
        device.assigned_plant_id = target_plant

    db.commit()
    db.refresh(device)

    plant_device = db.query(Device).filter(Device.device_id == target_plant).first()
    return {
        "status": "ASSIGNED",
        "device_id": device_id,
        "assigned_plant_id": target_plant,
        "plant_name": plant_device.plant_name if plant_device else target_plant,
        "message": f"Device {device_id} successfully assigned to {target_plant}."
    }
