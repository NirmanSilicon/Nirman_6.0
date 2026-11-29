"""Replanting planner: selects safe, low-vegetation zones and matches native Indian tree species."""
from __future__ import annotations

import pandas as pd


BUILTIN_NATIVE_SPECIES = pd.DataFrame(
    [
        {"name": "Sal (Shorea robusta)", "suitable_rainfall": "1000-2000 mm", "soil_type": "laterite red loamy", "forest_type": "Tropical Moist Deciduous"},
        {"name": "Mahua (Madhuca longifolia)", "suitable_rainfall": "750-1800 mm", "soil_type": "laterite rocky dry", "forest_type": "Dry Deciduous"},
        {"name": "Teak (Tectona grandis)", "suitable_rainfall": "900-2200 mm", "soil_type": "alluvial loamy well-drained", "forest_type": "Moist/Dry Deciduous"},
        {"name": "Bamboo (Dendrocalamus strictus)", "suitable_rainfall": "700-2000 mm", "soil_type": "sandy rocky mine-spoil", "forest_type": "Pioneer Erosion Control"},
        {"name": "Neem (Azadirachta indica)", "suitable_rainfall": "450-1200 mm", "soil_type": "rocky dry sandy laterite", "forest_type": "Dry Deciduous"},
        {"name": "Karanj (Pongamia pinnata)", "suitable_rainfall": "600-1800 mm", "soil_type": "degraded overburden rocky", "forest_type": "Reclamation Hardy"},
        {"name": "Arjun (Terminalia arjuna)", "suitable_rainfall": "800-2000 mm", "soil_type": "clayey riparian moist", "forest_type": "Riparian Buffer"},
        {"name": "Jamun (Syzygium cumini)", "suitable_rainfall": "900-2400 mm", "soil_type": "loamy moist laterite", "forest_type": "Moist Deciduous"},
    ]
)

SPECIES_NOTICE = "Sample built-in native list — verify with the Odisha Forest Department before planting."


def match_native_species(
    soil_rainfall_notes: str,
    custom_species_df: pd.DataFrame | None = None,
) -> tuple[list[str], bool]:
    """Match 3 best-fitting native tree species based on soil/rainfall notes."""
    is_custom = custom_species_df is not None and not custom_species_df.empty
    df = custom_species_df.copy() if is_custom else BUILTIN_NATIVE_SPECIES.copy()
    notes_tokens = {tok.strip(".,;:/()").lower() for tok in soil_rainfall_notes.split() if len(tok) > 2}

    scores: list[tuple[int, str]] = []
    for _, row in df.iterrows():
        haystack = " ".join(str(row.get(col, "")).lower() for col in df.columns)
        overlap = sum(1 for t in notes_tokens if t in haystack)
        # Prioritize hardy reclamation pioneers when notes mention overburden/rocky/laterite/mine
        if any(k in notes_tokens for k in ("laterite", "rocky", "overburden", "dry")) and "hardy" in haystack or "laterite" in haystack:
            overlap += 1
        scores.append((overlap, str(row["name"])))

    scores.sort(key=lambda x: x[0], reverse=True)
    top_names = [name for _, name in scores[:3]]
    if not top_names and not df.empty:
        top_names = [str(n) for n in df["name"].head(3).tolist()]
    return top_names, is_custom


def plan_replanting(
    classified_df: pd.DataFrame,
    replanting_required: int,
    soil_rainfall_notes: str = "",
    custom_species_df: pd.DataFrame | None = None,
) -> tuple[pd.DataFrame, str]:
    """Pick green (safe), low-vegetation zones and allocate replanting tree counts + matched species."""
    species_list, is_custom = match_native_species(soil_rainfall_notes, custom_species_df)
    species_str = ", ".join(species_list)
    source_note = (
        "Matched from user-uploaded species CSV."
        if is_custom
        else SPECIES_NOTICE
    )

    if replanting_required <= 0:
        return pd.DataFrame(
            columns=["zone_id", "center_lat", "center_lon", "trees_to_plant", "recommended_species", "slope_deg", "veg_cover_pct", "reason"]
        ), source_note

    # Prefer green (safe) zones with lower existing vegetation cover
    candidates = classified_df[
        (classified_df["safety_color"] == "green") & (classified_df["veg_after_frac"] < 0.65)
    ].copy()

    # Fallback if all green zones are densely vegetated -> pick safest low-veg zones
    if candidates.empty:
        candidates = classified_df[classified_df["safety_color"] != "red"].sort_values(
            ["veg_after_frac", "p90_slope_deg"]
        ).head(6)
    else:
        candidates = candidates.sort_values(["veg_after_frac", "p90_slope_deg"])

    if candidates.empty:
        return pd.DataFrame(
            columns=["zone_id", "center_lat", "center_lon", "trees_to_plant", "recommended_species", "slope_deg", "veg_cover_pct", "reason"]
        ), source_note

    selected = candidates.head(min(8, len(candidates))).copy()
    # Distribute trees inversely proportional to existing vegetation fraction
    weights = (1.0 - selected["veg_after_frac"].clip(0.0, 0.9)).values
    weights = weights / weights.sum()
    allocations = [int(round(replanting_required * w)) for w in weights]
    # Adjust rounding diff on the first site
    if allocations:
        allocations[0] += replanting_required - sum(allocations)

    plan_rows = []
    for (_, z), n_trees in zip(selected.iterrows(), allocations):
        plan_rows.append(
            {
                "zone_id": z["zone_id"],
                "center_lat": z["center_lat"],
                "center_lon": z["center_lon"],
                "minlon": z["minlon"],
                "minlat": z["minlat"],
                "maxlon": z["maxlon"],
                "maxlat": z["maxlat"],
                "trees_to_plant": max(0, int(n_trees)),
                "recommended_species": species_str,
                "slope_deg": z["p90_slope_deg"],
                "veg_cover_pct": round(z["veg_after_frac"] * 100.0, 1),
                "reason": "Safe slope (green) & open/cleared surface",
            }
        )

    return pd.DataFrame(plan_rows), source_note

