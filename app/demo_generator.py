"""High-resolution realistic per-mine raster & DEM generator (Odisha Belt Baselines)."""
from __future__ import annotations

import hashlib
import math
from pathlib import Path
from typing import Any

import cv2
import numpy as np
import pandas as pd
import rasterio
from rasterio.transform import from_bounds

from .io_loader import LoadedDEM, LoadedRaster, load_dem_bytes, load_satellite_bytes
from .odisha_directory import MINERAL_DENSITIES, load_base_odisha_mines


SAMPLE_DIR = Path(__file__).resolve().parents[1] / "sample_data"
CACHE_VERSION = "demo_cache_v4"

# Belt- & mine-specific geological, elevation, and regulatory compliance baselines
# across Odisha's 24 seeded mines. Each entry gives distinct terrain morphology,
# real regional elevation, pit depth, bench steepness, forest density, and compliance state.
MINE_GEOLOGY_PROFILES: dict[str, dict[str, Any]] = {
    "OD-KNJ-01": {  # Joda East Iron Mine (Keonjhar)
        "base_elev_m": 565.0, "relief_m": 42.0, "morphology": "amphitheater",
        "depth_before_m": 24.0, "depth_after_m": 58.0, "benches": 6, "riser_frac": 0.28,
        "has_sump": False, "dump_height_m": 20.0, "reclaimed_ob": 0.20,
        "limit_util": 2.15, "reserve_mult": 2.35, "tree_permit_ratio": 0.42,
        "replant_ratio": "1:2", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 8, "max_slope_deg": 45.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Keonjhar hematitic red laterite hill soil, 1510 mm annual monsoon rainfall",
    },
    "OD-KNJ-02": {  # Bolani Iron Ore Mine (Keonjhar)
        "base_elev_m": 612.0, "relief_m": 48.0, "morphology": "twin_pit",
        "depth_before_m": 16.0, "depth_after_m": 27.5, "benches": 5, "riser_frac": 0.48,
        "has_sump": False, "dump_height_m": 14.0, "reclaimed_ob": 0.65,
        "limit_util": 0.78, "reserve_mult": 3.80, "tree_permit_ratio": 1.18,
        "replant_ratio": "1:2", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 9, "max_slope_deg": 45.0, "max_drop_m": 30.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Barbil-Bolani ferruginous loamy ridge soil, 1560 mm monsoon rainfall",
    },
    "OD-KNJ-03": {  # Thakurani Iron Ore Block (Keonjhar)
        "base_elev_m": 545.0, "relief_m": 34.0, "morphology": "compact_bowl",
        "depth_before_m": 14.0, "depth_after_m": 49.0, "benches": 5, "riser_frac": 0.26,
        "has_sump": False, "dump_height_m": 17.0, "reclaimed_ob": 0.15,
        "limit_util": 2.35, "reserve_mult": 1.85, "tree_permit_ratio": 0.52,
        "replant_ratio": "1:3", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 7, "max_slope_deg": 44.0, "max_drop_m": 28.0,
        "year_before": 2021, "year_after": 2025,
        "soil_notes": "Thakurani iron belt rocky laterite, 1490 mm monsoon rainfall",
    },
    "OD-KNJ-04": {  # Khandbandh Iron & Manganese Mine (Keonjhar)
        "base_elev_m": 530.0, "relief_m": 28.0, "morphology": "serpentine_bench",
        "depth_before_m": 18.0, "depth_after_m": 35.0, "benches": 5, "riser_frac": 0.36,
        "has_sump": False, "dump_height_m": 15.0, "reclaimed_ob": 0.40,
        "limit_util": 1.15, "reserve_mult": 2.95, "tree_permit_ratio": 0.85,
        "replant_ratio": "1:2", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 8, "max_slope_deg": 42.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Joda-Khandbandh manganiferous clay-laterite, 1470 mm rainfall",
    },
    "OD-KNJ-05": {  # Gandhamardan Iron Ore Mine (Keonjhar)
        "base_elev_m": 742.0, "relief_m": 62.0, "morphology": "ridge_saddle",
        "depth_before_m": 19.0, "depth_after_m": 44.0, "benches": 6, "riser_frac": 0.34,
        "has_sump": False, "dump_height_m": 21.0, "reclaimed_ob": 0.35,
        "limit_util": 1.25, "reserve_mult": 3.10, "tree_permit_ratio": 0.78,
        "replant_ratio": "1:3", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 10, "max_slope_deg": 44.0, "max_drop_m": 29.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Gandhamardan high hill laterite & Sal forest loam, 1590 mm rainfall",
    },
    "OD-KNJ-06": {  # Daitari Iron Ore Mine (Keonjhar)
        "base_elev_m": 790.0, "relief_m": 68.0, "morphology": "ridge_saddle",
        "depth_before_m": 21.0, "depth_after_m": 41.0, "benches": 6, "riser_frac": 0.38,
        "has_sump": False, "dump_height_m": 18.0, "reclaimed_ob": 0.48,
        "limit_util": 1.12, "reserve_mult": 3.25, "tree_permit_ratio": 0.92,
        "replant_ratio": "1:3", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 9, "max_slope_deg": 45.0, "max_drop_m": 30.0,
        "year_before": 2019, "year_after": 2025,
        "soil_notes": "Daitari steep iron-hill rocky regolith, 1610 mm monsoon rainfall",
    },
    "OD-SND-01": {  # Barsuan Iron Ore Mine (Sundargarh)
        "base_elev_m": 695.0, "relief_m": 58.0, "morphology": "escarpment_cut",
        "depth_before_m": 22.0, "depth_after_m": 46.0, "benches": 7, "riser_frac": 0.37,
        "has_sump": False, "dump_height_m": 22.0, "reclaimed_ob": 0.55,
        "limit_util": 1.05, "reserve_mult": 3.90, "tree_permit_ratio": 1.05,
        "replant_ratio": "1:3", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 10, "max_slope_deg": 45.0, "max_drop_m": 30.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Bonai-Barsuan escarpment red loamy forest soil, 1580 mm rainfall",
    },
    "OD-SND-02": {  # Kalta Iron Ore Mine (Sundargarh)
        "base_elev_m": 585.0, "relief_m": 30.0, "morphology": "compact_bowl",
        "depth_before_m": 12.0, "depth_after_m": 24.5, "benches": 4, "riser_frac": 0.54,
        "has_sump": False, "dump_height_m": 11.0, "reclaimed_ob": 0.72,
        "limit_util": 0.65, "reserve_mult": 4.40, "tree_permit_ratio": 1.35,
        "replant_ratio": "1:2", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 7, "max_slope_deg": 46.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Koira plateau red-brown gritty soil, 1520 mm monsoon rainfall",
    },
    "OD-SND-03": {  # Koira Manganese & Iron Block (Sundargarh)
        "base_elev_m": 552.0, "relief_m": 26.0, "morphology": "multi_pocket",
        "depth_before_m": 13.0, "depth_after_m": 33.5, "benches": 4, "riser_frac": 0.35,
        "has_sump": False, "dump_height_m": 12.0, "reclaimed_ob": 0.30,
        "limit_util": 1.55, "reserve_mult": 2.25, "tree_permit_ratio": 0.74,
        "replant_ratio": "1:2", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 8, "max_slope_deg": 42.0, "max_drop_m": 26.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Koira phyllitic-laterite manganese belt, 1500 mm rainfall",
    },
    "OD-SND-04": {  # Biramitrapur Limestone & Dolomite Mine (Sundargarh)
        "base_elev_m": 245.0, "relief_m": 18.0, "morphology": "quarry_steps",
        "depth_before_m": 14.0, "depth_after_m": 26.0, "benches": 4, "riser_frac": 0.56,
        "has_sump": True, "sump_level": 0.78, "dump_height_m": 10.0, "reclaimed_ob": 0.68,
        "limit_util": 0.72, "reserve_mult": 4.60, "tree_permit_ratio": 1.30,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 8, "max_slope_deg": 48.0, "max_drop_m": 30.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Biramitrapur calcareous red sandy loam, 1340 mm annual rainfall",
    },
    "OD-SND-05": {  # Rajgangpur Lanjiberna Limestone Mine (Sundargarh)
        "base_elev_m": 235.0, "relief_m": 20.0, "morphology": "twin_pit",
        "depth_before_m": 15.0, "depth_after_m": 35.5, "benches": 5, "riser_frac": 0.40,
        "has_sump": True, "sump_level": 0.72, "dump_height_m": 14.0, "reclaimed_ob": 0.50,
        "limit_util": 1.22, "reserve_mult": 3.10, "tree_permit_ratio": 0.95,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 8, "max_slope_deg": 46.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Lanjiberna dolomitic-limestone alluvial pockets, 1310 mm rainfall",
    },
    "OD-JJP-01": {  # Sukinda Chromite Mine (Jajpur)
        "base_elev_m": 135.0, "relief_m": 16.0, "morphology": "deep_trench",
        "depth_before_m": 26.0, "depth_after_m": 69.0, "benches": 7, "riser_frac": 0.22,
        "has_sump": True, "sump_level": 0.62, "dump_height_m": 23.0, "reclaimed_ob": 0.25,
        "limit_util": 2.25, "reserve_mult": 2.05, "tree_permit_ratio": 0.48,
        "replant_ratio": "1:3", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 8, "max_slope_deg": 38.0, "max_drop_m": 26.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Sukinda ultramafic serpentinite-nickeliferous laterite, 1480 mm rainfall",
    },
    "OD-JJP-02": {  # Kaliapani Chromite Mine (Jajpur)
        "base_elev_m": 142.0, "relief_m": 18.0, "morphology": "twin_pit",
        "depth_before_m": 24.0, "depth_after_m": 58.0, "benches": 6, "riser_frac": 0.26,
        "has_sump": True, "sump_level": 0.66, "dump_height_m": 24.0, "reclaimed_ob": 0.34,
        "limit_util": 1.85, "reserve_mult": 2.30, "tree_permit_ratio": 0.62,
        "replant_ratio": "1:3", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 9, "max_slope_deg": 40.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Sukinda valley chromitite overburden laterite, 1490 mm rainfall",
    },
    "OD-JJP-03": {  # South Kaliapani Chromite Mine (Jajpur)
        "base_elev_m": 148.0, "relief_m": 17.0, "morphology": "deep_trench",
        "depth_before_m": 20.0, "depth_after_m": 47.0, "benches": 5, "riser_frac": 0.31,
        "has_sump": True, "sump_level": 0.70, "dump_height_m": 19.0, "reclaimed_ob": 0.45,
        "limit_util": 1.35, "reserve_mult": 2.60, "tree_permit_ratio": 0.80,
        "replant_ratio": "1:2", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 8, "max_slope_deg": 40.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Damsal valley limonite-chromite weathered mantle, 1475 mm rainfall",
    },
    "OD-ANG-01": {  # Bharatpur Opencast Coal Mine (Angul - Talcher)
        "base_elev_m": 115.0, "relief_m": 11.0, "morphology": "coal_boxcut",
        "depth_before_m": 22.0, "depth_after_m": 51.0, "benches": 6, "riser_frac": 0.28,
        "has_sump": True, "sump_level": 0.65, "dump_height_m": 25.0, "reclaimed_ob": 0.35,
        "limit_util": 1.95, "reserve_mult": 2.45, "tree_permit_ratio": 0.58,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 9, "max_slope_deg": 38.0, "max_drop_m": 26.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Talcher Gondwana sandstone-shale sandy loam, 1320 mm rainfall",
    },
    "OD-ANG-02": {  # Lingaraj Opencast Coal Mine (Angul - Talcher)
        "base_elev_m": 122.0, "relief_m": 12.0, "morphology": "wide_strip",
        "depth_before_m": 19.0, "depth_after_m": 42.0, "benches": 5, "riser_frac": 0.34,
        "has_sump": True, "sump_level": 0.72, "dump_height_m": 22.0, "reclaimed_ob": 0.45,
        "limit_util": 1.32, "reserve_mult": 2.75, "tree_permit_ratio": 0.88,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 9, "max_slope_deg": 38.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Talcher Brahmani basin Barakar coal-bearing soil, 1310 mm rainfall",
    },
    "OD-ANG-03": {  # Bhubaneswari Opencast Coal Mine (Angul - Talcher)
        "base_elev_m": 118.0, "relief_m": 10.0, "morphology": "wide_strip",
        "depth_before_m": 15.0, "depth_after_m": 26.5, "benches": 4, "riser_frac": 0.50,
        "has_sump": False, "dump_height_m": 16.0, "reclaimed_ob": 0.78,
        "limit_util": 0.68, "reserve_mult": 4.20, "tree_permit_ratio": 1.22,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 8, "max_slope_deg": 38.0, "max_drop_m": 28.0,
        "year_before": 2021, "year_after": 2025,
        "soil_notes": "Talcher reclaimed OB sandy-clay soil, 1325 mm monsoon rainfall",
    },
    "OD-JHS-01": {  # Lakhanpur Opencast Coal Mine (Jharsuguda - IB Valley)
        "base_elev_m": 205.0, "relief_m": 15.0, "morphology": "double_boxcut",
        "depth_before_m": 21.0, "depth_after_m": 54.0, "benches": 6, "riser_frac": 0.27,
        "has_sump": True, "sump_level": 0.64, "dump_height_m": 26.0, "reclaimed_ob": 0.30,
        "limit_util": 2.05, "reserve_mult": 2.40, "tree_permit_ratio": 0.55,
        "replant_ratio": "1:2", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 10, "max_slope_deg": 38.0, "max_drop_m": 27.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "IB Valley Gondwana sandstone & red-yellow loam, 1410 mm rainfall",
    },
    "OD-JHS-02": {  # Samaleswari Opencast Coal Mine (Jharsuguda - IB Valley)
        "base_elev_m": 212.0, "relief_m": 14.0, "morphology": "multi_pocket",
        "depth_before_m": 17.0, "depth_after_m": 34.0, "benches": 5, "riser_frac": 0.39,
        "has_sump": True, "sump_level": 0.74, "dump_height_m": 17.0, "reclaimed_ob": 0.58,
        "limit_util": 1.12, "reserve_mult": 3.40, "tree_permit_ratio": 1.02,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 9, "max_slope_deg": 38.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "IB Valley alluvial-sandstone transitional soil, 1390 mm rainfall",
    },
    "OD-JHS-03": {  # Belpahar Opencast Coal Mine (Jharsuguda - IB Valley)
        "base_elev_m": 218.0, "relief_m": 16.0, "morphology": "serpentine_bench",
        "depth_before_m": 18.0, "depth_after_m": 40.0, "benches": 5, "riser_frac": 0.33,
        "has_sump": True, "sump_level": 0.70, "dump_height_m": 19.0, "reclaimed_ob": 0.42,
        "limit_util": 1.38, "reserve_mult": 2.95, "tree_permit_ratio": 0.76,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 9, "max_slope_deg": 38.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Belpahar IB seam lateritic sandstone loam, 1400 mm rainfall",
    },
    "OD-KPT-01": {  # Panchpatmali Bauxite Mine (Koraput - Eastern Ghats)
        "base_elev_m": 1285.0, "relief_m": 54.0, "morphology": "plateau_strip",
        "depth_before_m": 9.0, "depth_after_m": 21.0, "benches": 3, "riser_frac": 0.58,
        "has_sump": False, "dump_height_m": 7.0, "reclaimed_ob": 0.85,
        "limit_util": 0.62, "reserve_mult": 5.20, "tree_permit_ratio": 1.38,
        "replant_ratio": "1:3", "forest_preset": "Moderately Dense Forest (280 trees/ha)",
        "grid_n": 12, "max_slope_deg": 45.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Eastern Ghats high khondalite-bauxite laterite plateau, 1640 mm rainfall",
    },
    "OD-RYG-01": {  # Baphlimali Bauxite Mine (Rayagada)
        "base_elev_m": 1042.0, "relief_m": 48.0, "morphology": "plateau_strip",
        "depth_before_m": 10.0, "depth_after_m": 24.5, "benches": 3, "riser_frac": 0.52,
        "has_sump": False, "dump_height_m": 8.0, "reclaimed_ob": 0.72,
        "limit_util": 0.88, "reserve_mult": 3.85, "tree_permit_ratio": 1.08,
        "replant_ratio": "1:3", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 9, "max_slope_deg": 45.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Rayagada Baphlimali aluminous laterite plateau, 1580 mm rainfall",
    },
    "OD-KPT-02": {  # Kodingamali Bauxite Mine (Koraput)
        "base_elev_m": 1180.0, "relief_m": 58.0, "morphology": "ridge_saddle",
        "depth_before_m": 8.0, "depth_after_m": 28.0, "benches": 4, "riser_frac": 0.42,
        "has_sump": False, "dump_height_m": 9.0, "reclaimed_ob": 0.45,
        "limit_util": 1.18, "reserve_mult": 3.15, "tree_permit_ratio": 0.84,
        "replant_ratio": "1:3", "forest_preset": "Dense Forest (400 trees/ha)",
        "grid_n": 8, "max_slope_deg": 44.0, "max_drop_m": 26.0,
        "year_before": 2021, "year_after": 2025,
        "soil_notes": "Koraput steep bauxite hilltop & moist deciduous edge, 1670 mm rainfall",
    },
    "OD-BRG-01": {  # Dunguri Limestone Mine (Bargarh)
        "base_elev_m": 258.0, "relief_m": 16.0, "morphology": "quarry_steps",
        "depth_before_m": 11.0, "depth_after_m": 20.5, "benches": 3, "riser_frac": 0.62,
        "has_sump": False, "dump_height_m": 8.0, "reclaimed_ob": 0.80,
        "limit_util": 0.58, "reserve_mult": 5.40, "tree_permit_ratio": 1.45,
        "replant_ratio": "1:2", "forest_preset": "Open Forest (160 trees/ha)",
        "grid_n": 7, "max_slope_deg": 48.0, "max_drop_m": 28.0,
        "year_before": 2020, "year_after": 2025,
        "soil_notes": "Bargarh Vindhyan limestone red sandy-clay plain, 1210 mm rainfall",
    },
}

