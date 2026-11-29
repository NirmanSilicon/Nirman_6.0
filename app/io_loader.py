"""File & URL input loader with validation, thumbnail generation, GeoTIFF/RGB/DEM parsing, and auto-alignment."""
from __future__ import annotations

import io
import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import cv2
import numpy as np
import pandas as pd
import rasterio
import requests
from PIL import Image
from rasterio.io import MemoryFile


ALLOWED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".tif", ".tiff"}
ALLOWED_CSV_EXTS = {".csv"}
ALLOWED_GEOJSON_EXTS = {".geojson", ".json"}


@dataclass
class LoadedRaster:
    data: np.ndarray              # shape (bands, H, W) float32
    rgb_preview: np.ndarray       # shape (H, W, 3) uint8
    has_nir: bool
    is_geotiff: bool
    bounds_wgs84: tuple[float, float, float, float] | None  # (minlon, minlat, maxlon, maxlat)
    source_name: str
    warnings: list[str] = field(default_factory=list)


@dataclass
class LoadedDEM:
    elevation_m: np.ndarray       # shape (H, W) float32 in metres
    preview_rgb: np.ndarray       # shape (H, W, 3) uint8 colorized terrain preview
    is_geotiff: bool
    bounds_wgs84: tuple[float, float, float, float] | None
    source_name: str
    warnings: list[str] = field(default_factory=list)


def download_from_url(url: str, timeout: int = 12, max_bytes: int = 30 * 1024 * 1024) -> tuple[bytes, str]:
    """Fetch remote file bytes via requests with friendly error messages and size/timeout guards."""
    clean = url.strip()
    if not clean.lower().startswith(("http://", "https://")):
        raise ValueError("URL must start with http:// or https://")
    try:
        resp = requests.get(clean, timeout=timeout, stream=True)
        resp.raise_for_status()
    except requests.Timeout as exc:
        raise ValueError(f"Download timed out after {timeout}s for URL: {clean}") from exc
    except requests.RequestException as exc:
        raise ValueError(f"Could not download URL ({exc})") from exc

    chunks = []
    total = 0
    for chunk in resp.iter_content(chunk_size=65536):
        if chunk:
            total += len(chunk)
            if total > max_bytes:
                raise ValueError("Remote file exceeds 30 MB safety limit.")
            chunks.append(chunk)
    filename = clean.split("?")[0].rstrip("/").split("/")[-1] or "downloaded_file"
    return b"".join(chunks), filename


def _normalize_to_uint8(arr: np.ndarray) -> np.ndarray:
    lo, hi = np.nanpercentile(arr, 2), np.nanpercentile(arr, 98)
    if hi <= lo:
        return np.zeros_like(arr, dtype=np.uint8)
    scaled = np.clip((arr - lo) / (hi - lo), 0.0, 1.0)
    return (scaled * 255.0).astype(np.uint8)


def _joint_rgb_preview(bands_rgb: np.ndarray) -> np.ndarray:
    """Jointly scale [3, H, W] reflectance bands to uint8 true-color RGB without distorting color balance."""
    rgb_hwc = np.transpose(bands_rgb[:3].astype(np.float32), (1, 2, 0))
    hi = float(np.nanpercentile(rgb_hwc, 99.2))
    scale = max(0.28, hi)
    norm = np.clip(rgb_hwc / scale, 0.0, 1.0)
    # Gentle gamma lift for crisp satellite canopy/bench contrast
    gamma = np.power(norm, 1.0 / 1.18)
    return (gamma * 255.0).astype(np.uint8)


def _try_extract_wgs84_bounds(src: rasterio.DatasetReader) -> tuple[float, float, float, float] | None:
    try:
        if src.crs is None:
            return None
        from rasterio.warp import transform_bounds
        b = transform_bounds(src.crs, "EPSG:4326", *src.bounds)
        if all(np.isfinite(b)) and -180 <= b[0] <= 180 and -90 <= b[1] <= 90:
            return (float(b[0]), float(b[1]), float(b[2]), float(b[3]))
    except Exception:
        return None
    return None


