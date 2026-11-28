"""Evidence authenticity and geographic verification service.

This module implements an advisory forensic pipeline for uploaded images and
videos.  Results are structured findings — never definitive legal conclusions.

Design constraints
------------------
* Original files are NEVER modified.  Forensic work operates on a copy or
  read-only stream.
* Missing metadata must NOT automatically mark evidence as fake.
* SHA-256 file hashing proves file identity, NOT camera origin.
* GPS coordinates from EXIF can be edited or spoofed; they are advisory only.
* All conclusions are labelled with explicit limitations.
"""

from __future__ import annotations

import io
import logging
import math
import subprocess
import tempfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

logger = logging.getLogger("roadguard.evidence_verification")

# ---------------------------------------------------------------------------
# Public result types
# ---------------------------------------------------------------------------

# File-integrity statuses
FILE_VALID = "valid"
FILE_INVALID = "invalid"
FILE_SUSPICIOUS = "suspicious"

# Metadata statuses
META_AVAILABLE = "available"
META_PARTIAL = "partial"
META_UNAVAILABLE = "unavailable"

# Location statuses
LOC_MATCHED = "matched"
LOC_MISMATCH = "mismatch"
LOC_UNVERIFIABLE = "unverifiable"
LOC_REVIEW_REQUIRED = "review_required"

# Manipulation assessment values
MANIP_NO_INDICATOR = "no_suspicious_indicator_detected"
MANIP_SUSPICIOUS = "suspicious_indicators_detected"
MANIP_INCONCLUSIVE = "inconclusive"

# AI-generated screening
AI_GEN_UNLIKELY = "unlikely"
AI_GEN_SUSPECTED = "suspected"
AI_GEN_INCONCLUSIVE = "inconclusive"

# Overall status
OVERALL_ACCEPTABLE = "acceptable_for_investigation"
OVERALL_REVIEW = "requires_human_review"
OVERALL_REJECTED = "rejected"

# ---------------------------------------------------------------------------
# Geographic helpers
# ---------------------------------------------------------------------------