_FALLBACK_MORPHOLOGIES = [
    "amphitheater", "twin_pit", "compact_bowl", "serpentine_bench",
    "ridge_saddle", "coal_boxcut", "plateau_strip", "quarry_steps", "multi_pocket",
]


def _get_mine_profile(mine: dict[str, Any]) -> dict[str, Any]:
    """Return bespoke real-belt profile for seeded Odisha mines, or deterministic custom profile."""
    mine_id = str(mine.get("mine_id") or "OD-KNJ-01")
    if mine_id in MINE_GEOLOGY_PROFILES:
        return dict(MINE_GEOLOGY_PROFILES[mine_id])

    mineral = str(mine.get("mineral", "iron ore")).lower()
    h_int = int(hashlib.md5(mine_id.encode("utf-8")).hexdigest()[:8], 16)
    rng = np.random.default_rng(h_int)

    elev_by_mineral = {
        "bauxite": float(rng.uniform(1020.0, 1290.0)),
        "iron ore": float(rng.uniform(520.0, 760.0)),
        "manganese": float(rng.uniform(490.0, 620.0)),
        "chromite": float(rng.uniform(125.0, 175.0)),
        "coal": float(rng.uniform(110.0, 225.0)),
        "limestone": float(rng.uniform(220.0, 285.0)),
    }
    morph = _FALLBACK_MORPHOLOGIES[h_int % len(_FALLBACK_MORPHOLOGIES)]
    if mineral == "bauxite":
        morph = "plateau_strip"
    elif mineral == "coal":
        morph = "coal_boxcut"
    elif mineral == "limestone":
        morph = "quarry_steps"

    depth_after = float(rng.uniform(22.0, 56.0))
    return {
        "base_elev_m": elev_by_mineral.get(mineral, float(rng.uniform(280.0, 560.0))),
        "relief_m": float(rng.uniform(16.0, 48.0)),
        "morphology": morph,
        "depth_before_m": round(depth_after * float(rng.uniform(0.32, 0.50)), 1),
        "depth_after_m": round(depth_after, 1),
        "benches": int(rng.integers(4, 7)),
        "riser_frac": float(rng.uniform(0.28, 0.55)),
        "has_sump": mineral in ("coal", "chromite", "limestone") and bool(h_int % 2 == 0),
        "sump_level": 0.68,
        "dump_height_m": float(rng.uniform(10.0, 22.0)),
        "reclaimed_ob": float(rng.uniform(0.25, 0.75)),
        "limit_util": float(rng.uniform(0.68, 1.18)),
        "reserve_mult": float(rng.uniform(2.1, 4.4)),
        "tree_permit_ratio": float(rng.uniform(0.55, 1.35)),
        "replant_ratio": "1:3" if mineral in ("bauxite", "chromite") else "1:2",
        "forest_preset": "Dense Forest (400 trees/ha)" if mineral in ("iron ore", "bauxite") else "Moderately Dense Forest (280 trees/ha)",
        "grid_n": int(rng.choice([7, 8, 9, 10])),
        "max_slope_deg": 38.0 if mineral in ("coal", "chromite") else 45.0,
        "max_drop_m": 28.0,
        "year_before": 2020,
        "year_after": 2025,
        "soil_notes": f"Odisha {mine.get('district', 'belt')} {mineral} bearing lateritic-loamy soil, 1420 mm rainfall",
    }


