"""DEM terrain differencing and mineral extraction volume/tonnage ledger."""
from __future__ import annotations

from dataclasses import dataclass
import numpy as np


@dataclass
class ExtractionResult:
    drop_map_m: np.ndarray
    volume_extracted_m3: float
    extracted_tonnes: float
    reserve_start_tonnes: float
    remaining_tonnes: float
    pct_remaining: float
    limit_utilization_pct: float
    max_drop_m: float
    mean_drop_m: float


def compute_extraction_audit(
    dem_before_m: np.ndarray,
    dem_after_m: np.ndarray,
    pixel_res_m: float,
    density_t_m3: float,
    approved_total_reserve_t: float,
    approved_extraction_limit_t: float,
) -> ExtractionResult:
    """Subtract DEM_after from DEM_before; positive elevation drops represent material excavated."""
    drop_m = np.maximum(0.0, dem_before_m.astype(np.float32) - dem_after_m.astype(np.float32))
    pixel_area_m2 = float(pixel_res_m * pixel_res_m)

    volume_m3 = float(np.sum(drop_m)) * pixel_area_m2
    extracted_t = volume_m3 * float(density_t_m3)
    remaining_t = max(0.0, float(approved_total_reserve_t) - extracted_t)
    pct_remaining = (
        (remaining_t / float(approved_total_reserve_t) * 100.0)
        if approved_total_reserve_t > 0
        else 0.0
    )
    limit_util = (
        (extracted_t / float(approved_extraction_limit_t) * 100.0)
        if approved_extraction_limit_t > 0
        else 0.0
    )

    return ExtractionResult(
        drop_map_m=drop_m,
        volume_extracted_m3=round(volume_m3, 1),
        extracted_tonnes=round(extracted_t, 1),
        reserve_start_tonnes=round(float(approved_total_reserve_t), 1),
        remaining_tonnes=round(remaining_t, 1),
        pct_remaining=round(pct_remaining, 2),
        limit_utilization_pct=round(limit_util, 2),
        max_drop_m=round(float(np.max(drop_m)) if drop_m.size else 0.0, 2),
        mean_drop_m=round(float(np.mean(drop_m)) if drop_m.size else 0.0, 2),
    )