def load_satellite_bytes(raw_bytes: bytes, filename: str) -> LoadedRaster:
    """Load RGB or multi-band (RGB+NIR) satellite imagery from GeoTIFF, TIFF, PNG, or JPG."""
    ext = Path(filename).suffix.lower()
    if ext and ext not in ALLOWED_IMAGE_EXTS:
        raise ValueError(f"Unsupported image file type '{ext}'. Upload PNG, JPG, TIF, or GeoTIFF.")

    warnings: list[str] = []
    # Try rasterio first for GeoTIFF/TIFF
    if ext in (".tif", ".tiff", ""):
        try:
            with MemoryFile(raw_bytes) as mem:
                with mem.open() as src:
                    arr = src.read().astype(np.float32)
                    bounds = _try_extract_wgs84_bounds(src)
                    is_geo = bounds is not None
                    if not is_geo:
                        warnings.append(f"'{filename}' lacks CRS georeferencing; using pixel resolution grid.")
                    # Scale reflectance if 16-bit Sentinel-2 integers (0-10000) or 8-bit (0-255)
                    if np.nanmax(arr) > 255.0:
                        arr = arr / 10000.0
                    elif np.nanmax(arr) > 1.5:
                        arr = arr / 255.0

                    if arr.shape[0] == 1:
                        arr = np.repeat(arr, 3, axis=0)
                        warnings.append(f"'{filename}' is single-band; duplicated for RGB preview.")

                    has_nir = arr.shape[0] >= 4
                    rgb = _joint_rgb_preview(arr[:3])
                    return LoadedRaster(
                        data=arr,
                        rgb_preview=rgb,
                        has_nir=has_nir,
                        is_geotiff=is_geo,
                        bounds_wgs84=bounds,
                        source_name=filename,
                        warnings=warnings,
                    )
        except Exception:
            if ext in (".tif", ".tiff"):
                pass  # fallback to PIL below

    try:
        img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    except Exception as exc:
        raise ValueError(f"Could not decode image '{filename}': {exc}") from exc

    rgb = np.array(img, dtype=np.uint8)
    data = np.transpose(rgb.astype(np.float32) / 255.0, (2, 0, 1))
    warnings.append(f"'{filename}' is an RGB image (no NIR band / georeference); Visible Greenness Index will be used.")
    return LoadedRaster(
        data=data,
        rgb_preview=rgb,
        has_nir=False,
        is_geotiff=False,
        bounds_wgs84=None,
        source_name=filename,
        warnings=warnings,
    )


def load_dem_bytes(
    raw_bytes: bytes,
    filename: str,
    min_elev_m: float = 100.0,
    max_elev_m: float = 500.0,
) -> LoadedDEM:
    """Load elevation DEM from GeoTIFF or map plain grayscale image pixels to [min_elev_m, max_elev_m]."""
    ext = Path(filename).suffix.lower()
    if ext and ext not in ALLOWED_IMAGE_EXTS:
        raise ValueError(f"Unsupported DEM file type '{ext}'. Upload GeoTIFF, TIF, PNG, or JPG.")

    warnings: list[str] = []
    if ext in (".tif", ".tiff", ""):
        try:
            with MemoryFile(raw_bytes) as mem:
                with mem.open() as src:
                    elev = src.read(1).astype(np.float32)
                    nodata = src.nodata
                    if nodata is not None:
                        elev = np.where(elev == nodata, np.nan, elev)
                    if np.isnan(elev).any():
                        med = float(np.nanmedian(elev)) if np.isfinite(elev).any() else min_elev_m
                        elev = np.nan_to_num(elev, nan=med)
                    bounds = _try_extract_wgs84_bounds(src)
                    is_geo = bounds is not None
                    if not is_geo:
                        warnings.append(f"DEM '{filename}' has no CRS; using user pixel resolution.")
                    preview = _colorize_dem(elev)
                    return LoadedDEM(
                        elevation_m=elev,
                        preview_rgb=preview,
                        is_geotiff=is_geo,
                        bounds_wgs84=bounds,
                        source_name=filename,
                        warnings=warnings,
                    )
        except Exception:
            if ext in (".tif", ".tiff"):
                pass

    try:
        img = Image.open(io.BytesIO(raw_bytes)).convert("L")
    except Exception as exc:
        raise ValueError(f"Could not decode DEM image '{filename}': {exc}") from exc

    gray = np.array(img, dtype=np.float32) / 255.0
    elev = min_elev_m + gray * max(1.0, (max_elev_m - min_elev_m))
    warnings.append(
        f"DEM '{filename}' loaded as grayscale image and mapped to {min_elev_m:.1f}m – {max_elev_m:.1f}m."
    )
    return LoadedDEM(
        elevation_m=elev.astype(np.float32),
        preview_rgb=_colorize_dem(elev),
        is_geotiff=False,
        bounds_wgs84=None,
        source_name=filename,
        warnings=warnings,
    )