def ensure_species_csv() -> Path:
    SAMPLE_DIR.mkdir(parents=True, exist_ok=True)
    species_path = SAMPLE_DIR / "native_species.csv"
    if not species_path.exists():
        df = pd.DataFrame(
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
        df.to_csv(species_path, index=False)
    return species_path


def _fractal_noise(h: int, w: int, rng: np.random.Generator) -> np.ndarray:
    acc = np.zeros((h, w), dtype=np.float32)
    for grid_sz, weight in ((6, 0.50), (14, 0.30), (32, 0.14), (72, 0.06)):
        coarse = rng.normal(0.0, 1.0, (grid_sz, grid_sz)).astype(np.float32)
        up = cv2.resize(coarse, (w, h), interpolation=cv2.INTER_CUBIC)
        acc += up * weight
    return (acc - acc.mean()) / (acc.std() + 1e-6)


def _terraced_benches(r_field: np.ndarray, max_depth: float, num_benches: int = 5, riser_frac: float = 0.35) -> np.ndarray:
    """Create crisp flat-tread, steep-face open-cast mining benches."""
    t = np.clip(1.0 - r_field, 0.0, 1.0)
    scaled = t * float(num_benches)
    idx = np.floor(scaled)
    frac = scaled - idx
    riser = np.clip(frac / max(0.15, float(riser_frac)), 0.0, 1.0)
    stepped = (idx + riser) / float(num_benches)
    return (stepped * max_depth).astype(np.float32)


def _box_metric(x: np.ndarray, y: np.ndarray, rx: float, ry: float, power: float = 3.6) -> np.ndarray:
    """Superellipse distance for rectangular coal box-cuts and limestone benches."""
    return (np.abs(x / rx) ** power + np.abs(y / ry) ** power) ** (1.0 / power)


def _synthesize_pit_morphology(
    morph: str,
    xr: np.ndarray,
    yr: np.ndarray,
    xx: np.ndarray,
    yy: np.ndarray,
    fbm: np.ndarray,
    rng: np.random.Generator,
    prof: dict[str, Any],
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Generate distinct pre/post pit excavation depths, overburden mound, haul road, and base hill."""
    d_b = float(prof["depth_before_m"])
    d_a = float(prof["depth_after_m"])
    benches = int(prof["benches"])
    riser = float(prof["riser_frac"])
    relief = float(prof["relief_m"])
    dump_h = float(prof["dump_height_m"])

    phase1 = float(rng.uniform(0.0, 3.14))
    phase2 = float(rng.uniform(0.0, 3.14))
    natural_hill = (
        float(prof["base_elev_m"])
        + relief * 0.45 * np.sin(xx * 1.35 + phase1)
        + relief * 0.35 * np.cos(yy * 1.25 + phase2)
        + relief * 0.18 * fbm
    ).astype(np.float32)

    if morph == "twin_pit":
        r_old_1 = np.hypot((xr + 0.32) / 0.25, (yr + 0.14) / 0.20) + 0.03 * fbm
        r_old_2 = np.hypot((xr - 0.30) / 0.22, (yr - 0.18) / 0.18) + 0.03 * fbm
        pit_b = np.maximum(_terraced_benches(r_old_1, d_b, max(2, benches - 2), riser), _terraced_benches(r_old_2, d_b * 0.85, max(2, benches - 2), riser))

        r_new_1 = np.hypot((xr + 0.30) / 0.42, (yr + 0.10) / 0.32) + 0.04 * fbm
        r_new_2 = np.hypot((xr - 0.28) / 0.38, (yr - 0.16) / 0.30) + 0.04 * fbm
        pit_a = np.maximum(
            pit_b,
            np.maximum(_terraced_benches(r_new_1, d_a, benches, riser), _terraced_benches(r_new_2, d_a * 0.88, benches, riser)),
        )
        road = np.exp(-(((yr - 0.12 * xr) / 0.025) ** 2)) * (np.abs(xr) < 0.72)
        r_dump = np.hypot((xx + 0.48) / 0.30, (yy - 0.56) / 0.22) + 0.04 * fbm

    elif morph == "compact_bowl":
        r_old = np.hypot((xr - 0.05) / 0.24, (yr - 0.02) / 0.22) + 0.03 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(2, benches - 2), riser)
        r_new = np.hypot((xr - 0.04) / 0.42, (yr - 0.02) / 0.38) + 0.035 * fbm
        r_sump = np.hypot((xr - 0.06) / 0.19, (yr - 0.01) / 0.17) + 0.025 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a * 0.78, benches, riser) + _terraced_benches(r_sump, d_a * 0.22, 2, riser))
        road = np.exp(-(((yy + 0.40 * xx - 0.08) / 0.026) ** 2)) * (xx > -0.30) * (xx < 0.78)
        r_dump = np.hypot((xx - 0.58) / 0.25, (yy + 0.52) / 0.20) + 0.03 * fbm

    elif morph == "serpentine_bench":
        bend = 0.24 * np.sin(xr * 3.1)
        r_old = np.hypot(xr / 0.58, (yr - bend) / 0.16) + 0.035 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(2, benches - 2), riser)
        r_new = np.hypot(xr / 0.78, (yr - bend - 0.04) / 0.30) + 0.04 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a, benches, riser))
        road = np.exp(-(((yr - bend - 0.26) / 0.024) ** 2)) * (np.abs(xr) < 0.80)
        r_dump = np.hypot((xx - 0.05) / 0.36, (yy - 0.62) / 0.19) + 0.04 * fbm

    elif morph == "ridge_saddle":
        natural_hill = natural_hill + relief * 0.55 * np.exp(-((xr / 0.85) ** 2 + (yr / 0.55) ** 2))
        r_old = np.hypot((xr + 0.12) / 0.36, yr / 0.24) + 0.035 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(2, benches - 1), riser)
        r_new = np.hypot((xr - 0.05) / 0.60, (yr + 0.06) / 0.40) + 0.04 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a, benches, riser))
        road = np.exp(-(((yy - (0.42 * xx + 0.16)) / 0.028) ** 2)) * (xx > -0.45) * (xx < 0.85)
        r_dump = np.hypot((xx + 0.56) / 0.28, (yy + 0.54) / 0.22) + 0.04 * fbm

    elif morph == "escarpment_cut":
        natural_hill = natural_hill + relief * 0.45 * np.tanh(-xr * 1.8)
        r_old = np.hypot((xr + 0.25) / 0.36, (yr - 0.05) / 0.42) + 0.035 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(2, benches - 2), riser)
        r_new = np.hypot((xr + 0.12) / 0.56, yr / 0.64) + 0.04 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a, benches, riser))
        road = np.exp(-(((xx - (0.30 * yy - 0.22)) / 0.026) ** 2)) * (yy > -0.68) * (yy < 0.82)
        r_dump = np.hypot((xx - 0.58) / 0.28, (yy + 0.12) / 0.34) + 0.04 * fbm

    elif morph == "multi_pocket":
        p1 = np.hypot((xr + 0.42) / 0.26, (yr + 0.28) / 0.22) + 0.03 * fbm
        p2 = np.hypot((xr - 0.36) / 0.30, (yr + 0.05) / 0.25) + 0.03 * fbm
        p3 = np.hypot((xr + 0.06) / 0.24, (yr - 0.42) / 0.22) + 0.03 * fbm
        pit_b = np.maximum(_terraced_benches(p1 * 1.45, d_b, 3, riser), _terraced_benches(p2 * 1.55, d_b * 0.8, 3, riser))
        pit_a = np.maximum(
            pit_b,
            np.maximum.reduce([
                _terraced_benches(p1, d_a, benches, riser),
                _terraced_benches(p2, d_a * 0.85, benches, riser),
                _terraced_benches(p3, d_a * 0.72, benches, riser),
            ]),
        )
        road = np.exp(-(((yr - 0.18 * xr + 0.06) / 0.024) ** 2)) * (np.abs(xr) < 0.78)
        r_dump = np.hypot((xx + 0.54) / 0.24, (yy - 0.56) / 0.20) + 0.03 * fbm

    elif morph == "deep_trench":
        r_old = _box_metric(xr, yr, 0.54, 0.13, power=2.8) + 0.03 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(3, benches - 2), riser)
        r_new = _box_metric(xr - 0.04, yr + 0.02, 0.72, 0.26, power=2.8) + 0.035 * fbm
        r_core = _box_metric(xr - 0.02, yr + 0.02, 0.46, 0.14, power=2.8) + 0.02 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a * 0.72, benches, riser) + _terraced_benches(r_core, d_a * 0.28, 2, riser))
        road = np.exp(-(((yr - 0.30) / 0.024) ** 2)) * (np.abs(xr) < 0.76)
        r_dump = np.hypot((xx - 0.15) / 0.42, (yy + 0.58) / 0.18) + 0.035 * fbm

    elif morph in ("coal_boxcut", "wide_strip", "double_boxcut"):
        rx_a, ry_a = (0.76, 0.42) if morph == "wide_strip" else (0.68, 0.38)
        r_old = _box_metric(xr + 0.08, yr + 0.06, rx_a * 0.55, ry_a * 0.52, power=4.2) + 0.028 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(3, benches - 2), riser)
        r_new = _box_metric(xr - 0.04, yr - 0.02, rx_a, ry_a, power=4.2) + 0.032 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a, benches, riser))
        if morph == "double_boxcut":
            r_wing = _box_metric(xr + 0.30, yr - 0.40, 0.40, 0.24, power=4.0) + 0.03 * fbm
            pit_a = np.maximum(pit_a, _terraced_benches(r_wing, d_a * 0.85, benches, riser))
        road = np.exp(-(((yy - (-0.28 * xx + 0.36)) / 0.026) ** 2)) * (np.abs(xx) < 0.85)
        r_dump = _box_metric(xx - 0.42, yy + 0.58, 0.42, 0.22, power=3.2) + 0.035 * fbm

    elif morph == "plateau_strip":
        natural_hill = natural_hill + relief * 0.50 * np.exp(-((xr / 0.90) ** 4 + (yr / 0.60) ** 4))
        r_old = _box_metric(xr + 0.18, yr, 0.48, 0.22, power=3.0) + 0.03 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(2, benches - 1), riser)
        r_new = _box_metric(xr, yr - 0.04, 0.78, 0.36, power=3.0) + 0.035 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a, benches, riser))
        road = np.exp(-(((yr - 0.10 * xr + 0.22) / 0.025) ** 2)) * (np.abs(xr) < 0.84)
        r_dump = np.hypot((xx + 0.52) / 0.34, (yy - 0.56) / 0.18) + 0.04 * fbm

    elif morph == "quarry_steps":
        r_old = _box_metric(xr + 0.06, yr + 0.05, 0.34, 0.26, power=3.5) + 0.025 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(2, benches - 1), riser)
        r_new = _box_metric(xr - 0.04, yr - 0.03, 0.58, 0.44, power=3.5) + 0.03 * fbm
        pit_a = np.maximum(pit_b, _terraced_benches(r_new, d_a, benches, riser))
        road = np.exp(-(((yy - (0.34 * xx - 0.18)) / 0.024) ** 2)) * (xx > -0.62) * (xx < 0.78)
        r_dump = np.hypot((xx - 0.56) / 0.25, (yy - 0.52) / 0.20) + 0.03 * fbm

    else:  # "amphitheater" (default stepped horseshoe pit)
        r_old = np.hypot(xr / 0.33, yr / 0.23) + 0.04 * fbm
        pit_b = _terraced_benches(r_old, d_b, max(3, benches - 2), riser)
        r_new = np.hypot((xr + 0.08) / 0.62, (yr - 0.04) / 0.46) + 0.045 * fbm
        r_deep = np.hypot((xr - 0.06) / 0.28, (yr + 0.05) / 0.21) + 0.03 * fbm
        pit_a = np.maximum(
            pit_b,
            _terraced_benches(r_new, d_a * 0.74, benches, riser) + _terraced_benches(r_deep, d_a * 0.26, 3, riser),
        )
        road = np.exp(-(((yy - (0.35 * xx + 0.08)) / 0.028) ** 2)) * (xx > -0.22) * (xx < 0.88)
        r_dump = np.hypot((xx - 0.56) / 0.28, (yy + 0.42) / 0.22) + 0.04 * fbm

    overburden = _terraced_benches(r_dump, dump_h, 3, 0.40)
    return natural_hill, pit_b, pit_a, overburden, road


def load_demo_bundle_for_mine(mine: dict[str, Any]) -> dict[str, Any]:
    """Generate distinct high-res 240x240 terraced Odisha mine GeoTIFFs & DEMs calibrated per mine."""
    mine_id = str(mine.get("mine_id") or "OD-KNJ-01")
    lat = float(mine.get("latitude", 22.016))
    lon = float(mine.get("longitude", 85.432))
    mineral = str(mine.get("mineral", "iron ore")).lower()
    lease_ha = float(mine.get("lease_area_ha") or 650.0)
    density = MINERAL_DENSITIES.get(mineral, 3.0)
    prof = _get_mine_profile(mine)

    cache_dir = SAMPLE_DIR / CACHE_VERSION / mine_id
    cache_dir.mkdir(parents=True, exist_ok=True)
    paths = {
        "sat_before": cache_dir / f"{mine_id}_sat_before.tif",
        "sat_after": cache_dir / f"{mine_id}_sat_after.tif",
        "dem_before": cache_dir / f"{mine_id}_dem_before.tif",
        "dem_after": cache_dir / f"{mine_id}_dem_after.tif",
    }

    h, w = 240, 240
    # Ground scale calibrated to real Odisha lease_area_ha (+ surrounding forest buffer)
    scene_area_ha = max(320.0, lease_ha * 1.48)
    side_m = math.sqrt(scene_area_ha * 10_000.0)
    pixel_res_m = round(min(38.0, max(8.0, side_m / float(w))), 1)
    half_side_m = (pixel_res_m * float(w)) / 2.0

    dlat = half_side_m / 111_000.0
    cos_lat = max(0.75, math.cos(math.radians(lat)))
    dlon = half_side_m / (111_000.0 * cos_lat)
    bounds = (lon - dlon, lat - dlat, lon + dlon, lat + dlat)
    transform = from_bounds(*bounds, width=w, height=h)

    if not all(p.exists() for p in paths.values()):
        seed = int(hashlib.md5(mine_id.encode("utf-8")).hexdigest()[:8], 16)
        rng = np.random.default_rng(seed)
        xs = np.linspace(-1.0, 1.0, w)
        ys = np.linspace(-1.0, 1.0, h)
        xx, yy = np.meshgrid(xs, ys)

        fbm = _fractal_noise(h, w, rng)
        canopy_tex = _fractal_noise(h, w, rng)

        ox = float(rng.uniform(-0.14, 0.14))
        oy = float(rng.uniform(-0.14, 0.14))
        theta = float(rng.uniform(-1.15, 1.15))
        xr = (xx - ox) * math.cos(theta) + (yy - oy) * math.sin(theta)
        yr = -(xx - ox) * math.sin(theta) + (yy - oy) * math.cos(theta)

        base_elev, pit_depth_before, pit_depth_after, overburden, haul_road = _synthesize_pit_morphology(
            prof["morphology"], xr, yr, xx, yy, fbm, rng, prof
        )

        dem_before = (base_elev - pit_depth_before).astype(np.float32)
        dem_after = (base_elev - pit_depth_after + overburden - 1.6 * haul_road + 0.25 * fbm).astype(np.float32)

        palettes = {
            "coal": {
                "pit": (0.042, 0.044, 0.048, 0.068),
                "bench": (0.155, 0.142, 0.122, 0.185),
                "road": (0.22, 0.195, 0.165, 0.23),
            },
            "iron ore": {
                "pit": (0.175, 0.062, 0.040, 0.135),
                "bench": (0.235, 0.122, 0.070, 0.195),
                "road": (0.27, 0.155, 0.095, 0.22),
            },
            "manganese": {
                "pit": (0.088, 0.068, 0.062, 0.108),
                "bench": (0.198, 0.128, 0.088, 0.185),
                "road": (0.23, 0.16, 0.115, 0.21),
            },
            "chromite": {
                "pit": (0.128, 0.115, 0.082, 0.145),
                "bench": (0.205, 0.165, 0.110, 0.200),
                "road": (0.24, 0.20, 0.15, 0.22),
            },
            "bauxite": {
                "pit": (0.240, 0.152, 0.098, 0.215),
                "bench": (0.285, 0.210, 0.148, 0.258),
                "road": (0.29, 0.225, 0.165, 0.265),
            },
            "limestone": {
                "pit": (0.232, 0.226, 0.210, 0.250),
                "bench": (0.275, 0.266, 0.245, 0.295),
                "road": (0.27, 0.26, 0.24, 0.27),
            },
        }
        pal = palettes.get(mineral, palettes["iron ore"])

        # Vegetation baseline density varies authentically by forest belt
        veg_base_shift = 0.06 if "Dense" in prof["forest_preset"] else (-0.06 if "Open" in prof["forest_preset"] else 0.0)
        reclaimed_ob = float(prof.get("reclaimed_ob", 0.35))
        has_sump = bool(prof.get("has_sump", False))
        sump_level = float(prof.get("sump_level", 0.68))

        def make_realistic_sat(pit_depth: np.ndarray, road_mask: np.ndarray, dump_elev: np.ndarray, depth_max: float) -> np.ndarray:
            veg_var = np.clip(0.50 + veg_base_shift + 0.24 * canopy_tex + 0.08 * fbm, 0.08, 0.96)
            red = 0.030 + 0.022 * (1.0 - veg_var)
            green = 0.072 + 0.056 * veg_var
            blue = 0.026 + 0.014 * (1.0 - veg_var)
            nir = 0.31 + 0.16 * veg_var

            pit_frac = np.clip(pit_depth / 7.0, 0.0, 1.0)
            deep_frac = np.clip((pit_depth - depth_max * 0.35) / max(8.0, depth_max * 0.55), 0.0, 1.0)
            # Reclaimed overburden shows partial green scrub regrowth instead of bare spoil
            dump_bare = np.clip(dump_elev / 5.5, 0.0, 1.0) * (1.0 - 0.58 * reclaimed_ob)
            cleared = np.clip(pit_frac + 0.9 * dump_bare + 0.9 * road_mask, 0.0, 1.0)

            gy, gx = np.gradient(pit_depth - dump_elev)
            shade = np.clip(1.0 - 0.16 * (gx + gy), 0.64, 1.25)

            target_r = pal["bench"][0] * (1 - deep_frac) + pal["pit"][0] * deep_frac
            target_g = pal["bench"][1] * (1 - deep_frac) + pal["pit"][1] * deep_frac
            target_b = pal["bench"][2] * (1 - deep_frac) + pal["pit"][2] * deep_frac
            target_n = pal["bench"][3] * (1 - deep_frac) + pal["pit"][3] * deep_frac

            target_r = target_r * (1 - road_mask) + pal["road"][0] * road_mask
            target_g = target_g * (1 - road_mask) + pal["road"][1] * road_mask
            target_b = target_b * (1 - road_mask) + pal["road"][2] * road_mask
            target_n = target_n * (1 - road_mask) + pal["road"][3] * road_mask

            red = (red * (1 - cleared) + target_r * cleared) * shade + rng.normal(0, 0.0025, (h, w))
            green = (green * (1 - cleared) + target_g * cleared) * shade + rng.normal(0, 0.0025, (h, w))
            blue = (blue * (1 - cleared) + target_b * cleared) * shade + rng.normal(0, 0.0025, (h, w))
            nir = (nir * (1 - cleared) + target_n * cleared) * shade + rng.normal(0, 0.004, (h, w))

            # Deep flooded pit sump pond (groundwater lens in Sukinda/Talcher/Limestone pits)
            if has_sump and depth_max > 25.0:
                water_mask = np.clip((pit_depth - depth_max * sump_level) / max(3.5, depth_max * 0.12), 0.0, 1.0)
                red = red * (1 - water_mask) + 0.022 * water_mask
                green = green * (1 - water_mask) + 0.088 * water_mask
                blue = blue * (1 - water_mask) + 0.128 * water_mask
                nir = nir * (1 - water_mask) + 0.018 * water_mask

            return np.clip(np.stack([red, green, blue, nir], axis=0), 0.01, 0.95).astype(np.float32)

        sat_before = make_realistic_sat(pit_depth_before, haul_road * 0.45, np.zeros_like(overburden), float(prof["depth_before_m"]))
        sat_after = make_realistic_sat(pit_depth_after, haul_road, overburden, float(prof["depth_after_m"]))

        for key, arr in (("sat_before", sat_before), ("sat_after", sat_after)):
            with rasterio.open(
                paths[key], "w", driver="GTiff", height=h, width=w, count=4,
                dtype="float32", crs="EPSG:4326", transform=transform,
            ) as dst:
                dst.write(arr)

        for key, arr in (("dem_before", dem_before), ("dem_after", dem_after)):
            with rasterio.open(
                paths[key], "w", driver="GTiff", height=h, width=w, count=1,
                dtype="float32", crs="EPSG:4326", transform=transform,
            ) as dst:
                dst.write(arr, 1)

    species_path = ensure_species_csv()
    sat_before: LoadedRaster = load_satellite_bytes(paths["sat_before"].read_bytes(), paths["sat_before"].name)
    sat_after: LoadedRaster = load_satellite_bytes(paths["sat_after"].read_bytes(), paths["sat_after"].name)
    dem_before: LoadedDEM = load_dem_bytes(paths["dem_before"].read_bytes(), paths["dem_before"].name)
    dem_after: LoadedDEM = load_dem_bytes(paths["dem_after"].read_bytes(), paths["dem_after"].name)

    # Compute exact DEM-derived extraction, spatial pit concentration, and vegetation metrics
    drop_m = np.maximum(0.0, dem_before.elevation_m - dem_after.elevation_m)
    vol_m3 = float(np.sum(drop_m)) * (pixel_res_m ** 2)
    actual_ext_t = max(1_000_000.0, vol_m3 * density)

    gn = max(5, int(prof["grid_n"]))
    r_edges = np.linspace(0, h, gn + 1, dtype=int)
    c_edges = np.linspace(0, w, gn + 1, dtype=int)
    cell_sums = [
        float(np.sum(drop_m[r_edges[r] : r_edges[r + 1], c_edges[c] : c_edges[c + 1]]))
        for r in range(gn)
        for c in range(gn)
    ]
    mean_cell = max(1e-6, float(np.mean(cell_sums)))
    max_cell = float(np.max(cell_sums))
    conc_ratio = max(1.0, max_cell / mean_cell)

    # Limit utilization factor calibrated relative to busiest pit cell so compliant mines stay <= 1.0 everywhere
    target_peak_util = max(0.35, float(prof["limit_util"]))
    approved_limit = round((actual_ext_t * conc_ratio) / target_peak_util, -5)
    min_safe_reserve = actual_ext_t * conc_ratio * (1.65 if target_peak_util < 0.85 else 1.05)
    approved_reserve = round(max(min_safe_reserve, actual_ext_t * float(prof["reserve_mult"])), -5)

    # Approximate vegetation area cleared from NIR NDVI drop
    r_b, n_b = sat_before.data[0], sat_before.data[3]
    r_a, n_a = sat_after.data[0], sat_after.data[3]
    ndvi_b = (n_b - r_b) / (n_b + r_b + 1e-6)
    ndvi_a = (n_a - r_a) / (n_a + r_a + 1e-6)
    lost_ha = float(np.sum((ndvi_b > 0.35) & (ndvi_a < 0.25))) * ((pixel_res_m ** 2) / 10_000.0)
    trees_per_ha = 400 if "400" in prof["forest_preset"] else (280 if "280" in prof["forest_preset"] else 160)
    est_trees_lost = max(500, int(round(lost_ha * trees_per_ha)))
    trees_permitted = int(round(est_trees_lost * float(prof["tree_permit_ratio"]), -2))

    radius_m = math.sqrt((lease_ha * 10_000.0) / math.pi)
    b_dlat = min(dlat * 0.90, max(0.004, radius_m / 111_000.0))
    b_dlon = min(dlon * 0.90, max(0.004, radius_m / (111_000.0 * cos_lat)))
    boundary_fc = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {"mine_name": mine.get("mine_name"), "note": "Odisha Lease Boundary"},
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [[
                        [lon - b_dlon, lat - b_dlat],
                        [lon + b_dlon, lat - b_dlat],
                        [lon + b_dlon, lat + b_dlat],
                        [lon - b_dlon, lat + b_dlat],
                        [lon - b_dlon, lat - b_dlat],
                    ]],
                },
            }
        ],
    }

    return {
        "is_demo": False,
        "data_source_label": f"Odisha Belt Baseline ({prof['morphology'].replace('_', ' ').title()} · {pixel_res_m} m/px)",
        "sat_before": sat_before,
        "sat_after": sat_after,
        "dem_before": dem_before,
        "dem_after": dem_after,
        "year_before": int(prof["year_before"]),
        "year_after": int(prof["year_after"]),
        "pixel_size_m": pixel_res_m,
        "mine_area_ha_override": lease_ha,
        "approved_total_reserve_t": approved_reserve,
        "density_t_m3": density,
        "approved_extraction_limit_t": approved_limit,
        "min_worthwhile_reserve_pct": 25.0,
        "trees_permitted_cut": max(250, trees_permitted),
        "replanting_ratio": prof["replant_ratio"],
        "soil_rainfall_notes": prof["soil_notes"],
        "default_grid_n": int(prof["grid_n"]),
        "default_max_slope_deg": float(prof["max_slope_deg"]),
        "default_max_drop_m": float(prof["max_drop_m"]),
        "default_forest_preset": str(prof["forest_preset"]),
        "morphology": str(prof["morphology"]),
        "boundary_geojson": boundary_fc,
        "species_df": pd.read_csv(species_path),
    }


def load_demo_bundle() -> dict[str, Any]:
    mines_df = load_base_odisha_mines()
    first = mines_df.iloc[0].to_dict()
    bundle = load_demo_bundle_for_mine(first)
    bundle.update(
        {
            "mine_name": first["mine_name"],
            "state": "Odisha",
            "district": first["district"],
            "mineral_type": first["mineral"],
        }
    )
    return bundle
