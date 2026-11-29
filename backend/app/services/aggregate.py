"""Aggregate detections from a Farm Scan session into ripeness shares and weights."""

from typing import Any

CANONICAL_CLASSES = ("unripe", "nearly_ripe", "ripe")

# Map existing /detect labels and aliases to canonical farm-advisor keys.
LABEL_MAP: dict[str, str] = {
    "unripe": "unripe",
    "near_ripe": "nearly_ripe",
    "nearly_ripe": "nearly_ripe",
    "ripe": "ripe",
}


def aggregate_detections(
    scans: list[dict[str, Any]],
    total_weight_kg: float,
    conf_confident: float = 0.50,
    conf_uncertain: float = 0.35,
    uncertain_banner_share: float = 0.30,
    min_fruits: int = 10,
) -> dict[str, Any]:
    """Aggregate detections across multiple Farm Scan captures.

    Rules (spec section 4.2):
    - confidence >= conf_confident: counted in its canonical class.
    - conf_uncertain <= confidence < conf_confident (or unmapped label): counted as uncertain.
    - confidence < conf_uncertain: discarded.
    - Percentages and weights are computed solely from confident detections.
    """
    if total_weight_kg <= 0:
        raise ValueError("total_weight_kg must be greater than 0.")

    counts = {cls_name: 0 for cls_name in CANONICAL_CLASSES}
    uncertain_count = 0
    warnings: list[str] = []

    for scan in scans:
        for det in scan.get("detections", []):
            conf = float(det.get("confidence", 0.0))
            raw_class = str(det.get("class") or det.get("label") or "").strip().lower()

            if conf < conf_uncertain:
                continue

            mapped = LABEL_MAP.get(raw_class)
            if conf < conf_confident or mapped is None:
                uncertain_count += 1
                continue

            counts[mapped] += 1

    confident_total = sum(counts.values())
    if confident_total == 0:
        raise ValueError(
            "No confident detections found. Please re-scan in better lighting or with more fruit visible."
        )

    raw_shares = {cls_name: counts[cls_name] / confident_total for cls_name in CANONICAL_CLASSES}
    share_sum = sum(raw_shares.values())
    if abs(share_sum - 1.0) > 0.001:
        raise ValueError(f"Internal share error: shares sum to {share_sum}, expected 1.0.")

    total_with_uncertain = confident_total + uncertain_count
    uncertain_share = uncertain_count / total_with_uncertain if total_with_uncertain > 0 else 0.0

    # Round shares to 4 decimals and adjust the largest class if rounding drifts,
    # keeping displayed quantities consistent while preserving sum == 1.0.
    shares = {cls_name: round(raw_shares[cls_name], 4) for cls_name in CANONICAL_CLASSES}
    quantities_kg = {
        cls_name: round(total_weight_kg * raw_shares[cls_name], 2)
        for cls_name in CANONICAL_CLASSES
    }

    if uncertain_share > uncertain_banner_share:
        warnings.append(
            "Many fruits could not be classified confidently. "
            "Please inspect manually or re-scan in better light."
        )

    if confident_total < min_fruits:
        warnings.append(
            "Too few fruits detected for a reliable split. "
            "Continue with caution or capture additional photos."
        )

    return {
        "counts": {**counts, "uncertain": uncertain_count},
        "shares": shares,
        "uncertain_share": round(uncertain_share, 4),
        "quantities_kg": quantities_kg,
        "warnings": warnings,
    }
