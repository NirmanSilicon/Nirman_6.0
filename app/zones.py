"""NxN zone grid builder calculating per-zone extraction, proportional reserve, veg loss, and terrain slope."""
from __future__ import annotations

import numpy as np
import pandas as pd

from .extraction import ExtractionResult
from .vegetation import VegetationResult


def compute_slope_degrees(dem_m: np.ndarray, pixel_res_m: float = 30.0) -> np.ndarray:
    if dem_m.shape[0] < 2 or dem_m.shape[1] < 2:
        return np.zeros_like(dem_m, dtype=np.float32)
    gy, gx = np.gradient(dem_m.astype(np.float32), float(pixel_res_m))
    return np.degrees(np.arctan(np.hypot(gx, gy))).astype(np.float32)


def _row_label(idx: int) -> str:
    # A..T for 0..19
    return chr(ord("A") + idx)


def build_zone_grid(
    grid_n: int,
    dem_before_m: np.ndarray,
    dem_after_m: np.ndarray,
    extraction: ExtractionResult,
    vegetation: VegetationResult,
    pixel_res_m: float,
    density_t_m3: float,
    approved_total_reserve_t: float,
    approved_extraction_limit_t: float,
    bounds_wgs84: tuple[float, float, float, float] | None = None,
    proportional_to_height: bool = True,
    default_center: tuple[float, float] = (22.016, 85.432),
) -> pd.DataFrame:
    """Divide the mine raster into a grid_n x grid_n matrix and compute per-zone audit metrics."""
    h, w = dem_before_m.shape
    slope_map = compute_slope_degrees(dem_after_m, pixel_res_m=pixel_res_m)

    # Fallback WGS84 envelope centered at the selected mine's coordinates if non-georeferenced image uploaded
    if bounds_wgs84 is None:
        span_lon = max(0.01, (w * pixel_res_m) / 111_000.0)
        span_lat = max(0.01, (h * pixel_res_m) / 111_000.0)
        c_lat, c_lon = default_center
        minlon, minlat = c_lon - span_lon / 2.0, c_lat - span_lat / 2.0
        maxlon, maxlat = c_lon + span_lon / 2.0, c_lat + span_lat / 2.0
    else:
        minlon, minlat, maxlon, maxlat = bounds_wgs84

    row_edges = np.linspace(0, h, grid_n + 1, dtype=int)
    col_edges = np.linspace(0, w, grid_n + 1, dtype=int)

    # Shift terrain above min elevation for positive proportional reserve weights
    elev_shifted = np.maximum(1.0, dem_before_m - float(np.min(dem_before_m)) + 10.0)
    total_elev_weight = float(np.sum(elev_shifted))
    total_zones = grid_n * grid_n
    pixel_area_m2 = float(pixel_res_m * pixel_res_m)
    pixel_area_ha = pixel_area_m2 / 10_000.0

    rows_data: list[dict] = []
    for r in range(grid_n):
        y0, y1 = int(row_edges[r]), int(row_edges[r + 1])
        lat_top = maxlat - (r / grid_n) * (maxlat - minlat)
        lat_bot = maxlat - ((r + 1) / grid_n) * (maxlat - minlat)
        for c in range(grid_n):
            x0, x1 = int(col_edges[c]), int(col_edges[c + 1])
            lon_left = minlon + (c / grid_n) * (maxlon - minlon)
            lon_right = minlon + ((c + 1) / grid_n) * (maxlon - minlon)

            drop_slice = extraction.drop_map_m[y0:y1, x0:x1]
            slope_slice = slope_map[y0:y1, x0:x1]
            loss_slice = vegetation.loss_mask[y0:y1, x0:x1]
            veg_before_slice = vegetation.veg_mask_before[y0:y1, x0:x1]
            veg_after_slice = vegetation.veg_mask_after[y0:y1, x0:x1]
            elev_slice = elev_shifted[y0:y1, x0:x1]

            vol_m3 = float(np.sum(drop_slice)) * pixel_area_m2
            ext_t = vol_m3 * float(density_t_m3)
            max_drop = float(np.max(drop_slice)) if drop_slice.size else 0.0
            mean_drop = float(np.mean(drop_slice)) if drop_slice.size else 0.0

            if proportional_to_height and total_elev_weight > 0:
                share = float(np.sum(elev_slice)) / total_elev_weight
            else:
                share = 1.0 / total_zones

            zone_reserve_t = float(approved_total_reserve_t) * share
            zone_limit_t = float(approved_extraction_limit_t) * share
            zone_rem_t = max(0.0, zone_reserve_t - ext_t)
            pct_used = (ext_t / zone_reserve_t * 100.0) if zone_reserve_t > 0 else 0.0
            pct_rem = (zone_rem_t / zone_reserve_t * 100.0) if zone_reserve_t > 0 else 0.0

            veg_loss_ha = float(np.sum(loss_slice)) * pixel_area_ha
            veg_before_ha = float(np.sum(veg_before_slice)) * pixel_area_ha
            veg_loss_pct = (veg_loss_ha / veg_before_ha * 100.0) if veg_before_ha > 0 else 0.0
            veg_after_frac = float(np.mean(veg_after_slice)) if veg_after_slice.size else 0.0

            mean_slope = float(np.mean(slope_slice)) if slope_slice.size else 0.0
            p90_slope = float(np.percentile(slope_slice, 90)) if slope_slice.size else 0.0

            zone_id = f"{_row_label(r)}{c + 1}"
            rows_data.append(
                {
                    "zone_id": zone_id,
                    "row": r,
                    "col": c,
                    "y0": y0,
                    "y1": y1,
                    "x0": x0,
                    "x1": x1,
                    "minlon": lon_left,
                    "minlat": lat_bot,
                    "maxlon": lon_right,
                    "maxlat": lat_top,
                    "center_lon": (lon_left + lon_right) / 2.0,
                    "center_lat": (lat_bot + lat_top) / 2.0,
                    "extraction_m3": round(vol_m3, 1),
                    "extracted_tonnes": round(ext_t, 1),
                    "zone_reserve_t": round(zone_reserve_t, 1),
                    "zone_limit_t": round(zone_limit_t, 1),
                    "remaining_tonnes": round(zone_rem_t, 1),
                    "pct_reserve_used": round(min(100.0, pct_used), 1),
                    "pct_reserve_remaining": round(pct_rem, 1),
                    "max_drop_m": round(max_drop, 2),
                    "mean_drop_m": round(mean_drop, 2),
                    "veg_loss_ha": round(veg_loss_ha, 2),
                    "veg_loss_pct": round(veg_loss_pct, 1),
                    "veg_after_frac": round(veg_after_frac, 3),
                    "mean_slope_deg": round(mean_slope, 1),
                    "p90_slope_deg": round(p90_slope, 1),
                }
            )

    return pd.DataFrame(rows_data)

