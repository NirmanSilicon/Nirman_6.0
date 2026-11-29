"""Vegetation and tree loss analysis (true NDVI for NIR GeoTIFFs, Visible Greenness Index fallback for RGB)."""
from __future__ import annotations

from dataclasses import dataclass
import numpy as np

from .io_loader import LoadedRaster


FOREST_DENSITY_PRESETS = {
    "Dense Forest (400 trees/ha)": 400,
    "Moderately Dense Forest (280 trees/ha)": 280,
    "Open Forest (160 trees/ha)": 160,
    "Scrub / Degraded (75 trees/ha)": 75,
}


@dataclass
class VegetationResult:
    index_before: np.ndarray
    index_after: np.ndarray
    veg_mask_before: np.ndarray
    veg_mask_after: np.ndarray
    loss_mask: np.ndarray
    change_map_rgb: np.ndarray
    is_true_ndvi: bool
    index_label: str
    veg_area_before_ha: float
    veg_area_after_ha: float
    area_lost_ha: float
    pct_lost: float
    trees_lost_est: int
    replanting_required: int


def compute_ndvi(red: np.ndarray, nir: np.ndarray) -> np.ndarray:
    r = red.astype(np.float32)
    n = nir.astype(np.float32)
    return np.clip((n - r) / (n + r + 1e-6), -1.0, 1.0)


def compute_excess_green(red: np.ndarray, green: np.ndarray, blue: np.ndarray) -> np.ndarray:
    """Visible Greenness Index (normalized Excess Green) for ordinary RGB imagery."""
    r = red.astype(np.float32)
    g = green.astype(np.float32)
    b = blue.astype(np.float32)
    return np.clip((2.0 * g - r - b) / (r + g + b + 1e-6), -1.0, 1.0)


def parse_replanting_ratio(ratio_str: str) -> int:
    try:
        parts = ratio_str.strip().split(":")
        return max(1, int(parts[-1]))
    except Exception:
        return 2


def analyze_vegetation(
    sat_before: LoadedRaster,
    sat_after: LoadedRaster,
    pixel_res_m: float = 30.0,
    tree_density_per_ha: float = 400.0,
    replanting_ratio: str = "1:2",
) -> VegetationResult:
    """Compare before/after vegetation indices, quantify ha lost, and estimate trees lost & replanting need."""
    use_ndvi = bool(sat_before.has_nir and sat_after.has_nir)

    if use_ndvi:
        idx_before = compute_ndvi(sat_before.data[0], sat_before.data[3])
        idx_after = compute_ndvi(sat_after.data[0], sat_after.data[3])
        veg_before = idx_before >= 0.30
        veg_after = idx_after >= 0.30
        loss_mask = veg_before & ((idx_after - idx_before) <= -0.15) & (~veg_after | ((idx_after - idx_before) <= -0.22))
        index_label = "True NDVI (Red + NIR bands)"
    else:
        idx_before = compute_excess_green(sat_before.data[0], sat_before.data[1], sat_before.data[2])
        idx_after = compute_excess_green(sat_after.data[0], sat_after.data[1], sat_after.data[2])
        veg_before = idx_before >= 0.08
        veg_after = idx_after >= 0.08
        loss_mask = veg_before & ((idx_after - idx_before) <= -0.08) & (~veg_after)
        index_label = "Visible Greenness Index (ExG approximation — RGB only, not true NDVI)"

    pixel_area_ha = (pixel_res_m * pixel_res_m) / 10_000.0
    veg_area_before_ha = float(np.sum(veg_before)) * pixel_area_ha
    veg_area_after_ha = float(np.sum(veg_after)) * pixel_area_ha
    area_lost_ha = float(np.sum(loss_mask)) * pixel_area_ha
    pct_lost = (area_lost_ha / veg_area_before_ha * 100.0) if veg_area_before_ha > 0 else 0.0

    trees_lost_est = int(round(area_lost_ha * tree_density_per_ha))
    ratio_mult = parse_replanting_ratio(replanting_ratio)
    replanting_req = int(trees_lost_est * ratio_mult)

    # Severity-graded translucent change overlay preserving pit bench relief & cleared perimeter contour
    base = sat_after.rgb_preview.astype(np.float32)
    drop_idx = np.clip((idx_before - idx_after) / (0.45 if use_ndvi else 0.25), 0.25, 1.0)
    change_f = base.copy()
    if np.any(loss_mask):
        # Mild loss -> warm amber-orange; severe deforestation -> deep crimson while retaining 35% terrain texture
        sev = drop_idx[loss_mask][:, None]
        tint = (1.0 - sev) * np.array([249.0, 115.0, 22.0], dtype=np.float32) + sev * np.array([239.0, 44.0, 58.0], dtype=np.float32)
        alpha = 0.56 + 0.20 * sev
        change_f[loss_mask] = base[loss_mask] * (1.0 - alpha) + tint * alpha

        # Highlight cleared deforestation boundary perimeter cleanly
        m_u8 = loss_mask.astype(np.uint8)
        padded = np.pad(m_u8, 1, mode="edge")
        eroded = (
            padded[1:-1, 1:-1]
            & padded[:-2, 1:-1]
            & padded[2:, 1:-1]
            & padded[1:-1, :-2]
            & padded[1:-1, 2:]
        )
        edge = (m_u8 > 0) & (eroded == 0)
        change_f[edge] = np.array([255.0, 120.0, 120.0], dtype=np.float32)

    # Slightly enrich remaining healthy canopy contrast so preserved forest pops clearly vs cleared land
    if np.any(veg_after):
        change_f[veg_after] = change_f[veg_after] * 0.88 + np.array([16.0, 165.0, 95.0], dtype=np.float32) * 0.12

    change_rgb = np.clip(change_f, 0.0, 255.0).astype(np.uint8)

    return VegetationResult(
        index_before=idx_before,
        index_after=idx_after,
        veg_mask_before=veg_before,
        veg_mask_after=veg_after,
        loss_mask=loss_mask,
        change_map_rgb=change_rgb,
        is_true_ndvi=use_ndvi,
        index_label=index_label,
        veg_area_before_ha=round(veg_area_before_ha, 2),
        veg_area_after_ha=round(veg_area_after_ha, 2),
        area_lost_ha=round(area_lost_ha, 2),
        pct_lost=round(pct_lost, 2),
        trees_lost_est=trees_lost_est,
        replanting_required=replanting_req,
    )