def _colorize_dem(elev: np.ndarray) -> np.ndarray:
    import matplotlib.pyplot as plt
    norm = _normalize_to_uint8(elev).astype(np.float32) / 255.0
    rgba = plt.get_cmap("terrain")(norm)
    return (rgba[:, :, :3] * 255.0).astype(np.uint8)


def align_inputs(
    sat_before: LoadedRaster,
    sat_after: LoadedRaster,
    dem_before: LoadedDEM,
    dem_after: LoadedDEM,
) -> tuple[LoadedRaster, LoadedRaster, LoadedDEM, LoadedDEM, list[str]]:
    """Auto-resize mismatched imagery/DEM arrays to a common (H, W) with clear warnings."""
    notes: list[str] = []
    target_h, target_w = dem_before.elevation_m.shape

    def resize_raster(r: LoadedRaster, label: str) -> LoadedRaster:
        _, h, w = r.data.shape
        if (h, w) == (target_h, target_w):
            return r
        notes.append(f"Resized {label} ({w}x{h}) to match DEM grid ({target_w}x{target_h}).")
        bands = [
            cv2.resize(r.data[b], (target_w, target_h), interpolation=cv2.INTER_LINEAR)
            for b in range(r.data.shape[0])
        ]
        new_data = np.stack(bands, axis=0).astype(np.float32)
        new_rgb = cv2.resize(r.rgb_preview, (target_w, target_h), interpolation=cv2.INTER_LINEAR)
        return LoadedRaster(
            data=new_data,
            rgb_preview=new_rgb,
            has_nir=r.has_nir,
            is_geotiff=r.is_geotiff,
            bounds_wgs84=r.bounds_wgs84,
            source_name=r.source_name,
            warnings=r.warnings,
        )

    def resize_dem(d: LoadedDEM, label: str) -> LoadedDEM:
        h, w = d.elevation_m.shape
        if (h, w) == (target_h, target_w):
            return d
        notes.append(f"Resized {label} ({w}x{h}) to match DEM Before ({target_w}x{target_h}).")
        new_elev = cv2.resize(d.elevation_m, (target_w, target_h), interpolation=cv2.INTER_LINEAR)
        return LoadedDEM(
            elevation_m=new_elev.astype(np.float32),
            preview_rgb=_colorize_dem(new_elev),
            is_geotiff=d.is_geotiff,
            bounds_wgs84=d.bounds_wgs84,
            source_name=d.source_name,
            warnings=d.warnings,
        )

    return (
        resize_raster(sat_before, "Satellite Before"),
        resize_raster(sat_after, "Satellite After"),
        dem_before,
        resize_dem(dem_after, "DEM After"),
        notes,
    )


def load_geojson_bytes(raw_bytes: bytes, filename: str) -> dict[str, Any]:
    ext = Path(filename).suffix.lower()
    if ext and ext not in ALLOWED_GEOJSON_EXTS:
        raise ValueError(f"Unsupported boundary type '{ext}'. Expected .geojson or .json.")
    try:
        obj = json.loads(raw_bytes.decode("utf-8"))
    except Exception as exc:
        raise ValueError(f"Invalid GeoJSON in '{filename}': {exc}") from exc
    if "type" not in obj:
        raise ValueError("GeoJSON object missing required 'type' field.")
    return obj


