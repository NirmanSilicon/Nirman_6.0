"""Pydantic schemas for data validation and API request/response contracts."""

from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field


class SensorReadingsPayload(BaseModel):
    """Raw readings payload sent from ESP32."""
    soil_moisture_raw: int = Field(..., description="Raw 12-bit ADC reading (0-4095) from capacitive sensor")
    soil_moisture_pct: Optional[float] = Field(None, description="Calculated soil moisture percentage, or recomputed on server")
    leaf_temp_c: float = Field(..., description="Leaf thermal response or temperature reading")
    ambient_temp_c: float = Field(..., description="Ambient air temperature from DHT11 in Celsius")
    ambient_humidity_pct: float = Field(..., description="Ambient relative humidity from DHT11 in percentage")
    light_lux: float = Field(..., description="Ambient light intensity from BH1750 in Lux")


class SensorDiagnosticsPayload(BaseModel):
    """Diagnostic flags and hardware telemetry from ESP32."""
    wifi_rssi: Optional[int] = Field(None, description="Wi-Fi Received Signal Strength Indication in dBm")
    mlx_connected: bool = Field(True, description="True if leaf thermal sensor (NTC/probe) signal is healthy")
    aht_connected: bool = Field(True, description="True if ambient sensor (DHT11) signal is healthy")
    bh1750_connected: bool = Field(True, description="True if BH1750 I2C handshake succeeded")
    soil_sensor_valid: bool = Field(True, description="True if analog voltage is within safe ESP32 range")
    uptime_seconds: Optional[int] = Field(0, description="Node uptime in seconds")


class TelemetryIngestRequest(BaseModel):
    """
    Telemetry ingestion schema supporting both:
    1. Phase 6 flat payload:
       device_id, plant_id, timestamp, soil_moisture, ntc_adc, ntc_baseline_adc,
       ntc_delta_adc, thermal_trend, ambient_temperature, humidity, light_intensity
    2. Legacy nested payload:
       device_id, firmware_version, readings, diagnostics
    """
    device_id: str = Field(..., description="Device identifier (e.g. ESP32_PORTABLE_01, TULSI_01)")
    plant_id: Optional[str] = Field(None, description="Monitored plant identifier: TULSI_01, HIBISCUS_01, or MONEYPLANT_01")
    timestamp: Optional[str] = Field(None, description="ISO timestamp string or null for server reception time")

    # Direct sensor measurements (Phase 6 specification)
    soil_moisture: Optional[float] = Field(None, description="Calibrated soil moisture percentage (0-100%)")
    ntc_adc: Optional[float] = Field(None, description="NTC thermistor current ADC reading (0-4095)")
    ntc_baseline_adc: Optional[float] = Field(None, description="NTC thermistor baseline ADC reading")
    ntc_delta_adc: Optional[float] = Field(None, description="NTC thermistor delta counts (ntc_adc - ntc_baseline_adc)")
    thermal_trend: Optional[str] = Field(None, description="Leaf thermal trend: WARMER, CONSISTENTLY WARMER, SLIGHTLY WARMER, COOLER, or STABLE")
    ambient_temperature: Optional[float] = Field(None, description="Ambient air temperature in °C from DHT11")
    humidity: Optional[float] = Field(None, description="Relative humidity in % from DHT11")
    light_intensity: Optional[float] = Field(None, description="Light intensity in Lux from BH1750")

    # Legacy nested payloads (backwards-compatible)
    firmware_version: Optional[str] = Field("1.0.0", description="Firmware version running on ESP32")
    readings: Optional[SensorReadingsPayload] = Field(None, description="Optional nested sensor readings")
    diagnostics: Optional[SensorDiagnosticsPayload] = Field(default_factory=SensorDiagnosticsPayload, description="Optional hardware diagnostics")
    is_simulated: Optional[bool] = Field(False, description="Flag explicitly marking simulated test data vs physical hardware")


class ScreeningResponse(BaseModel):
    """Response returned upon telemetry ingestion and screening."""
    telemetry_id: int
    device_id: str
    plant_id: Optional[str] = None
    timestamp: str
    screening_output: str
    confidence_score: float
    expected_leaf_temp_c: Optional[float] = None
    actual_leaf_temp_c: Optional[float] = None
    residual_c: Optional[float] = None
    adaptive_threshold_c: Optional[float] = None
    consecutive_elevated_count: Optional[int] = None
    soil_moisture_pct: float
    soil_status: str
    soil_moisture_trend: Optional[str] = None
    thermal_status: str
    thermal_trend: Optional[str] = None
    ntc_adc: Optional[float] = None
    ntc_baseline_adc: Optional[float] = None
    ntc_delta_adc: Optional[float] = None
    ambient_temperature: Optional[float] = None
    humidity: Optional[float] = None
    light_intensity: Optional[float] = None
    evidence_sufficiency: Optional[str] = None
    scientific_reason: str
    is_simulated: bool


class DeviceConfigUpdate(BaseModel):
    """Payload to update calibration or provisional thresholds for a plant."""
    soil_dry_adc: Optional[int] = None
    soil_wet_adc: Optional[int] = None
    provisional_soil_dry_threshold_pct: Optional[float] = None
    provisional_temp_residual_threshold_c: Optional[float] = None
    persistence_window_size: Optional[int] = None
