"""Odisha-only state/district boundary GeoJSON, real Odisha mine directory, validation, and filtering."""
from __future__ import annotations

import io
import json
import uuid
from functools import lru_cache
from pathlib import Path
from typing import Any

import pandas as pd
from shapely.geometry import Point, Polygon, shape, mapping


SAMPLE_DIR = Path(__file__).resolve().parents[1] / "sample_data"

MINERAL_TYPES = [
    "iron ore",
    "manganese",
    "chromite",
    "bauxite",
    "coal",
    "limestone",
    "other",
]

MINERAL_DENSITIES = {
    "iron ore": 3.5,
    "manganese": 3.8,
    "chromite": 4.5,
    "bauxite": 2.5,
    "coal": 1.4,
    "limestone": 2.6,
    "other": 2.7,
}

MINERAL_COLORS = {
    "iron ore": "#dc2626",
    "manganese": "#9333ea",
    "chromite": "#0891b2",
    "bauxite": "#d97706",
    "coal": "#334155",
    "limestone": "#65a30d",
    "other": "#64748b",
}

# Simplified Odisha state boundary polygon (WGS84 lon, lat)
ODISHA_STATE_COORDS = [
    [83.62, 22.05], [84.15, 22.48], [84.88, 22.45], [85.45, 22.28],
    [86.18, 22.48], [86.78, 22.36], [87.48, 21.78], [87.12, 21.38],
    [86.98, 20.78], [86.75, 20.28], [86.35, 19.95], [85.82, 19.72],
    [85.22, 19.38], [84.86, 19.02], [84.38, 18.88], [83.92, 18.78],
    [83.42, 18.55], [82.88, 18.22], [82.22, 17.85], [81.62, 17.82],
    [81.39, 18.18], [81.75, 18.68], [82.05, 19.22], [82.25, 19.85],
    [82.48, 20.38], [82.42, 20.92], [82.78, 21.35], [83.22, 21.62],
    [83.62, 22.05],
]

ODISHA_DISTRICTS_POLYGONS = [
    {"district": "Keonjhar", "coords": [[85.15, 21.20], [85.95, 21.22], [86.18, 21.65], [85.95, 22.15], [85.30, 22.18], [85.08, 21.75], [85.15, 21.20]]},
    {"district": "Sundargarh", "coords": [[83.72, 21.75], [85.05, 21.72], [85.18, 22.42], [84.35, 22.42], [83.75, 22.08], [83.72, 21.75]]},
    {"district": "Jajpur", "coords": [[85.55, 20.72], [86.45, 20.72], [86.52, 21.18], [85.62, 21.18], [85.55, 20.72]]},
    {"district": "Angul", "coords": [[84.42, 20.68], [85.42, 20.68], [85.48, 21.20], [84.48, 21.22], [84.42, 20.68]]},
    {"district": "Jharsuguda", "coords": [[83.62, 21.62], [84.35, 21.60], [84.38, 21.95], [83.65, 21.95], [83.62, 21.62]]},
    {"district": "Koraput", "coords": [[82.18, 18.35], [83.25, 18.35], [83.28, 19.05], [82.22, 19.05], [82.18, 18.35]]},
    {"district": "Rayagada", "coords": [[83.00, 19.00], [83.95, 19.00], [83.95, 19.65], [83.00, 19.65], [83.00, 19.00]]},
    {"district": "Kalahandi", "coords": [[82.65, 19.35], [83.55, 19.35], [83.55, 20.15], [82.65, 20.15], [82.65, 19.35]]},
    {"district": "Bargarh", "coords": [[82.78, 20.95], [83.75, 20.95], [83.75, 21.58], [82.82, 21.58], [82.78, 20.95]]},
]

