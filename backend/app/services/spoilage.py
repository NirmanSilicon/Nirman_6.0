"""Pure spoilage fraction, transit time, and runway calculations (spec section 3.3)."""

import math
from typing import Any


def compute_transit_days(
    distance_km: float,
    avg_speed_kmph: float,
    handling_hours: float,
) -> float:
    """Estimate transit duration in days from distance, speed, and handling hours."""
    return (distance_km / avg_speed_kmph + handling_hours) / 24.0


def compute_runway(
    base_runway_days: float,
    optimal_temp_c: float,
    chill_below_c: float,
    effective_temp_c: float,
    q10: float = 2.0,
    chilling_penalty: float = 0.7,
) -> float:
    """Estimate temperature-adjusted marketable runway in days.

    Uses Q10 scaling above optimal_temp_c and applies chilling_penalty below chill_below_c.
    """
    if effective_temp_c > optimal_temp_c:
        temp_factor = q10 ** (-(effective_temp_c - optimal_temp_c) / 10.0)
    else:
        temp_factor = 1.0

    if effective_temp_c < chill_below_c:
        temp_factor *= chilling_penalty

    return base_runway_days * temp_factor


def compute_spoilage_fraction(
    utilisation: float,
    distance_km: float,
    s0_base: float = 0.02,
    s0_per_km: float = 0.0001,
    s0_cap: float = 0.10,
    s_max: float = 0.90,
    k: float = 8.0,
    u0: float = 0.8,
) -> float:
    """Compute estimated spoilage fraction s in [s0, s_max] via a logistic curve."""
    s0 = min(s0_cap, s0_base + s0_per_km * distance_km)
    exponent = -k * (utilisation - u0)
    # Guard against overflow in math.exp for extreme utilisation values
    if exponent > 700:
        logistic = 0.0
    elif exponent < -700:
        logistic = 1.0
    else:
        logistic = 1.0 / (1.0 + math.exp(exponent))
    return s0 + (s_max - s0) * logistic


def compute_spoilage_for_option(
    ripeness_class: str,
    distance_km: float,
    ambient_temp_c: float,
    reefer: bool,
    config: dict[str, Any],
    reefer_setpoint_c: float | None = None,
) -> dict[str, Any]:
    """Evaluate transit time, runway, utilisation, spoilage fraction, and feasibility."""
    class_cfg = config["classes"][ripeness_class]
    temp_cfg = config["temperature"]
    spoilage_cfg = config["spoilage"]
    transport_cfg = config["transport"]

    transit_days = compute_transit_days(
        distance_km,
        transport_cfg["avg_speed_kmph"],
        transport_cfg["handling_hours"],
    )

    if reefer:
        effective_temp = (
            reefer_setpoint_c
            if reefer_setpoint_c is not None
            else temp_cfg["default_reefer_setpoint_c"]
        )
    else:
        effective_temp = ambient_temp_c

    runway_days = compute_runway(
        class_cfg["base_runway_days"],
        class_cfg["optimal_temp_c"],
        class_cfg["chill_below_c"],
        effective_temp,
        temp_cfg["q10"],
        temp_cfg["chilling_penalty"],
    )

    utilisation = float("inf") if runway_days <= 0 else transit_days / runway_days

    spoilage_fraction = compute_spoilage_fraction(
        utilisation,
        distance_km,
        spoilage_cfg["s0_base"],
        spoilage_cfg["s0_per_km"],
        spoilage_cfg["s0_cap"],
        spoilage_cfg["s_max"],
        spoilage_cfg["k"],
        spoilage_cfg["u0"],
    )

    feasible = utilisation <= 1.0
    reason = None if feasible else "Transit time exceeds estimated runway"

    return {
        "transit_days": round(transit_days, 4),
        "runway_days": round(runway_days, 4),
        "utilisation": round(utilisation, 4) if math.isfinite(utilisation) else 999.0,
        "spoilage_fraction": round(spoilage_fraction, 4),
        "feasible": feasible,
        "reason": reason,
    }