def load_species_csv_bytes(raw_bytes: bytes, filename: str) -> pd.DataFrame:
    ext = Path(filename).suffix.lower()
    if ext and ext not in ALLOWED_CSV_EXTS:
        raise ValueError(f"Unsupported species file '{ext}'. Expected .csv.")
    try:
        df = pd.read_csv(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError(f"Could not parse CSV '{filename}': {exc}") from exc
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    if "name" not in df.columns:
        raise ValueError("Species CSV must contain at least a 'name' column.")
    return df


def _extract_pdf_float(text: str, labels: list[str]) -> float | None:
    import re
    for lbl in labels:
        pat = rf"(?im)^\s*{re.escape(lbl)}\s*[:\-|]\s*([0-9][0-9,\.\-]*)"
        m = re.search(pat, text)
        if not m:
            pat2 = rf"(?im){re.escape(lbl)}\s*[:\-]\s*([0-9][0-9,\.\-]*)"
            m = re.search(pat2, text)
        if m:
            try:
                return float(m.group(1).replace(",", ""))
            except ValueError:
                continue
    return None


def _extract_pdf_text_field(text: str, labels: list[str]) -> str | None:
    import re
    for lbl in labels:
        pat = rf"(?im)^\s*{re.escape(lbl)}\s*[:\-|]\s*([^\r\n]+)"
        m = re.search(pat, text)
        if m:
            val = m.group(1).strip()
            if val:
                return val
    return None


def load_mine_pdf_package(
    raw_bytes: bytes,
    filename: str,
    fallback_state: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Parse an All-in-One MineAudit PDF containing metadata, boundary, species, and Sat/DEM images."""
    import re
    from pypdf import PdfReader

    ext = Path(filename).suffix.lower()
    if ext and ext != ".pdf":
        raise ValueError(f"Unsupported file type '{ext}'. Upload a single .pdf file containing the mine data.")

    try:
        reader = PdfReader(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError(f"Could not read PDF '{filename}': {exc}") from exc

    if not reader.pages:
        raise ValueError(f"PDF '{filename}' contains no pages.")

    page_texts: list[str] = []
    tagged_images: dict[str, bytes] = {}
    ordered_images: list[tuple[str, bytes]] = []

    for p_idx, page in enumerate(reader.pages):
        txt = page.extract_text() or ""
        page_texts.append(txt)
        low_txt = txt.lower()
        for im in page.images:
            img_bytes = im.data
            try:
                pil_im = Image.open(io.BytesIO(img_bytes))
                mode = pil_im.mode
            except Exception:
                mode = "RGB"
            ordered_images.append((mode, img_bytes))

            if "satellite before" in low_txt or "plate 1" in low_txt:
                tagged_images.setdefault("sat_before", img_bytes)
            elif "satellite after" in low_txt or "plate 2" in low_txt:
                tagged_images.setdefault("sat_after", img_bytes)
            elif "dem before" in low_txt or "plate 3" in low_txt:
                tagged_images.setdefault("dem_before", img_bytes)
            elif "dem after" in low_txt or "plate 4" in low_txt:
                tagged_images.setdefault("dem_after", img_bytes)

    full_text = "\n".join(page_texts)
    fb = fallback_state or {}

    # Read embedded attachments if present inside the PDF (manifest JSON, boundary GeoJSON, species CSV)
    attachments = getattr(reader, "attachments", {}) or {}
    manifest: dict[str, Any] = {}
    if "mineaudit_manifest.json" in attachments:
        try:
            manifest = json.loads(attachments["mineaudit_manifest.json"][0].decode("utf-8"))
        except Exception:
            manifest = {}
    if not manifest:
        json_match = re.search(r"MINEAUDIT_PACKAGE_JSON\s*(\{.*?\})\s*END_MINEAUDIT_JSON", full_text, flags=re.S)
        if json_match:
            try:
                manifest = json.loads(json_match.group(1))
            except Exception:
                manifest = {}

    updates: dict[str, Any] = {}
    parsed_fields: list[str] = []

    if "lease_boundary.geojson" in attachments:
        try:
            updates["boundary_geojson"] = json.loads(attachments["lease_boundary.geojson"][0].decode("utf-8"))
            parsed_fields.append("Boundary GeoJSON")
        except Exception:
            pass

    if "native_species.csv" in attachments:
        try:
            sp_df = load_species_csv_bytes(attachments["native_species.csv"][0], "native_species.csv")
            updates["species_df"] = sp_df
            parsed_fields.append(f"{len(sp_df)} Native Species")
        except Exception:
            pass

    mine_name = manifest.get("mine_name") or _extract_pdf_text_field(full_text, ["Mine Name"])
    if mine_name:
        updates["mine_name"] = mine_name
        parsed_fields.append(f"Mine: {mine_name}")

    district = manifest.get("district") or _extract_pdf_text_field(full_text, ["District"])
    if district:
        updates["district"] = district.replace(", Odisha", "").strip()
        parsed_fields.append(f"District: {updates['district']}")

    mineral = manifest.get("mineral_type") or _extract_pdf_text_field(full_text, ["Mineral Type", "Mineral"])
    if mineral:
        updates["mineral_type"] = mineral.strip().lower()
        parsed_fields.append(f"Mineral: {updates['mineral_type']}")

    yb = manifest.get("year_before") or _extract_pdf_float(full_text, ["Year Before"])
    ya = manifest.get("year_after") or _extract_pdf_float(full_text, ["Year After"])
    if yb is not None:
        updates["year_before"] = int(yb)
    if ya is not None:
        updates["year_after"] = int(ya)

    px = manifest.get("pixel_size_m") or _extract_pdf_float(full_text, ["Pixel Size (m)", "Pixel Resolution (m)"])
    if px is not None and px > 0:
        updates["pixel_size_m"] = float(px)
        parsed_fields.append(f"Pixel Size: {px} m")

    ha = manifest.get("mine_area_ha_override") or _extract_pdf_float(full_text, ["Lease Area (ha)", "Mine Area (ha)"])
    if ha is not None and ha > 0:
        updates["mine_area_ha_override"] = float(ha)
        parsed_fields.append(f"Lease: {ha:,.1f} ha")

    den = manifest.get("density_t_m3") or _extract_pdf_float(full_text, ["Ore Density (t/m3)", "Density (t/m3)"])
    if den is not None and den > 0:
        updates["density_t_m3"] = float(den)

    res_t = manifest.get("approved_total_reserve_t") or _extract_pdf_float(full_text, ["Approved Total Reserve (tonnes)", "Approved Total Reserve"])
    if res_t is not None and res_t > 0:
        updates["approved_total_reserve_t"] = float(res_t)
        parsed_fields.append(f"Reserve: {res_t / 1e6:.1f}M t")

    lim_t = manifest.get("approved_extraction_limit_t") or _extract_pdf_float(full_text, ["Approved Extraction Limit (tonnes)", "Approved Extraction Limit"])
    if lim_t is not None and lim_t > 0:
        updates["approved_extraction_limit_t"] = float(lim_t)

    mw_pct = manifest.get("min_worthwhile_reserve_pct") or _extract_pdf_float(full_text, ["Min Worthwhile Reserve (%)"])
    if mw_pct is not None:
        updates["min_worthwhile_reserve_pct"] = float(mw_pct)

    trees_perm = manifest.get("trees_permitted_cut") or _extract_pdf_float(full_text, ["Trees Permitted Cut", "Trees Permitted"])
    if trees_perm is not None:
        updates["trees_permitted_cut"] = int(trees_perm)

    ratio = manifest.get("replanting_ratio") or _extract_pdf_text_field(full_text, ["Replanting Ratio"])
    if ratio and ratio.strip() in ("1:1", "1:2", "1:3"):
        updates["replanting_ratio"] = ratio.strip()

    soil = manifest.get("soil_rainfall_notes") or _extract_pdf_text_field(full_text, ["Soil & Rainfall Notes", "Soil / Rainfall Notes"])
    if soil:
        updates["soil_rainfall_notes"] = soil

    dem_min_m = manifest.get("dem_min_m") or _extract_pdf_float(full_text, ["DEM Min Elevation (m)", "Min Elevation (m)"])
    dem_max_m = manifest.get("dem_max_m") or _extract_pdf_float(full_text, ["DEM Max Elevation (m)", "Max Elevation (m)"])
    if dem_min_m is None and hasattr(fb.get("dem_after"), "elevation_m"):
        dem_min_m = float(fb["dem_after"].elevation_m.min())
    if dem_max_m is None and hasattr(fb.get("dem_before"), "elevation_m"):
        dem_max_m = float(fb["dem_before"].elevation_m.max())
    dem_min_m = float(dem_min_m if dem_min_m is not None else 100.0)
    dem_max_m = float(dem_max_m if dem_max_m is not None and dem_max_m > dem_min_m else dem_min_m + 100.0)

    # Extract Boundary GeoJSON if embedded in text
    geo_match = re.search(r"BOUNDARY_GEOJSON_START\s*(\{.*?\})\s*BOUNDARY_GEOJSON_END", full_text, flags=re.S)
    if geo_match:
        try:
            updates["boundary_geojson"] = json.loads(geo_match.group(1))
            parsed_fields.append("Boundary GeoJSON")
        except Exception:
            pass

    # Extract Species CSV rows if embedded
    sp_match = re.search(r"SPECIES_JSON_START\s*(\[.*?\])\s*SPECIES_JSON_END", full_text, flags=re.S)
    if sp_match:
        try:
            sp_rows = json.loads(sp_match.group(1))
            if sp_rows:
                updates["species_df"] = pd.DataFrame(sp_rows)
                parsed_fields.append(f"{len(sp_rows)} Native Species")
        except Exception:
            pass

    # Unlabeled fallback mapping for general external PDFs
    if len(tagged_images) < 4 and ordered_images:
        rgb_imgs = [b for mode, b in ordered_images if mode != "L"]
        gray_imgs = [b for mode, b in ordered_images if mode == "L"]
        if len(rgb_imgs) >= 2 and len(gray_imgs) >= 2:
            tagged_images.setdefault("sat_before", rgb_imgs[0])
            tagged_images.setdefault("sat_after", rgb_imgs[1])
            tagged_images.setdefault("dem_before", gray_imgs[0])
            tagged_images.setdefault("dem_after", gray_imgs[1])
        elif len(ordered_images) >= 4:
            tagged_images.setdefault("sat_before", ordered_images[0][1])
            tagged_images.setdefault("sat_after", ordered_images[1][1])
            tagged_images.setdefault("dem_before", ordered_images[2][1])
            tagged_images.setdefault("dem_after", ordered_images[3][1])
        elif len(ordered_images) >= 2:
            tagged_images.setdefault("sat_before", ordered_images[0][1])
            tagged_images.setdefault("sat_after", ordered_images[1][1])
        elif len(ordered_images) == 1:
            tagged_images.setdefault("sat_after", ordered_images[0][1])

    warnings: list[str] = []
    # Preserve geographic envelope from fallback baseline so map alignment stays anchored to Odisha site
    ref_bounds = None
    if hasattr(fb.get("dem_before"), "bounds_wgs84") and fb["dem_before"].bounds_wgs84 is not None:
        ref_bounds = fb["dem_before"].bounds_wgs84

    for sat_key, lbl in (("sat_before", "pdf_sat_before.png"), ("sat_after", "pdf_sat_after.png")):
        if sat_key in tagged_images:
            loaded = load_satellite_bytes(tagged_images[sat_key], lbl)
            if loaded.bounds_wgs84 is None and ref_bounds is not None:
                loaded.bounds_wgs84 = ref_bounds
            updates[sat_key] = loaded
            parsed_fields.append(sat_key.replace("_", " ").title())
        elif fb.get(sat_key) is not None:
            warnings.append(f"PDF did not contain {sat_key}; kept baseline imagery.")

    for dem_key, lbl in (("dem_before", "pdf_dem_before.png"), ("dem_after", "pdf_dem_after.png")):
        if dem_key in tagged_images:
            loaded_d = load_dem_bytes(tagged_images[dem_key], lbl, min_elev_m=dem_min_m, max_elev_m=dem_max_m)
            if loaded_d.bounds_wgs84 is None and ref_bounds is not None:
                loaded_d.bounds_wgs84 = ref_bounds
            updates[dem_key] = loaded_d
            parsed_fields.append(dem_key.replace("_", " ").upper())
        elif fb.get(dem_key) is not None:
            warnings.append(f"PDF did not contain {dem_key}; kept baseline DEM.")

    if not parsed_fields and not ordered_images:
        raise ValueError(f"Could not find mine metadata or imagery inside '{filename}'.")

    updates["data_source_label"] = f"Uploaded All-in-One PDF ({filename})"
    return {
        "updates": updates,
        "summary": {
            "filename": filename,
            "pages": len(reader.pages),
            "images_extracted": len(tagged_images),
            "parsed_fields": parsed_fields,
            "dem_range_m": (dem_min_m, dem_max_m),
            "warnings": warnings,
        },
    }