# Real well-known Odisha mines across major mineral belts.
# Coordinates reflect public belt/block positions and are explicitly marked "approximate" for field verification.
SEED_ODISHA_MINES: list[dict[str, Any]] = [
    {"mine_id": "OD-KNJ-01", "mine_name": "Joda East Iron Mine", "operator": "Tata Steel", "district": "Keonjhar", "block_area": "Joda", "mineral": "iron ore", "latitude": 22.016, "longitude": 85.432, "lease_area_ha": 671.0, "source": "Public IBM/DMG Odisha belt reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-KNJ-02", "mine_name": "Bolani Iron Ore Mine", "operator": "SAIL", "district": "Keonjhar", "block_area": "Barbil / Bolani", "mineral": "iron ore", "latitude": 22.115, "longitude": 85.325, "lease_area_ha": 1321.0, "source": "Public SAIL/IBM belt reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-KNJ-03", "mine_name": "Thakurani Iron Ore Block", "operator": "ArcelorMittal / State Auction", "district": "Keonjhar", "block_area": "Barbil", "mineral": "iron ore", "latitude": 22.085, "longitude": 85.418, "lease_area_ha": 228.0, "source": "Public Odisha DMG auction list", "coordinates_quality": "approximate"},
    {"mine_id": "OD-KNJ-04", "mine_name": "Khandbandh Iron & Manganese Mine", "operator": "Tata Steel", "district": "Keonjhar", "block_area": "Joda", "mineral": "manganese", "latitude": 21.955, "longitude": 85.410, "lease_area_ha": 978.0, "source": "Public IBM/DMG Odisha belt reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-KNJ-05", "mine_name": "Gandhamardan Iron Ore Mine", "operator": "Odisha Mining Corporation (OMC)", "district": "Keonjhar", "block_area": "Suakati / Banspal", "mineral": "iron ore", "latitude": 21.635, "longitude": 85.515, "lease_area_ha": 1590.0, "source": "Public OMC lease directory", "coordinates_quality": "approximate"},
    {"mine_id": "OD-KNJ-06", "mine_name": "Daitari Iron Ore Mine", "operator": "Odisha Mining Corporation (OMC)", "district": "Keonjhar", "block_area": "Daitari", "mineral": "iron ore", "latitude": 21.115, "longitude": 85.835, "lease_area_ha": 1018.0, "source": "Public OMC lease directory", "coordinates_quality": "approximate"},
    {"mine_id": "OD-SND-01", "mine_name": "Barsuan Iron Ore Mine", "operator": "SAIL", "district": "Sundargarh", "block_area": "Bonai / Koira", "mineral": "iron ore", "latitude": 21.845, "longitude": 85.155, "lease_area_ha": 2486.0, "source": "Public SAIL/IBM belt reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-SND-02", "mine_name": "Kalta Iron Ore Mine", "operator": "SAIL", "district": "Sundargarh", "block_area": "Koira", "mineral": "iron ore", "latitude": 21.965, "longitude": 85.205, "lease_area_ha": 355.0, "source": "Public SAIL/IBM belt reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-SND-03", "mine_name": "Koira Manganese & Iron Block", "operator": "OMC / Private Lessees", "district": "Sundargarh", "block_area": "Koira", "mineral": "manganese", "latitude": 21.905, "longitude": 85.245, "lease_area_ha": 320.0, "source": "Public Odisha DMG belt reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-SND-04", "mine_name": "Biramitrapur Limestone & Dolomite Mine", "operator": "Bisra Stone Lime Co (BSLC)", "district": "Sundargarh", "block_area": "Biramitrapur", "mineral": "limestone", "latitude": 22.405, "longitude": 84.775, "lease_area_ha": 800.0, "source": "Public BSLC/IBM reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-SND-05", "mine_name": "Rajgangpur Lanjiberna Limestone Mine", "operator": "Dalmia Cement (Bharat)", "district": "Sundargarh", "block_area": "Rajgangpur", "mineral": "limestone", "latitude": 22.195, "longitude": 84.585, "lease_area_ha": 873.0, "source": "Public EC/IBM reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-JJP-01", "mine_name": "Sukinda Chromite Mine", "operator": "Tata Steel", "district": "Jajpur", "block_area": "Sukinda Valley", "mineral": "chromite", "latitude": 21.038, "longitude": 85.775, "lease_area_ha": 406.0, "source": "Public IBM/EC Sukinda reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-JJP-02", "mine_name": "Kaliapani Chromite Mine", "operator": "Odisha Mining Corporation (OMC)", "district": "Jajpur", "block_area": "Sukinda Valley", "mineral": "chromite", "latitude": 21.028, "longitude": 85.762, "lease_area_ha": 971.0, "source": "Public OMC lease directory", "coordinates_quality": "approximate"},
    {"mine_id": "OD-JJP-03", "mine_name": "South Kaliapani Chromite Mine", "operator": "Odisha Mining Corporation (OMC)", "district": "Jajpur", "block_area": "Sukinda Valley", "mineral": "chromite", "latitude": 21.015, "longitude": 85.755, "lease_area_ha": 552.0, "source": "Public OMC lease directory", "coordinates_quality": "approximate"},
    {"mine_id": "OD-ANG-01", "mine_name": "Bharatpur Opencast Coal Mine", "operator": "Mahanadi Coalfields Ltd (MCL)", "district": "Angul", "block_area": "Talcher Coalfield", "mineral": "coal", "latitude": 20.975, "longitude": 85.115, "lease_area_ha": 1245.0, "source": "Public MCL Talcher reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-ANG-02", "mine_name": "Lingaraj Opencast Coal Mine", "operator": "Mahanadi Coalfields Ltd (MCL)", "district": "Angul", "block_area": "Talcher Coalfield", "mineral": "coal", "latitude": 20.955, "longitude": 85.165, "lease_area_ha": 1350.0, "source": "Public MCL Talcher reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-ANG-03", "mine_name": "Bhubaneswari Opencast Coal Mine", "operator": "Mahanadi Coalfields Ltd (MCL)", "district": "Angul", "block_area": "Talcher Coalfield", "mineral": "coal", "latitude": 20.985, "longitude": 85.145, "lease_area_ha": 858.0, "source": "Public MCL Talcher reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-JHS-01", "mine_name": "Lakhanpur Opencast Coal Mine", "operator": "Mahanadi Coalfields Ltd (MCL)", "district": "Jharsuguda", "block_area": "IB Valley Coalfield", "mineral": "coal", "latitude": 21.785, "longitude": 83.825, "lease_area_ha": 2240.0, "source": "Public MCL IB Valley reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-JHS-02", "mine_name": "Samaleswari Opencast Coal Mine", "operator": "Mahanadi Coalfields Ltd (MCL)", "district": "Jharsuguda", "block_area": "IB Valley Coalfield", "mineral": "coal", "latitude": 21.805, "longitude": 83.895, "lease_area_ha": 1190.0, "source": "Public MCL IB Valley reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-JHS-03", "mine_name": "Belpahar Opencast Coal Mine", "operator": "Mahanadi Coalfields Ltd (MCL)", "district": "Jharsuguda", "block_area": "IB Valley Coalfield", "mineral": "coal", "latitude": 21.825, "longitude": 83.855, "lease_area_ha": 1410.0, "source": "Public MCL IB Valley reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-KPT-01", "mine_name": "Panchpatmali Bauxite Mine", "operator": "NALCO", "district": "Koraput", "block_area": "Damanjodi", "mineral": "bauxite", "latitude": 18.845, "longitude": 83.015, "lease_area_ha": 4895.0, "source": "Public NALCO/IBM reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-RYG-01", "mine_name": "Baphlimali Bauxite Mine", "operator": "Utkal Alumina (Hindalco)", "district": "Rayagada", "block_area": "Kashipur", "mineral": "bauxite", "latitude": 19.345, "longitude": 83.085, "lease_area_ha": 1388.0, "source": "Public EC/IBM reference", "coordinates_quality": "approximate"},
    {"mine_id": "OD-KPT-02", "mine_name": "Kodingamali Bauxite Mine", "operator": "Odisha Mining Corporation (OMC)", "district": "Koraput", "block_area": "Laxmipur / Kodingamali", "mineral": "bauxite", "latitude": 19.075, "longitude": 83.075, "lease_area_ha": 434.0, "source": "Public OMC lease directory", "coordinates_quality": "approximate"},
    {"mine_id": "OD-BRG-01", "mine_name": "Dunguri Limestone Mine", "operator": "ACC Ltd / Bargarh", "district": "Bargarh", "block_area": "Ambabhona", "mineral": "limestone", "latitude": 21.525, "longitude": 83.485, "lease_area_ha": 580.0, "source": "Public EC/IBM reference", "coordinates_quality": "approximate"},
]