_EARTH_RADIUS_M = 6_371_000.0
_DEFAULT_LOCATION_TOLERANCE_M = 500.0  # metres
_GPS_ACCURACY_FUDGE_M = 100.0          # extra tolerance for GPS uncertainty


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return great-circle distance in metres between two WGS-84 coordinates."""
    r = _EARTH_RADIUS_M
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def _coord_plausible(lat: float, lon: float) -> bool:
    return -90 <= lat <= 90 and -180 <= lon <= 180 and not (lat == 0.0 and lon == 0.0)


# ---------------------------------------------------------------------------
# EXIF / GPS parser (pure-Python, no piexif dependency required)
# ---------------------------------------------------------------------------

_JPEG_SOI = b"\xff\xd8"
_JPEG_APP1 = b"\xff\xe1"
_EXIF_HEADER = b"Exif\x00\x00"


@dataclass
class ExifData:
    """Lightweight EXIF extraction result."""

    gps_latitude: float | None = None
    gps_longitude: float | None = None
    gps_altitude: float | None = None
    camera_make: str | None = None
    camera_model: str | None = None
    datetime_original: str | None = None
    datetime_digitized: str | None = None
    software: str | None = None
    image_width: int | None = None
    image_height: int | None = None
    orientation: int | None = None
    gps_accuracy_m: float | None = None
    raw: dict[str, Any] = field(default_factory=dict)
    parse_errors: list[str] = field(default_factory=list)


def _dms_to_decimal(dms_values: list[tuple[int, int]]) -> float:
    """Convert EXIF rational GPS degrees/minutes/seconds to decimal degrees."""
    try:
        d = dms_values[0][0] / max(dms_values[0][1], 1)
        m = dms_values[1][0] / max(dms_values[1][1], 1)
        s = dms_values[2][0] / max(dms_values[2][1], 1)
        return d + m / 60 + s / 3600
    except (IndexError, ZeroDivisionError, TypeError):
        return 0.0


def _try_piexif(data: bytes) -> ExifData:
    """Extract EXIF using piexif if installed; falls back gracefully."""
    result = ExifData()
    try:
        import piexif  # optional dependency

        exif_dict = piexif.load(data)
        ifd0 = exif_dict.get("0th", {})
        exif_ifd = exif_dict.get("Exif", {})
        gps_ifd = exif_dict.get("GPS", {})

        # Camera info
        make = ifd0.get(piexif.ImageIFD.Make, b"")
        model = ifd0.get(piexif.ImageIFD.Model, b"")
        software = ifd0.get(piexif.ImageIFD.Software, b"")
        result.camera_make = make.rstrip(b"\x00").decode("utf-8", errors="replace") if make else None
        result.camera_model = model.rstrip(b"\x00").decode("utf-8", errors="replace") if model else None
        result.software = software.rstrip(b"\x00").decode("utf-8", errors="replace") if software else None

        # Timestamps
        dto = exif_ifd.get(piexif.ExifIFD.DateTimeOriginal, b"")
        dtd = exif_ifd.get(piexif.ExifIFD.DateTimeDigitized, b"")
        result.datetime_original = dto.decode("ascii", errors="replace") if dto else None
        result.datetime_digitized = dtd.decode("ascii", errors="replace") if dtd else None

        # Dimensions
        w = ifd0.get(piexif.ImageIFD.ImageWidth)
        h = ifd0.get(piexif.ImageIFD.ImageLength)
        result.image_width = w if isinstance(w, int) else None
        result.image_height = h if isinstance(h, int) else None
        result.orientation = ifd0.get(piexif.ImageIFD.Orientation)

        # GPS
        if gps_ifd:
            lat_ref = gps_ifd.get(piexif.GPSIFD.GPSLatitudeRef, b"N")
            lon_ref = gps_ifd.get(piexif.GPSIFD.GPSLongitudeRef, b"E")
            lat_dms = gps_ifd.get(piexif.GPSIFD.GPSLatitude)
            lon_dms = gps_ifd.get(piexif.GPSIFD.GPSLongitude)
            alt_v = gps_ifd.get(piexif.GPSIFD.GPSAltitude)
            alt_ref = gps_ifd.get(piexif.GPSIFD.GPSAltitudeRef, 0)

            if lat_dms and lon_dms:
                lat = _dms_to_decimal(list(lat_dms))
                lon = _dms_to_decimal(list(lon_dms))
                if lat_ref == b"S":
                    lat = -lat
                if lon_ref == b"W":
                    lon = -lon
                result.gps_latitude = lat
                result.gps_longitude = lon

            if alt_v:
                alt = alt_v[0] / max(alt_v[1], 1)
                result.gps_altitude = -alt if alt_ref else alt

        result.raw = {k: str(v) for k, v in {**ifd0, **exif_ifd, **gps_ifd}.items()}
    except Exception as exc:
        result.parse_errors.append(f"piexif_error: {type(exc).__name__}: {exc}")
    return result


def _try_pil_exif(data: bytes) -> ExifData:
    """Fallback EXIF extraction using Pillow."""
    result = ExifData()
    try:
        from PIL import Image
        from PIL.ExifTags import GPSTAGS, TAGS

        img = Image.open(io.BytesIO(data))
        result.image_width, result.image_height = img.size

        raw_exif = img._getexif()  # type: ignore[attr-defined]
        if not raw_exif:
            result.parse_errors.append("pil_no_exif")
            return result

        decoded: dict[str, Any] = {}
        for tag_id, value in raw_exif.items():
            tag = TAGS.get(tag_id, str(tag_id))
            decoded[tag] = value

        result.camera_make = decoded.get("Make")
        result.camera_model = decoded.get("Model")
        result.software = decoded.get("Software")
        result.datetime_original = decoded.get("DateTimeOriginal")
        result.datetime_digitized = decoded.get("DateTimeDigitized")
        result.orientation = decoded.get("Orientation")

        gps_raw = decoded.get("GPSInfo")
        if gps_raw and isinstance(gps_raw, dict):
            gps: dict[str, Any] = {GPSTAGS.get(k, k): v for k, v in gps_raw.items()}
            lat_dms = gps.get("GPSLatitude")
            lon_dms = gps.get("GPSLongitude")
            lat_ref = gps.get("GPSLatitudeRef", "N")
            lon_ref = gps.get("GPSLongitudeRef", "E")
            if lat_dms and lon_dms:
                lat = sum(float(x) / (60**i) for i, x in enumerate(lat_dms))
                lon = sum(float(x) / (60**i) for i, x in enumerate(lon_dms))
                if lat_ref == "S":
                    lat = -lat
                if lon_ref == "W":
                    lon = -lon
                result.gps_latitude = lat
                result.gps_longitude = lon

        result.raw = {k: str(v)[:200] for k, v in decoded.items()}
    except Exception as exc:
        result.parse_errors.append(f"pil_error: {type(exc).__name__}: {exc}")
    return result


def extract_image_exif(data: bytes) -> ExifData:
    """Best-effort EXIF extraction — tries piexif, falls back to Pillow."""
    result = _try_piexif(data)
    if result.gps_latitude is None and result.camera_make is None:
        pil_result = _try_pil_exif(data)
        # Merge: prefer piexif partial results but fill gaps from PIL
        if result.gps_latitude is None:
            result.gps_latitude = pil_result.gps_latitude
            result.gps_longitude = pil_result.gps_longitude
            result.gps_altitude = pil_result.gps_altitude
        if result.camera_make is None:
            result.camera_make = pil_result.camera_make
            result.camera_model = pil_result.camera_model
        if result.image_width is None:
            result.image_width = pil_result.image_width
            result.image_height = pil_result.image_height
        result.parse_errors.extend(pil_result.parse_errors)
    return result


# ---------------------------------------------------------------------------
# Image file validation
# ---------------------------------------------------------------------------

# Magic bytes: (offset, signature, container_name)
_IMAGE_SIGNATURES: list[tuple[int, bytes, str]] = [
    (0, b"\xff\xd8\xff", "jpeg"),
    (0, b"\x89PNG\r\n\x1a\n", "png"),
    (0, b"RIFF", "riff"),    # WebP/WAV — disambiguate below
    (0, b"\x00\x00\x00", "heic_candidate"),  # partial; check ftyp brand
    (4, b"ftyp", "isobmff"),  # MP4/HEIC/HEIF
]
_WEBP_RIFF = b"WEBP"
_HEIC_BRANDS = {b"heic", b"heix", b"hevc", b"hevx", b"mif1", b"msf1"}

_SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
_SUPPORTED_MIME = {
    "image/jpeg", "image/png", "image/webp",
    "image/heic", "image/heif",
}
_MAX_IMAGE_BYTES = 50 * 1024 * 1024  # 50 MB
_MIN_IMAGE_BYTES = 100               # bytes; below this it can't be a real image


@dataclass
class ImageFileCheck:
    extension: str | None = None
    detected_format: str | None = None
    file_size_bytes: int = 0
    is_size_ok: bool = False
    is_format_ok: bool = False
    is_decodable: bool = False
    image_width: int | None = None
    image_height: int | None = None
    issues: list[str] = field(default_factory=list)


def check_image_file(data: bytes, filename: str) -> ImageFileCheck:
    """Validate magic bytes, format, size and decodability."""
    result = ImageFileCheck()
    result.file_size_bytes = len(data)
    ext = Path(filename).suffix.lower()
    result.extension = ext

    # Size
    if result.file_size_bytes < _MIN_IMAGE_BYTES:
        result.issues.append("file_too_small")
    elif result.file_size_bytes > _MAX_IMAGE_BYTES:
        result.issues.append("file_too_large")
    else:
        result.is_size_ok = True

    # Magic bytes
    head = data[:16]
    detected = None
    if head[:3] == b"\xff\xd8\xff":
        detected = "jpeg"
    elif head[:8] == b"\x89PNG\r\n\x1a\n":
        detected = "png"
    elif head[:4] == b"RIFF" and len(data) >= 12 and data[8:12] == _WEBP_RIFF:
        detected = "webp"
    elif len(data) >= 12 and data[4:8] == b"ftyp":
        brand = data[8:12].lower()
        if brand in _HEIC_BRANDS:
            detected = "heic"
        # else it might be mp4/mov which we don't accept as an image
    result.detected_format = detected

    if detected and ext in _SUPPORTED_EXTENSIONS:
        result.is_format_ok = True
    elif detected is None:
        result.issues.append("unrecognised_magic_bytes")
    else:
        result.issues.append(f"extension_mismatch_{detected}_vs_{ext}")

    # Decodability (requires Pillow)
    try:
        from PIL import Image

        img = Image.open(io.BytesIO(data))
        img.verify()
        # Re-open after verify (verify() exhausts the stream)
        img2 = Image.open(io.BytesIO(data))
        result.image_width, result.image_height = img2.size
        result.is_decodable = True
    except Exception as exc:
        result.issues.append(f"not_decodable: {type(exc).__name__}")
        result.is_decodable = False

    return result


# ---------------------------------------------------------------------------
# Location comparison
# ---------------------------------------------------------------------------


def compare_location(
    exif_lat: float | None,
    exif_lon: float | None,
    reported_lat: float | None,
    reported_lon: float | None,
    tolerance_m: float = _DEFAULT_LOCATION_TOLERANCE_M,
) -> tuple[str, float | None]:
    """Return (location_status, distance_m_or_None)."""
    if exif_lat is None or exif_lon is None:
        return LOC_UNVERIFIABLE, None
    if not _coord_plausible(exif_lat, exif_lon):
        return LOC_REVIEW_REQUIRED, None
    if reported_lat is None or reported_lon is None:
        return LOC_UNVERIFIABLE, None

    dist = haversine_m(exif_lat, exif_lon, reported_lat, reported_lon)
    effective_tolerance = tolerance_m + _GPS_ACCURACY_FUDGE_M
    if dist <= effective_tolerance:
        return LOC_MATCHED, dist
    return LOC_MISMATCH, dist


# ---------------------------------------------------------------------------
# Image manipulation heuristics
# ---------------------------------------------------------------------------

_KNOWN_EDITORS = {
    "adobe photoshop", "gimp", "lightroom", "affinity photo",
    "snapseed", "vsco", "picsart", "facetune", "retouch",
    "paint.net", "pixelmator", "darktable", "rawtherapee",
}
_SCREENSHOT_INDICATORS = {"screenshot", "screen capture", "snipping tool", "grab", "sharex"}


def _software_flags(software: str | None) -> list[str]:
    if not software:
        return []
    low = software.lower()
    flags: list[str] = []
    for editor in _KNOWN_EDITORS:
        if editor in low:
            flags.append(f"known_editor_in_software_tag: {software!r}")
            break
    for indicator in _SCREENSHOT_INDICATORS:
        if indicator in low:
            flags.append(f"screenshot_tool_detected: {software!r}")
            break
    return flags


def _timestamp_inconsistency(original: str | None, digitized: str | None) -> list[str]:
    """Check for gross timestamp inconsistency between capture and digitize times."""
    if not original or not digitized:
        return []
    # EXIF timestamp format: "YYYY:MM:DD HH:MM:SS"
    if original == digitized:
        return []
    # Allow small differences (burst mode, firmware quirks). Flag if > 60 seconds apart.
    try:
        import datetime

        fmt = "%Y:%m:%d %H:%M:%S"
        t1 = datetime.datetime.strptime(original, fmt)
        t2 = datetime.datetime.strptime(digitized, fmt)
        if abs((t2 - t1).total_seconds()) > 60:
            return [f"timestamp_gap_original_vs_digitized_{int(abs((t2 - t1).total_seconds()))}s"]
    except ValueError:
        pass
    return []


def assess_image_manipulation(exif: ExifData, file_check: ImageFileCheck) -> dict[str, Any]:
    """
    Return advisory manipulation indicators.  Never conclusive.
    """
    indicators: list[str] = []

    # Software field
    indicators.extend(_software_flags(exif.software))

    # Timestamp anomaly
    indicators.extend(_timestamp_inconsistency(exif.datetime_original, exif.datetime_digitized))

    # Missing camera identity in an image that claims GPS is a mild flag
    if exif.gps_latitude is not None and exif.camera_make is None:
        indicators.append("gps_present_but_no_camera_make")

    # Format mismatch (extension says .jpg, bytes say .png, etc.)
    if file_check.detected_format and file_check.extension:
        expected = {
            ".jpg": "jpeg", ".jpeg": "jpeg",
            ".png": "png", ".webp": "webp",
            ".heic": "heic", ".heif": "heic",
        }.get(file_check.extension)
        if expected and expected != file_check.detected_format:
            indicators.append(f"container_mismatch_{file_check.detected_format}_vs_{file_check.extension}")

    # Extreme-dimension image (may indicate composite or screenshot)
    if file_check.image_width and file_check.image_height and max(file_check.image_width, file_check.image_height) > 20_000:
        indicators.append("extreme_resolution")

    overall = MANIP_NO_INDICATOR if not indicators else MANIP_SUSPICIOUS
    return {
        "assessment": overall,
        "indicators": indicators,
        "limitations": [
            "EXIF_metadata_can_be_modified_or_stripped",
            "this_analysis_is_advisory_only",
            "image_forensics_cannot_conclusively_prove_authenticity",
        ],
    }


# ---------------------------------------------------------------------------
# Main image verification entry point
# ---------------------------------------------------------------------------


@dataclass
class ImageVerificationResult:
    """Structured image verification findings."""

    file_integrity: str = FILE_INVALID
    metadata_status: str = META_UNAVAILABLE
    location_status: str = LOC_UNVERIFIABLE
    location_match_distance_meters: float | None = None
    capture_time_status: str = META_UNAVAILABLE
    manipulation_assessment: str = MANIP_INCONCLUSIVE
    manipulation_indicators: list[str] = field(default_factory=list)
    ai_generated_screening: str = AI_GEN_INCONCLUSIVE
    provenance_status: str = "unverified"
    overall_status: str = OVERALL_REVIEW
    exif: dict[str, Any] = field(default_factory=dict)
    file_check: dict[str, Any] = field(default_factory=dict)
    limitations: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "file_integrity": self.file_integrity,
            "metadata_status": self.metadata_status,
            "location_status": self.location_status,
            "location_match_distance_meters": self.location_match_distance_meters,
            "capture_time_status": self.capture_time_status,
            "manipulation_assessment": self.manipulation_assessment,
            "manipulation_indicators": self.manipulation_indicators,
            "ai_generated_screening": self.ai_generated_screening,
            "provenance_status": self.provenance_status,
            "overall_status": self.overall_status,
            "exif_summary": {
                "camera_make": self.exif.get("camera_make"),
                "camera_model": self.exif.get("camera_model"),
                "software": self.exif.get("software"),
                "datetime_original": self.exif.get("datetime_original"),
                "gps_latitude": self.exif.get("gps_latitude"),
                "gps_longitude": self.exif.get("gps_longitude"),
                "gps_altitude": self.exif.get("gps_altitude"),
                "image_width": self.exif.get("image_width"),
                "image_height": self.exif.get("image_height"),
            },
            "file_summary": {
                "detected_format": self.file_check.get("detected_format"),
                "file_size_bytes": self.file_check.get("file_size_bytes"),
                "is_decodable": self.file_check.get("is_decodable"),
                "issues": self.file_check.get("issues", []),
            },
            "limitations": self.limitations,
            "errors": self.errors,
        }


def verify_image(
    data: bytes,
    filename: str,
    *,
    reported_lat: float | None = None,
    reported_lon: float | None = None,
    location_tolerance_m: float = _DEFAULT_LOCATION_TOLERANCE_M,
) -> ImageVerificationResult:
    """
    Run the full image authenticity and location verification pipeline.

    Parameters
    ----------
    data:
        Raw bytes of the uploaded image file.
    filename:
        Original filename (used for extension-based checks only).
    reported_lat/reported_lon:
        Coordinates of the incident as reported by the user.  Optional.
    location_tolerance_m:
        Maximum acceptable distance (metres) between EXIF GPS and reported
        location before flagging a mismatch.

    Returns
    -------
    ImageVerificationResult with structured findings.
    """
    result = ImageVerificationResult()
    result.limitations = [
        "EXIF_metadata_can_be_modified_or_spoofed",
        "SHA256_proves_file_identity_not_camera_origin",
        "GPS_coordinates_are_advisory_only",
        "no_trusted_camera_signature_verified",
        "image_forensics_cannot_conclusively_prove_authenticity",
        "AI_generated_image_detection_not_available_in_this_build",
    ]

    # --- File validation ---
    fc = check_image_file(data, filename)
    result.file_check = {
        "detected_format": fc.detected_format,
        "file_size_bytes": fc.file_size_bytes,
        "is_size_ok": fc.is_size_ok,
        "is_format_ok": fc.is_format_ok,
        "is_decodable": fc.is_decodable,
        "image_width": fc.image_width,
        "image_height": fc.image_height,
        "issues": fc.issues,
    }

    if not fc.is_format_ok or not fc.is_size_ok:
        result.file_integrity = FILE_INVALID if not fc.is_format_ok else FILE_SUSPICIOUS
        result.overall_status = OVERALL_REJECTED
        result.errors.extend(fc.issues)
        return result

    if not fc.is_decodable:
        result.file_integrity = FILE_SUSPICIOUS
        result.errors.extend(fc.issues)
    else:
        result.file_integrity = FILE_VALID

    # --- EXIF extraction ---
    exif = extract_image_exif(data)
    result.exif = {
        "camera_make": exif.camera_make,
        "camera_model": exif.camera_model,
        "software": exif.software,
        "datetime_original": exif.datetime_original,
        "datetime_digitized": exif.datetime_digitized,
        "gps_latitude": exif.gps_latitude,
        "gps_longitude": exif.gps_longitude,
        "gps_altitude": exif.gps_altitude,
        "image_width": exif.image_width or fc.image_width,
        "image_height": exif.image_height or fc.image_height,
        "orientation": exif.orientation,
        "parse_errors": exif.parse_errors,
    }

    # Metadata status
    has_meta = any([exif.camera_make, exif.datetime_original, exif.gps_latitude])
    if has_meta and exif.gps_latitude is not None and exif.camera_make is not None:
        result.metadata_status = META_AVAILABLE
    elif has_meta:
        result.metadata_status = META_PARTIAL
    else:
        result.metadata_status = META_UNAVAILABLE

    # Capture time
    result.capture_time_status = META_AVAILABLE if exif.datetime_original else META_UNAVAILABLE

    # --- Location verification ---
    loc_status, dist_m = compare_location(
        exif.gps_latitude,
        exif.gps_longitude,
        reported_lat,
        reported_lon,
        tolerance_m=location_tolerance_m,
    )
    result.location_status = loc_status
    result.location_match_distance_meters = round(dist_m, 1) if dist_m is not None else None

    # --- Manipulation assessment ---
    manip = assess_image_manipulation(exif, fc)
    result.manipulation_assessment = manip["assessment"]
    result.manipulation_indicators = manip["indicators"]

    # --- AI-generated screening (advisory placeholder) ---
    # No validated model available in this build — always inconclusive.
    result.ai_generated_screening = AI_GEN_INCONCLUSIVE
    result.provenance_status = "unverified"

    # --- Overall status ---
    critical_flags = (
        result.file_integrity == FILE_INVALID
        or loc_status == LOC_MISMATCH
        or result.manipulation_assessment == MANIP_SUSPICIOUS
    )
    if critical_flags:
        result.overall_status = OVERALL_REVIEW
    elif result.file_integrity == FILE_VALID and loc_status in {LOC_MATCHED, LOC_UNVERIFIABLE}:
        result.overall_status = OVERALL_ACCEPTABLE
    else:
        result.overall_status = OVERALL_REVIEW

    return result


# ---------------------------------------------------------------------------
# Video metadata extraction via ffprobe
# ---------------------------------------------------------------------------


@dataclass
class VideoMetadata:
    container_format: str | None = None
    codec: str | None = None
    duration_seconds: float | None = None
    frame_rate: float | None = None
    width: int | None = None
    height: int | None = None
    frame_count: int | None = None
    has_audio: bool = False
    creation_time: str | None = None
    encoder: str | None = None
    bit_rate: int | None = None
    errors: list[str] = field(default_factory=list)
    raw: dict[str, Any] = field(default_factory=dict)


def extract_video_metadata(file_path: str) -> VideoMetadata:
    """
    Use ffprobe to extract video metadata.

    Works on a local temporary file path.  The original upload is preserved
    in object storage; callers must stream it to a temp file first.
    """
    result = VideoMetadata()
    try:
        cmd = [
            "ffprobe", "-v", "quiet",
            "-print_format", "json",
            "-show_format", "-show_streams",
            file_path,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if proc.returncode != 0:
            result.errors.append(f"ffprobe_exit_{proc.returncode}: {proc.stderr[:200]}")
            return result

        import json
        raw = json.loads(proc.stdout)
        result.raw = raw

        fmt = raw.get("format", {})
        result.container_format = fmt.get("format_name")
        dur = fmt.get("duration")
        if dur:
            result.duration_seconds = float(dur)
        br = fmt.get("bit_rate")
        if br:
            result.bit_rate = int(br)
        tags = fmt.get("tags", {})
        result.creation_time = tags.get("creation_time") or tags.get("Creation Time")
        result.encoder = tags.get("encoder") or tags.get("Encoder")

        for stream in raw.get("streams", []):
            codec_type = stream.get("codec_type", "")
            if codec_type == "video" and result.codec is None:
                result.codec = stream.get("codec_name")
                result.width = stream.get("width")
                result.height = stream.get("height")
                # Frame rate as "num/den"
                fr_str = stream.get("r_frame_rate", "0/1")
                try:
                    num, den = fr_str.split("/")
                    result.frame_rate = float(num) / max(float(den), 1)
                except (ValueError, ZeroDivisionError):
                    pass
                nb = stream.get("nb_frames")
                if nb:
                    result.frame_count = int(nb)
            elif codec_type == "audio":
                result.has_audio = True

    except FileNotFoundError:
        result.errors.append("ffprobe_not_found")
    except subprocess.TimeoutExpired:
        result.errors.append("ffprobe_timeout")
    except Exception as exc:
        result.errors.append(f"ffprobe_error: {type(exc).__name__}: {exc}")

    return result


# ---------------------------------------------------------------------------
# Video manipulation heuristics
# ---------------------------------------------------------------------------

_KNOWN_VIDEO_EDITORS = {
    "davinci resolve", "premier", "premiere", "final cut", "sony vegas",
    "capcut", "kdenlive", "openshot", "handbrake", "ffmpeg",
    "virtualdub", "avisynth", "vapoursynth",
}


def _video_editor_in_encoder(encoder: str | None) -> list[str]:
    if not encoder:
        return []
    low = encoder.lower()
    for ed in _KNOWN_VIDEO_EDITORS:
        if ed in low:
            return [f"known_video_editor_in_encoder_tag: {encoder!r}"]
    return []


def assess_video_manipulation(meta: VideoMetadata) -> dict[str, Any]:
    """
    Advisory manipulation indicators for a video.  Never conclusive.
    """
    indicators: list[str] = []

    indicators.extend(_video_editor_in_encoder(meta.encoder))

    if meta.duration_seconds is not None and meta.duration_seconds < 0.5:
        indicators.append("extremely_short_duration")

    if meta.frame_rate is not None and (meta.frame_rate < 1 or meta.frame_rate > 240):
        indicators.append(f"unusual_frame_rate_{meta.frame_rate:.1f}")

    if meta.bit_rate is not None and meta.bit_rate < 10_000:
        indicators.append("very_low_bit_rate")

    # Codec/container mismatch (e.g. HEVC in a plain AVI)
    if meta.container_format and meta.codec:
        unusual = {
            ("avi", "hevc"), ("avi", "av1"), ("avi", "vp9"),
        }
        pair = (meta.container_format.split(",")[0].strip(), meta.codec)
        if pair in unusual:
            indicators.append(f"unusual_codec_container_pair_{pair}")

    overall = MANIP_NO_INDICATOR if not indicators else MANIP_SUSPICIOUS
    return {
        "assessment": overall,
        "indicators": indicators,
        "limitations": [
            "re_encoding_alone_does_not_prove_manipulation",
            "timestamp_gaps_may_be_legitimate_camera_behaviour",
            "AI_deepfake_video_detection_not_available_in_this_build",
            "this_analysis_is_advisory_only",
        ],
    }


# ---------------------------------------------------------------------------
# Main video verification entry point
# ---------------------------------------------------------------------------


@dataclass
class VideoVerificationResult:
    """Structured video authenticity verification findings."""

    file_integrity: str = FILE_INVALID
    metadata_status: str = META_UNAVAILABLE
    duration_seconds: float | None = None
    frame_rate: float | None = None
    resolution: str | None = None
    has_audio: bool = False
    codec: str | None = None
    container_format: str | None = None
    manipulation_assessment: str = MANIP_INCONCLUSIVE
    manipulation_indicators: list[str] = field(default_factory=list)
    ai_generated_screening: str = AI_GEN_INCONCLUSIVE
    camera_source_verified: bool = False
    provenance_status: str = "unverified"
    overall_status: str = OVERALL_REVIEW
    limitations: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "file_integrity": self.file_integrity,
            "metadata_status": self.metadata_status,
            "duration_seconds": self.duration_seconds,
            "frame_rate": self.frame_rate,
            "resolution": self.resolution,
            "has_audio": self.has_audio,
            "codec": self.codec,
            "container_format": self.container_format,
            "manipulation_assessment": self.manipulation_assessment,
            "manipulation_indicators": self.manipulation_indicators,
            "ai_generated_screening": self.ai_generated_screening,
            "camera_source_verified": self.camera_source_verified,
            "provenance_status": self.provenance_status,
            "overall_status": self.overall_status,
            "limitations": self.limitations,
            "errors": self.errors,
        }


def verify_video(
    data: bytes,
    filename: str,
    *,
    registered_camera_id: str | None = None,
) -> VideoVerificationResult:
    """
    Run the advisory video authenticity pipeline.

    Parameters
    ----------
    data:
        Raw video bytes (read from private object storage).
    filename:
        Original filename.
    registered_camera_id:
        If the video originates from a registered CCTV camera, pass its ID.
        Source provenance is stronger but still advisory.
    """
    result = VideoVerificationResult()
    result.limitations = [
        "SHA256_proves_file_identity_not_camera_origin",
        "re_encoding_alone_does_not_prove_manipulation",
        "RTSP_authentication_does_not_guarantee_unedited_recording",
        "AI_deepfake_video_detection_not_available_in_this_build",
        "ffprobe_metadata_can_be_spoofed_at_muxing_time",
        "this_analysis_is_advisory_only",
    ]

    if not data:
        result.errors.append("empty_file")
        result.overall_status = OVERALL_REJECTED
        return result

    # Write to temp file for ffprobe
    with tempfile.NamedTemporaryFile(
        suffix=Path(filename).suffix or ".mp4", delete=False
    ) as tmp:
        tmp.write(data)
        tmp_path = tmp.name

    try:
        meta = extract_video_metadata(tmp_path)
    finally:
        import contextlib
        with contextlib.suppress(Exception):
            Path(tmp_path).unlink(missing_ok=True)

    result.errors.extend(meta.errors)

    if meta.errors and meta.duration_seconds is None:
        result.file_integrity = FILE_INVALID
        result.overall_status = OVERALL_REJECTED
        return result

    result.file_integrity = FILE_VALID
    result.duration_seconds = meta.duration_seconds
    result.frame_rate = meta.frame_rate
    result.codec = meta.codec
    result.container_format = meta.container_format
    result.has_audio = meta.has_audio
    if meta.width and meta.height:
        result.resolution = f"{meta.width}x{meta.height}"

    # Metadata status
    has_meta = any([meta.creation_time, meta.encoder, meta.codec])
    result.metadata_status = META_AVAILABLE if has_meta else META_PARTIAL

    # Camera source
    if registered_camera_id:
        result.camera_source_verified = True
        result.provenance_status = "registered_camera"
    else:
        result.provenance_status = "unverified_upload"

    # Manipulation assessment
    manip = assess_video_manipulation(meta)
    result.manipulation_assessment = manip["assessment"]
    result.manipulation_indicators = manip["indicators"]

    # AI screening — advisory placeholder
    result.ai_generated_screening = AI_GEN_INCONCLUSIVE

    # Overall
    if result.file_integrity == FILE_VALID and not result.manipulation_indicators:
        result.overall_status = OVERALL_ACCEPTABLE
    else:
        result.overall_status = OVERALL_REVIEW

    return result
