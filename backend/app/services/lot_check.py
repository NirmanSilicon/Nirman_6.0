"""Single-lot Wastage Shield safety check for one mixed-load vehicle (spec section 3.5)."""

from typing import Any

from app.services.spoilage import compute_runway, compute_transit_days

CANONICAL_CLASSES = ("unripe", "nearly_ripe", "ripe")


def check_single_lot(
    shares: dict[str, float],
    distance_km: float,
    ambient_temp_c: float,
    reefer: bool,
    config: dict[str, Any],
    reefer_setpoint_c: float | None = None,
) -> dict[str, Any]:
    """Evaluate whether a mixed lot can travel on one vehicle for a distant route."""
    thresholds = config.get("thresholds", {})
    lot_ripe_share_limit = thresholds.get("lot_ripe_share_limit", 0.05)
    lot_approved_u = thresholds.get("lot_approved_u", 0.7)
    temp_cfg = config["temperature"]
    transport_cfg = config["transport"]

    warnings: list[str] = []
    ripe_share = shares.get("ripe", 0.0)

    if reefer:
        effective_temp = (
            reefer_setpoint_c
            if reefer_setpoint_c is not None
            else temp_cfg["default_reefer_setpoint_c"]
        )
    else:
        effective_temp = ambient_temp_c

    weighted_runway = 0.0
    total_share = 0.0
    for cls_name in CANONICAL_CLASSES:
        share = shares.get(cls_name, 0.0)
        if share <= 0:
            continue
        class_cfg = config["classes"][cls_name]
        runway = compute_runway(
            class_cfg["base_runway_days"],
            class_cfg["optimal_temp_c"],
            class_cfg["chill_below_c"],
            effective_temp,
            temp_cfg["q10"],
            temp_cfg["chilling_penalty"],
        )
        weighted_runway += share * runway
        total_share += share

    if total_share > 0:
        weighted_runway /= total_share

    transit_days = compute_transit_days(
        distance_km,
        transport_cfg["avg_speed_kmph"],
        transport_cfg["handling_hours"],
    )

    utilisation = 999.0 if weighted_runway <= 0 else transit_days / weighted_runway

    if ripe_share > lot_ripe_share_limit:
        return {
            "status": "not_recommended",
            "status_text": "Not recommended for long haul as one lot. Split ripe fruit for local sale.",
            "utilisation": round(utilisation, 4),
            "weighted_runway_days": round(weighted_runway, 4),
            "transit_days": round(transit_days, 4),
            "warnings": [
                (
                    f"Ripe share ({ripe_share:.0%}) exceeds {lot_ripe_share_limit:.0%} limit. "
                    "Split ripe fruit for local sale before long-haul shipping."
                )
            ],
        }

    if utilisation <= lot_approved_u:
        status = "approved"
        status_text = "Approved for long shipping"
    elif utilisation <= 1.0:
        status = "marginal"
        status_text = "Marginal"
        warnings.append(
            "Estimated transit time is close to the estimated runway. "
            "Consider refrigerated transport or a nearer market."
        )
    else:
        status = "not_approved"
        status_text = "Not approved"
        warnings.append(
            "Estimated transit time exceeds estimated runway. Do not ship as one lot."
        )

    return {
        "status": status,
        "status_text": status_text,
        "utilisation": round(utilisation, 4),
        "weighted_runway_days": round(weighted_runway, 4),
        "transit_days": round(transit_days, 4),
        "warnings": warnings,
    }