def ensure_odisha_directory_files() -> dict[str, Path]:
    """Generate Odisha state/district GeoJSON and sample_data/odisha_mines.csv + .geojson."""
    SAMPLE_DIR.mkdir(parents=True, exist_ok=True)
    state_path = SAMPLE_DIR / "odisha_boundary.geojson"
    districts_path = SAMPLE_DIR / "odisha_districts.geojson"
    csv_path = SAMPLE_DIR / "odisha_mines.csv"
    geojson_path = SAMPLE_DIR / "odisha_mines.geojson"

    state_poly = Polygon(ODISHA_STATE_COORDS)
    if not state_path.exists():
        state_fc = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "properties": {"state": "Odisha", "country": "India"},
                    "geometry": mapping(state_poly),
                }
            ],
        }
        state_path.write_text(json.dumps(state_fc, indent=2), encoding="utf-8")

    if not districts_path.exists():
        feats = []
        for d in ODISHA_DISTRICTS_POLYGONS:
            poly = Polygon(d["coords"]).intersection(state_poly)
            feats.append(
                {
                    "type": "Feature",
                    "properties": {"district": d["district"]},
                    "geometry": mapping(poly),
                }
            )
        districts_path.write_text(
            json.dumps({"type": "FeatureCollection", "features": feats}, indent=2),
            encoding="utf-8",
        )

    if not csv_path.exists():
        df = pd.DataFrame(SEED_ODISHA_MINES)
        df.to_csv(csv_path, index=False)

    if not geojson_path.exists():
        df = pd.read_csv(csv_path)
        fc = mines_df_to_geojson(df)
        geojson_path.write_text(json.dumps(fc, indent=2), encoding="utf-8")

    return {
        "state": state_path,
        "districts": districts_path,
        "mines_csv": csv_path,
        "mines_geojson": geojson_path,
    }


