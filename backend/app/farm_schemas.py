"""Pydantic schemas for the Farm Market Advisor, Wastage Shield, and Passport endpoints."""

from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

CANONICAL_CLASSES = {"unripe", "nearly_ripe", "ripe"}


def _validate_canonical_quantities(quantities: dict[str, float]) -> dict[str, float]:
    """Ensure quantity map uses the three canonical classes with non-negative weights."""
    keys = set(quantities.keys())
    if keys != CANONICAL_CLASSES:
        expected = ", ".join(sorted(CANONICAL_CLASSES))
        raise ValueError(
            f"Quantity keys must be the three canonical classes ({expected}). Got: {sorted(keys)}."
        )
    for cls_key, weight in quantities.items():
        if weight < 0:
            raise ValueError(f"Weight for '{cls_key}' must not be negative (got {weight}).")
    return quantities


def _validate_canonical_shares(shares: dict[str, float]) -> dict[str, float]:
    """Ensure share map uses the three canonical classes with values in [0, 1]."""
    keys = set(shares.keys())
    if keys != CANONICAL_CLASSES:
        expected = ", ".join(sorted(CANONICAL_CLASSES))
        raise ValueError(
            f"Share keys must be the three canonical classes ({expected}). Got: {sorted(keys)}."
        )
    for cls_key, val in shares.items():
        if val < 0 or val > 1:
            raise ValueError(f"Share for '{cls_key}' must be between 0 and 1 (got {val}).")
    return shares


class ScanDetection(BaseModel):
    """A single detection entry submitted in a farm scan batch."""

    model_config = ConfigDict(populate_by_name=True)

    class_: str = Field(..., alias="class")
    confidence: float = Field(..., ge=0.0, le=1.0)
    bbox: list[float] | None = Field(default=None, min_length=4, max_length=4)


class ScanCapture(BaseModel):
    """Detections from one captured photo in a Farm Scan session."""

    detections: list[ScanDetection]


class FarmAnalyzeRequest(BaseModel):
    """Request payload for POST /farm/analyze."""

    scans: list[ScanCapture] = Field(..., min_length=1)
    total_weight_kg: float = Field(..., gt=0.0)


class FarmAnalyzeResponse(BaseModel):
    """Response payload for POST /farm/analyze."""

    counts: dict[str, int]
    shares: dict[str, float]
    uncertain_share: float = Field(..., ge=0.0, le=1.0)
    quantities_kg: dict[str, float]
    warnings: list[str]


class MarketInput(BaseModel):
    """Parameters describing one target market (local or distant)."""

    name: str = Field(..., min_length=1)
    price_per_kg: float = Field(..., gt=0.0)
    distance_km: float = Field(..., ge=0.0)
    reefer: bool = False
    reefer_setpoint_c: float | None = Field(default=None, ge=-5.0, le=55.0)


class AdvisorRequest(BaseModel):
    """Request payload for POST /advisor/recommend."""

    quantities_kg: dict[str, float]
    ambient_temp_c: float = Field(..., ge=-5.0, le=55.0)
    local: MarketInput
    distant: MarketInput
    overrides: dict[str, Any] | None = None

    @field_validator("quantities_kg")
    @classmethod
    def check_quantities(cls, value: dict[str, float]) -> dict[str, float]:
        return _validate_canonical_quantities(value)

    @field_validator("overrides")
    @classmethod
    def check_overrides_temps(cls, value: dict[str, Any] | None) -> dict[str, Any] | None:
        if not value:
            return value
        temp_section = value.get("temperature")
        if isinstance(temp_section, dict):
            for field_name in ("default_ambient_c", "default_reefer_setpoint_c"):
                if field_name in temp_section:
                    t = temp_section[field_name]
                    if not isinstance(t, (int, float)) or t < -5.0 or t > 55.0:
                        raise ValueError(f"Override temperature '{field_name}' must be between -5 and 55 °C.")
        classes_section = value.get("classes")
        if isinstance(classes_section, dict):
            for cls_name, cls_vals in classes_section.items():
                if isinstance(cls_vals, dict):
                    for field_name in ("optimal_temp_c", "chill_below_c"):
                        if field_name in cls_vals:
                            t = cls_vals[field_name]
                            if not isinstance(t, (int, float)) or t < -5.0 or t > 55.0:
                                raise ValueError(
                                    f"Override '{cls_name}.{field_name}' must be between -5 and 55 °C."
                                )
        return value


class MarketOption(BaseModel):
    """Economics and spoilage evaluation for one (class, market) pair."""

    feasible: bool
    transit_days: float
    runway_days: float
    utilisation: float
    spoilage_fraction: float
    revenue: float
    tc: float
    sc: float
    profit: float
    reason: str | None = None


class ClassRecommendation(BaseModel):
    """Local vs distant options and final recommendation for one ripeness class."""

    options: dict[str, MarketOption]
    recommendation: str
    confidence_note: str | None = None


class AdvisorTotals(BaseModel):
    """Farm-wide profit totals and uplift over single-market baselines."""

    recommended_profit: float
    all_local_profit: float
    all_distant_profit: float
    uplift_vs_best_single_market: float


class LotCheckResult(BaseModel):
    """Single-lot Wastage Shield feasibility assessment."""

    status: str
    status_text: str
    utilisation: float | None = None
    weighted_runway_days: float | None = None
    transit_days: float | None = None
    warnings: list[str]


class AdvisorResponse(BaseModel):
    """Response payload for POST /advisor/recommend."""

    per_class: dict[str, ClassRecommendation]
    totals: AdvisorTotals
    lot_check: LotCheckResult | None = None
    assumptions_used: dict[str, Any]


class CrateInput(BaseModel):
    """One crate entry for stacking plan calculation."""

    id: str = Field(..., min_length=1)
    weight_kg: float = Field(..., gt=0.0)
    dominant_class: str | None = None
    composition: dict[str, float] | None = None

    @field_validator("dominant_class")
    @classmethod
    def check_dominant_class(cls, value: str | None) -> str | None:
        if value is not None and value not in CANONICAL_CLASSES:
            raise ValueError(
                f"dominant_class must be one of {sorted(CANONICAL_CLASSES)} (got '{value}')."
            )
        return value


class StackingRequest(BaseModel):
    """Request payload for standalone stacking plan endpoint if used."""

    crates: list[CrateInput]


class StackingResponse(BaseModel):
    """Three-tier stacking blueprint and warnings."""

    tiers: dict[str, list[str]]
    warnings: list[str]
    text_blueprint: str


class PassportRequest(BaseModel):
    """Request payload for POST /passport."""

    farmer_name: str | None = None
    destination_market: MarketInput
    quantities_kg: dict[str, float]
    ambient_temp_c: float = Field(..., ge=-5.0, le=55.0)
    shares: dict[str, float]
    total_weight_kg: float = Field(..., gt=0.0)
    crates: list[CrateInput] | None = None
    scan_warnings: list[str] | None = None
    overrides: dict[str, Any] | None = None

    @field_validator("quantities_kg")
    @classmethod
    def check_quantities(cls, value: dict[str, float]) -> dict[str, float]:
        return _validate_canonical_quantities(value)

    @field_validator("shares")
    @classmethod
    def check_shares(cls, value: dict[str, float]) -> dict[str, float]:
        return _validate_canonical_shares(value)


class PassportResponse(BaseModel):
    """Response payload for POST /passport."""

    lot_id: str
    timestamp: str
    passport: dict[str, Any]
    whatsapp_text: str
