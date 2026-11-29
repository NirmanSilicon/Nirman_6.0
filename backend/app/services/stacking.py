"""Three-tier crate stacking plan for the Wastage Shield (spec section 8)."""

from typing import Any


def _has_ripe_fruit(crate: dict[str, Any]) -> bool:
    """Return True when a crate has dominant_class == 'ripe' or positive ripe share."""
    if crate.get("dominant_class") == "ripe":
        return True
    comp = crate.get("composition")
    return isinstance(comp, dict) and comp.get("ripe", 0.0) > 0


def _ripeness_sort_key(crate: dict[str, Any]) -> tuple[float, float, float]:
    """Sort heavier crates first; break ties by lower ripe and nearly_ripe share."""
    weight = float(crate.get("weight_kg", 0.0))
    comp = crate.get("composition")
    if isinstance(comp, dict):
        ripe_share = float(comp.get("ripe", 0.0))
        nearly_share = float(comp.get("nearly_ripe", 0.0))
    else:
        dom = crate.get("dominant_class", "unripe")
        ripe_share = 1.0 if dom == "ripe" else 0.0
        nearly_share = 1.0 if dom == "nearly_ripe" else 0.0
    return (-weight, ripe_share, nearly_share)


def compute_stacking_plan(crates: list[dict[str, Any]]) -> dict[str, Any]:
    """Arrange crates into three tiers: Tier 1 (floor), Tier 2, Tier 3 (top).

    Heavier crates go on lower tiers to limit compression bruising.
    Any crate containing ripe fruit is forced to Tier 3 (top) and flagged for local sale.
    """
    if not crates:
        return {
            "tiers": {"tier_1_floor": [], "tier_2_middle": [], "tier_3_top": []},
            "warnings": [],
            "text_blueprint": "Tier 1 (floor): none | Tier 2: none | Tier 3 (top): none",
        }

    ripe_crates = [c for c in crates if _has_ripe_fruit(c)]
    other_crates = [c for c in crates if not _has_ripe_fruit(c)]

    other_crates.sort(key=_ripeness_sort_key)

    n = len(other_crates)
    third = n // 3
    remainder = n % 3

    t1_end = third + (1 if remainder >= 1 else 0)
    t2_end = t1_end + third + (1 if remainder >= 2 else 0)

    tier1 = [c["id"] for c in other_crates[:t1_end]]
    tier2 = [c["id"] for c in other_crates[t1_end:t2_end]]
    tier3 = [c["id"] for c in other_crates[t2_end:]] + [c["id"] for c in ripe_crates]

    warnings = [
        f"Crate {c['id']}: Local sale only: do not long-haul"
        for c in ripe_crates
    ]

    blueprint = (
        f"Tier 1 (floor): {', '.join(tier1) or 'none'} | "
        f"Tier 2: {', '.join(tier2) or 'none'} | "
        f"Tier 3 (top): {', '.join(tier3) or 'none'}"
    )

    return {
        "tiers": {
            "tier_1_floor": tier1,
            "tier_2_middle": tier2,
            "tier_3_top": tier3,
        },
        "warnings": warnings,
        "text_blueprint": blueprint,
    }