@lru_cache(maxsize=1)
def get_odisha_polygon() -> Polygon:
    paths = ensure_odisha_directory_files()
    fc = json.loads(paths["state"].read_text(encoding="utf-8"))
    return shape(fc["features"][0]["geometry"])


def get_odisha_geojson() -> dict[str, Any]:
    paths = ensure_odisha_directory_files()
    return json.loads(paths["state"].read_text(encoding="utf-8"))


def get_districts_geojson() -> dict[str, Any]:
    paths = ensure_odisha_directory_files()
    return json.loads(paths["districts"].read_text(encoding="utf-8"))


def is_point_in_odisha(lat: float, lon: float) -> bool:
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return False
    return get_odisha_polygon().contains(Point(lon, lat)) or get_odisha_polygon().touches(Point(lon, lat))


def load_base_odisha_mines() -> pd.DataFrame:
    paths = ensure_odisha_directory_files()
    df = pd.read_csv(paths["mines_csv"])
    return df


def mines_df_to_geojson(df: pd.DataFrame) -> dict[str, Any]:
    features = []
    for _, r in df.iterrows():
        props = {k: (None if pd.isna(v) else v) for k, v in r.to_dict().items()}
        features.append(
            {
                "type": "Feature",
                "properties": props,
                "geometry": {
                    "type": "Point",
                    "coordinates": [float(r["longitude"]), float(r["latitude"])],
                },
            }
        )
    return {"type": "FeatureCollection", "features": features}


def merge_user_mines(base_df: pd.DataFrame, user_mines_list: list[dict[str, Any]]) -> pd.DataFrame:
    if not user_mines_list:
        return base_df.copy()
    extra = pd.DataFrame(user_mines_list)
    combined = pd.concat([base_df, extra], ignore_index=True)
    combined = combined.drop_duplicates(subset=["mine_id"], keep="last").reset_index(drop=True)
    return combined


def filter_mines(
    df: pd.DataFrame,
    district: str = "All",
    mineral: str = "All",
    search_text: str = "",
) -> pd.DataFrame:
    out = df.copy()
    if district and district != "All":
        out = out[out["district"].astype(str).str.lower() == district.lower()]
    if mineral and mineral != "All":
        out = out[out["mineral"].astype(str).str.lower() == mineral.lower()]
    if search_text.strip():
        q = search_text.strip().lower()
        mask = (
            out["mine_name"].astype(str).str.lower().str.contains(q, na=False)
            | out["district"].astype(str).str.lower().str.contains(q, na=False)
            | out["block_area"].astype(str).str.lower().str.contains(q, na=False)
            | out["operator"].astype(str).str.lower().str.contains(q, na=False)
        )
        out = out[mask]
    return out.reset_index(drop=True)


