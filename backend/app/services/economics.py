"""Pure deterministic economics engine for per-class market recommendations.

Important (spec section 3.1):
  Q is the quantity LOADED onto the vehicle, not the quantity sold.
  Profit = (Q * MP) - TC - SC, where SC = Q * s * MP.
  Equivalent form: Profit = Q * (1 - s) * MP - TC.
  Defining Q as loaded quantity avoids subtracting spoilage twice.
"""

from typing import Any

from app.services.spoilage import compute_spoilage_for_option

CANONICAL_CLASSES = ("unripe", "nearly_ripe", "ripe")


def compute_profit_breakdown(
    quantity_kg: float,
    market_price_per_kg: float,
    spoilage_fraction: float,
    transport_cost: float,
) -> dict[str, float]:
    """Compute gross revenue, spoilage cost, and estimated profit from Q, MP, s, and TC.

    Q is the loaded quantity (kg) so spoilage is deducted once via SC = Q * s * MP.
    """
    revenue = quantity_kg * market_price_per_kg
    sc = quantity_kg * spoilage_fraction * market_price_per_kg
    profit = revenue - transport_cost - sc
    return {
        "revenue": round(revenue, 2),
        "tc": round(transport_cost, 2),
        "sc": round(sc, 2),
        "profit": round(profit, 2),
    }


def compute_market_option(
    ripeness_class: str,
    quantity_kg: float,
    market: dict[str, Any],
    ambient_temp_c: float,
    config: dict[str, Any],
    spoilage_override: float | None = None,
    tc_override: float | None = None,
) -> dict[str, Any]:
    """Compute estimated spoilage, transport cost, and profit for one (class, market) pair."""
    class_cfg = config["classes"][ripeness_class]
    transport_cfg = config["transport"]

    mp = market["price_per_kg"] * class_cfg["price_multiplier"]

    spoilage_result = compute_spoilage_for_option(
        ripeness_class,
        market["distance_km"],
        ambient_temp_c,
        market.get("reefer", False),
        config,
        market.get("reefer_setpoint_c"),
    )

    s = spoilage_override if spoilage_override is not None else spoilage_result["spoilage_fraction"]
    transit_days = spoilage_result["transit_days"]

    if tc_override is not None:
        tc = tc_override
    else:
        tc = quantity_kg * (
            transport_cfg["handling_fee_per_kg"]
            + transport_cfg["rate_per_kg_km"] * market["distance_km"]
        )
        if market.get("reefer", False):
            tc += quantity_kg * transport_cfg["reefer_cost_per_kg_day"] * transit_days

    breakdown = compute_profit_breakdown(quantity_kg, mp, s, tc)

    return {
        **spoilage_result,
        "spoilage_fraction": round(s, 4),
        **breakdown,
    }


def recommend_for_class(
    ripeness_class: str,
    quantity_kg: float,
    local_market: dict[str, Any],
    distant_market: dict[str, Any],
    ambient_temp_c: float,
    config: dict[str, Any],
    similar_profit_pct: float = 0.05,
) -> dict[str, Any]:
    """Evaluate local and distant options for one class and select the recommended route."""
    local_opt = compute_market_option(
        ripeness_class, quantity_kg, local_market, ambient_temp_c, config
    )
    distant_opt = compute_market_option(
        ripeness_class, quantity_kg, distant_market, ambient_temp_c, config
    )

    options = {"local": local_opt, "distant": distant_opt}
    feasible_options = {k: v for k, v in options.items() if v["feasible"]}

    confidence_note: str | None = None

    if not feasible_options:
        recommendation = "hold_or_process"
        confidence_note = (
            "Loss expected in both markets: consider processing, "
            "a nearer aggregator, or delaying sale (if fruit is unripe)"
        )
    elif len(feasible_options) == 1:
        only_key = next(iter(feasible_options))
        if feasible_options[only_key]["profit"] <= 0:
            recommendation = "hold_or_process"
            confidence_note = (
                "Loss expected in both markets: consider processing, "
                "a nearer aggregator, or delaying sale (if fruit is unripe)"
            )
        else:
            recommendation = only_key
    else:
        local_profit = feasible_options["local"]["profit"]
        distant_profit = feasible_options["distant"]["profit"]
        best_key = "local" if local_profit >= distant_profit else "distant"
        best_profit = max(local_profit, distant_profit)
        worst_profit = min(local_profit, distant_profit)

        if best_profit <= 0:
            recommendation = "hold_or_process"
            confidence_note = (
                "Loss expected in both markets: consider processing, "
                "a nearer aggregator, or delaying sale (if fruit is unripe)"
            )
        else:
            recommendation = best_key
            if abs(best_profit - worst_profit) / best_profit < similar_profit_pct:
                confidence_note = "Similar profit: choose by convenience"

    return {
        "options": options,
        "recommendation": recommendation,
        "confidence_note": confidence_note,
    }


def compute_recommendation(
    quantities_kg: dict[str, float],
    local_market: dict[str, Any],
    distant_market: dict[str, Any],
    ambient_temp_c: float,
    config: dict[str, Any],
) -> dict[str, Any]:
    """Compute per-class recommendations, single-market baselines, and estimated uplift."""
    thresholds = config.get("thresholds", {})
    similar_profit_pct = thresholds.get("similar_profit_pct", 0.05)

    per_class: dict[str, Any] = {}
    total_recommended = 0.0
    total_all_local = 0.0
    total_all_distant = 0.0

    for cls_name in CANONICAL_CLASSES:
        qty = quantities_kg.get(cls_name, 0.0)
        result = recommend_for_class(
            cls_name,
            qty,
            local_market,
            distant_market,
            ambient_temp_c,
            config,
            similar_profit_pct,
        )
        per_class[cls_name] = result

        rec = result["recommendation"]
        if rec in ("local", "distant"):
            total_recommended += result["options"][rec]["profit"]

        total_all_local += result["options"]["local"]["profit"]
        total_all_distant += result["options"]["distant"]["profit"]

    best_single = max(total_all_local, total_all_distant)
    uplift = total_recommended - best_single

    return {
        "per_class": per_class,
        "totals": {
            "recommended_profit": round(total_recommended, 2),
            "all_local_profit": round(total_all_local, 2),
            "all_distant_profit": round(total_all_distant, 2),
            "uplift_vs_best_single_market": round(uplift, 2),
        },
    }
