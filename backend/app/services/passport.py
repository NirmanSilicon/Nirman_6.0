"""Digital Shipment Passport assembly and WhatsApp/text export (spec section 9)."""

import uuid
from datetime import datetime, timezone
from typing import Any

from app.services.economics import compute_market_option
from app.services.lot_check import check_single_lot
from app.services.spoilage import compute_runway
from app.services.stacking import compute_stacking_plan

CANONICAL_CLASSES = ("unripe", "nearly_ripe", "ripe")


def generate_passport(
    farmer_name: str | None,
    destination_market: dict[str, Any],
    quantities_kg: dict[str, float],
    ambient_temp_c: float,
    shares: dict[str, float],
    total_weight_kg: float,
    config: dict[str, Any],
    crates: list[dict[str, Any]] | None = None,
    scan_warnings: list[str] | None = None,
) -> dict[str, Any]:
    """Assemble a Digital Shipment Passport JSON payload and WhatsApp-ready text."""
    lot_id = f"ISH-{uuid.uuid4().hex[:8].upper()}"
    timestamp = datetime.now(timezone.utc).isoformat()

    lot_result = check_single_lot(
        shares,
        destination_market["distance_km"],
        ambient_temp_c,
        destination_market.get("reefer", False),
        config,
        destination_market.get("reefer_setpoint_c"),
    )

    # Aggregate estimated spoilage and profit across all classes for this destination
    total_profit = 0.0
    weighted_spoilage = 0.0
    total_qty = sum(quantities_kg.get(c, 0.0) for c in CANONICAL_CLASSES)

    for cls_name in CANONICAL_CLASSES:
        qty = quantities_kg.get(cls_name, 0.0)
        if qty <= 0:
            continue
        opt = compute_market_option(
            cls_name, qty, destination_market, ambient_temp_c, config
        )
        total_profit += opt["profit"]
        weighted_spoilage += (qty / total_qty) * opt["spoilage_fraction"] if total_qty > 0 else 0.0

    stacking = compute_stacking_plan(crates) if crates else None

    temp_cfg = config["temperature"]
    if destination_market.get("reefer", False):
        planned_temp = destination_market.get("reefer_setpoint_c")
        if planned_temp is None:
            planned_temp = temp_cfg["default_reefer_setpoint_c"]
    else:
        planned_temp = ambient_temp_c

    dominant_class = max(CANONICAL_CLASSES, key=lambda c: shares.get(c, 0.0))
    dom_cfg = config["classes"][dominant_class]
    recommended_temp = dom_cfg["optimal_temp_c"]
    recommended_runway = dom_cfg["base_runway_days"]
    planned_dom_runway = compute_runway(
        dom_cfg["base_runway_days"],
        dom_cfg["optimal_temp_c"],
        dom_cfg["chill_below_c"],
        planned_temp,
        temp_cfg["q10"],
        temp_cfg["chilling_penalty"],
    )

    temp_advice: dict[str, dict[str, float]] = {}
    runway_at_planned: dict[str, float] = {}
    for cls_name, cls_cfg in config["classes"].items():
        temp_advice[cls_name] = {
            "recommended_temp_c": cls_cfg["optimal_temp_c"],
            "chill_below_c": cls_cfg["chill_below_c"],
        }
        r = compute_runway(
            cls_cfg["base_runway_days"],
            cls_cfg["optimal_temp_c"],
            cls_cfg["chill_below_c"],
            planned_temp,
            temp_cfg["q10"],
            temp_cfg["chilling_penalty"],
        )
        runway_at_planned[cls_name] = round(r, 2)

    temperature_warning: str | None = None
    if abs(planned_temp - recommended_temp) > 0.5:
        shrink_days = round(recommended_runway - planned_dom_runway, 2)
        if shrink_days > 0:
            temperature_warning = (
                f"Planned temperature ({planned_temp}°C) differs from recommended "
                f"{recommended_temp}°C for {dominant_class.replace('_', ' ')}: "
                f"estimated runway shrinks from {recommended_runway:.1f} to {planned_dom_runway:.1f} days "
                f"(-{shrink_days:.1f} days)."
            )
        else:
            temperature_warning = (
                f"Planned temperature ({planned_temp}°C) differs from recommended "
                f"{recommended_temp}°C for {dominant_class.replace('_', ' ')}."
            )

    warnings = list(scan_warnings or []) + list(lot_result.get("warnings", []))
    if temperature_warning:
        warnings.append(temperature_warning)
    if stacking:
        warnings.extend(stacking.get("warnings", []))

    passport = {
        "lot_id": lot_id,
        "timestamp": timestamp,
        "farmer_name": farmer_name or "Not specified",
        "total_weight_kg": round(total_weight_kg, 2),
        "class_split": {
            cls_name: {
                "share_pct": round(shares.get(cls_name, 0.0) * 100, 1),
                "quantity_kg": round(quantities_kg.get(cls_name, 0.0), 1),
            }
            for cls_name in CANONICAL_CLASSES
        },
        "destination": {
            "name": destination_market.get("name", "Market"),
            "distance_km": destination_market["distance_km"],
            "estimated_transit_days": lot_result.get("transit_days"),
        },
        "lot_status": {
            "status": lot_result["status"],
            "status_text": lot_result["status_text"],
            "utilisation": lot_result.get("utilisation"),
            "weighted_runway_days": lot_result.get("weighted_runway_days"),
        },
        "economics_estimate": {
            "estimated_spoilage_pct": round(weighted_spoilage * 100, 1),
            "estimated_profit": round(total_profit, 2),
        },
        "temperature": {
            "planned_temp_c": planned_temp,
            "dominant_class": dominant_class,
            "recommended_temp_c": recommended_temp,
            "temperature_warning": temperature_warning,
            "advice_per_class": temp_advice,
            "runway_at_planned_temp": runway_at_planned,
        },
        "stacking": stacking,
        "warnings": warnings,
        "footer": "Estimates only. Assumptions listed in the app. Inspect the load before dispatch.",
    }

    lines = [
        "IshiLens Shipment Passport (Estimate)",
        f"Lot: {lot_id} | Date: {timestamp[:10]}",
        f"Weight: {round(total_weight_kg, 1)} kg",
        (
            f"Split: Unripe {passport['class_split']['unripe']['share_pct']}%, "
            f"Nearly Ripe {passport['class_split']['nearly_ripe']['share_pct']}%, "
            f"Ripe {passport['class_split']['ripe']['share_pct']}%"
        ),
        f"Dest: {passport['destination']['name']} ({destination_market['distance_km']} km)",
        f"Status: {lot_result['status_text']}",
        f"Est. Spoilage: {passport['economics_estimate']['estimated_spoilage_pct']}% | Est. Profit: INR {round(total_profit)}",
        f"Temp: {planned_temp}C (Rec: {recommended_temp}C)",
    ]
    if stacking:
        lines.append(f"Stack: {stacking['text_blueprint']}")
    lines.append("Estimates only. Inspect the load before dispatch.")

    whatsapp_text = "\n".join(lines)
    if len(whatsapp_text) > 990:
        whatsapp_text = whatsapp_text[:987] + "..."

    return {
        "lot_id": lot_id,
        "timestamp": timestamp,
        "passport": passport,
        "whatsapp_text": whatsapp_text,
    }
