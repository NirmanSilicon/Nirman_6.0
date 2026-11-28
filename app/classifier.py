"""Editable rule-based zone classifier (Safe / Caution / Depleted / Over-mined / Unsafe) and alert generator."""
from __future__ import annotations

import pandas as pd


def classify_zones(
    zones_df: pd.DataFrame,
    min_worthwhile_reserve_pct: float = 20.0,
    max_slope_deg: float = 45.0,
    max_recent_drop_m: float = 25.0,
) -> pd.DataFrame:
    """Classify each zone using editable threshold rules and assign green/yellow/red safety colours."""
    df = zones_df.copy()
    statuses: list[str] = []
    safety_colors: list[str] = []
    reasons: list[str] = []

    for _, row in df.iterrows():
        is_depleted = row["pct_reserve_remaining"] < min_worthwhile_reserve_pct
        is_over_mined = row["extracted_tonnes"] > row["zone_limit_t"]
        is_unsafe_slope = row["p90_slope_deg"] > max_slope_deg
        is_big_drop = row["max_drop_m"] > max_recent_drop_m

        flags: list[str] = []
        if is_unsafe_slope:
            flags.append(f"unsafe slope ({row['p90_slope_deg']:.1f}° > {max_slope_deg:.0f}°)")
        if is_big_drop:
            flags.append(f"steep drop ({row['max_drop_m']:.1f}m > {max_recent_drop_m:.0f}m)")
        if is_over_mined:
            flags.append("over-mined (> zone limit)")
        if is_depleted:
            flags.append(f"depleted (< {min_worthwhile_reserve_pct:.0f}% reserve left)")

        if is_unsafe_slope or is_big_drop:
            status = "Unsafe"
            color = "red"
        elif is_over_mined:
            status = "Over-mined"
            color = "red"
        elif is_depleted:
            status = "Depleted"
            color = "yellow" if row["pct_reserve_remaining"] >= min_worthwhile_reserve_pct * 0.5 else "red"
        elif (
            row["pct_reserve_remaining"] < min_worthwhile_reserve_pct * 1.35
            or row["p90_slope_deg"] > max_slope_deg * 0.75
            or row["veg_loss_pct"] >= 25.0
        ):
            status = "Caution"
            color = "yellow"
            if row["veg_loss_pct"] >= 25.0:
                flags.append(f"high tree loss ({row['veg_loss_pct']:.0f}%)")
            else:
                flags.append("approaching slope/reserve threshold")
        else:
            status = "Safe"
            color = "green"
            flags.append("within safe limits")

        statuses.append(status)
        safety_colors.append(color)
        reasons.append("; ".join(flags))

    df["status"] = statuses
    df["safety_color"] = safety_colors
    df["reason"] = reasons
    return df


def generate_alerts(
    classified_df: pd.DataFrame,
    replanting_required: int,
    trees_lost_est: int,
    trees_permitted_cut: int,
) -> list[dict[str, str]]:
    """Build structured alert items for the Alerts panel."""
    alerts: list[dict[str, str]] = []

    if replanting_required > 0:
        alerts.append(
            {
                "severity": "high" if trees_lost_est > trees_permitted_cut else "medium",
                "zone": "Mine-wide",
                "message": f"Tree replanting pending: {replanting_required:,} trees",
                "detail": f"Estimated {trees_lost_est:,} trees lost vs {trees_permitted_cut:,} permitted.",
            }
        )

    if trees_lost_est > trees_permitted_cut and trees_permitted_cut > 0:
        alerts.append(
            {
                "severity": "critical",
                "zone": "Mine-wide",
                "message": f"Permitted tree felling exceeded by {trees_lost_est - trees_permitted_cut:,} trees",
                "detail": "Vegetation clearance exceeds approved forest diversion limit.",
            }
        )

    priority = {"Unsafe": 0, "Over-mined": 1, "Depleted": 2, "Caution": 3}
    flagged = classified_df[classified_df["status"] != "Safe"].copy()
    flagged["prio"] = flagged["status"].map(lambda s: priority.get(s, 9))
    flagged = flagged.sort_values(["prio", "extracted_tonnes"], ascending=[True, False])

    for _, r in flagged.iterrows():
        if r["status"] == "Over-mined":
            msg = f"Zone {r['zone_id']}: over-mined"
            sev = "critical"
        elif r["status"] == "Unsafe":
            msg = f"Zone {r['zone_id']}: unsafe slope"
            sev = "critical"
        elif r["status"] == "Depleted":
            msg = f"Zone {r['zone_id']}: depleted"
            sev = "high"
        else:
            msg = f"Zone {r['zone_id']}: caution"
            sev = "medium"

        alerts.append(
            {
                "severity": sev,
                "zone": str(r["zone_id"]),
                "message": msg,
                "detail": str(r["reason"]),
            }
        )

    return alerts