def validate_and_parse_uploaded_mines(
    raw_bytes: bytes,
    filename: str,
) -> tuple[list[dict[str, Any]], list[str]]:
    """Parse uploaded CSV or GeoJSON of mines, validate Odisha bounds, and drop out-of-state rows."""
    ext = Path(filename).suffix.lower()
    warnings: list[str] = []

    if ext == ".csv":
        try:
            df = pd.read_csv(io.BytesIO(raw_bytes))
        except Exception as exc:
            raise ValueError(f"Malformed mine CSV '{filename}': {exc}") from exc
    elif ext in (".geojson", ".json"):
        try:
            fc = json.loads(raw_bytes.decode("utf-8"))
            feats = fc.get("features") or []
            rows = []
            for f in feats:
                props = dict(f.get("properties") or {})
                geom = shape(f["geometry"])
                pt = geom.centroid
                props.setdefault("longitude", pt.x)
                props.setdefault("latitude", pt.y)
                rows.append(props)
            df = pd.DataFrame(rows)
        except Exception as exc:
            raise ValueError(f"Malformed mine GeoJSON '{filename}': {exc}") from exc
    else:
        raise ValueError("Unsupported file type. Upload a .csv or .geojson/.json file.")

    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    if "lat" in df.columns and "latitude" not in df.columns:
        df["latitude"] = df["lat"]
    if "lon" in df.columns and "longitude" not in df.columns:
        df["longitude"] = df["lon"]

    required = {"mine_name", "latitude", "longitude"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Missing required columns in '{filename}': {', '.join(sorted(missing))}")

    valid_mines: list[dict[str, Any]] = []
    dropped_outside = 0
    for idx, row in df.iterrows():
        try:
            lat = float(row["latitude"])
            lon = float(row["longitude"])
        except Exception:
            warnings.append(f"Row {idx + 1} skipped: non-numeric latitude/longitude.")
            continue

        if not is_point_in_odisha(lat, lon):
            dropped_outside += 1
            continue

        mineral = str(row.get("mineral", "other")).strip().lower()
        if mineral not in MINERAL_TYPES:
            mineral = "other"

        mine_id = str(row.get("mine_id") or f"USR-{uuid.uuid4().hex[:6].upper()}")
        valid_mines.append(
            {
                "mine_id": mine_id,
                "mine_name": str(row["mine_name"]).strip(),
                "operator": str(row.get("operator", "User Added")).strip() or "User Added",
                "district": str(row.get("district", "Keonjhar")).strip() or "Keonjhar",
                "block_area": str(row.get("block_area", "")).strip(),
                "mineral": mineral,
                "latitude": round(lat, 6),
                "longitude": round(lon, 6),
                "lease_area_ha": float(row["lease_area_ha"]) if pd.notna(row.get("lease_area_ha")) else 250.0,
                "source": str(row.get("source", f"User upload ({filename})")),
                "coordinates_quality": str(row.get("coordinates_quality", "approximate")).lower()
                if str(row.get("coordinates_quality", "")).lower() in ("exact", "approximate")
                else "approximate",
            }
        )

    if dropped_outside > 0:
        warnings.append(
            f"Dropped {dropped_outside} mine(s) outside Odisha state boundaries (MineAudit AI is Odisha-only)."
        )
    if not valid_mines:
        raise ValueError("No valid mines inside Odisha were found in the uploaded file.")
    return valid_mines, warnings


def build_manual_mine_record(
    mine_name: str,
    district: str,
    mineral: str,
    latitude: float,
    longitude: float,
    operator: str = "User Added",
    lease_area_ha: float = 250.0,
    coordinates_quality: str = "exact",
) -> dict[str, Any]:
    if not mine_name.strip():
        raise ValueError("Mine name is required.")
    if not is_point_in_odisha(latitude, longitude):
        raise ValueError(
            f"Coordinates ({latitude:.4f}, {longitude:.4f}) lie outside Odisha state boundaries."
        )
    m_norm = mineral.strip().lower()
    if m_norm not in MINERAL_TYPES:
        m_norm = "other"
    return {
        "mine_id": f"USR-{uuid.uuid4().hex[:6].upper()}",
        "mine_name": mine_name.strip(),
        "operator": operator.strip() or "User Added",
        "district": district.strip() or "Keonjhar",
        "block_area": "User Entry",
        "mineral": m_norm,
        "latitude": round(float(latitude), 6),
        "longitude": round(float(longitude), 6),
        "lease_area_ha": float(lease_area_ha),
        "source": "Manual user entry",
        "coordinates_quality": coordinates_quality if coordinates_quality in ("exact", "approximate") else "approximate",
    }

