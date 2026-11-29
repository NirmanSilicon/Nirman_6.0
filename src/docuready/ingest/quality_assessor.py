"""Deterministic, non-fabricating document image/page quality assessment.

Evaluates sharpness (blur), brightness/contrast, resolution, blank/empty pages,
border cropping/truncation hints, rotation/skew hints, and corrupted/unreadable
inputs. Never fabricates OCR text or labels a document fraudulent.
"""

from __future__ import annotations

import io
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional, Union

import cv2
import numpy as np
import PIL.Image

from docuready.ingest.deskew import estimate_skew_angle

QualityStatus = Literal["GOOD", "FAIR", "POOR", "UNREADABLE"]

# Deterministic quality thresholds
MIN_READABLE_DIM_PX = 400
CRITICAL_MIN_DIM_PX = 150
BLUR_POOR_VARIANCE = 25.0
BLUR_FAIR_VARIANCE = 80.0
LOW_CONTRAST_STD = 12.0
CRITICAL_CONTRAST_STD = 6.0
DARK_BRIGHTNESS_MEAN = 40.0
WASHED_OUT_BRIGHTNESS_MEAN = 245.0
BLANK_FG_RATIO = 0.002
CROP_BORDER_FG_RATIO = 0.18
SKEW_HINT_MIN_DEG = 2.0
SKEW_HINT_MIN_CONF = 5.0


@dataclass
class QualityAssessment:
    """Structured document quality assessment result."""

    overall_status: QualityStatus
    warnings: List[str] = field(default_factory=list)
    metrics: Dict[str, Any] = field(default_factory=dict)
    needs_human_review: bool = False


def _load_pil_image(source: Union[PIL.Image.Image, bytes, bytearray, str, Path, None]) -> PIL.Image.Image:
    """Loads an image from PIL.Image, raw bytes, or file path; raises ValueError on invalid input."""
    if source is None:
        raise ValueError("Input image is None")
    if isinstance(source, PIL.Image.Image):
        img = source
    elif isinstance(source, (bytes, bytearray)):
        if len(source) == 0:
            raise ValueError("Input image bytes are empty")
        img = PIL.Image.open(io.BytesIO(source))
    elif isinstance(source, (str, Path)):
        p = Path(source)
        if not p.exists():
            raise FileNotFoundError(f"Image file not found: {p}")
        img = PIL.Image.open(p)
    else:
        raise TypeError(f"Unsupported image source type: {type(source).__name__}")

    img.load()
    if img.width <= 0 or img.height <= 0:
        raise ValueError(f"Invalid image dimensions: {img.width}x{img.height}")
    return img


def assess_image_quality(
    source: Union[PIL.Image.Image, bytes, bytearray, str, Path, None],
    check_skew: bool = True,
) -> QualityAssessment:
    """Assesses image quality deterministically without fabricating OCR text.

    Returns a QualityAssessment with overall_status in {"GOOD", "FAIR", "POOR", "UNREADABLE"}.
    """
    try:
        img = _load_pil_image(source)
    except Exception as exc:
        return QualityAssessment(
            overall_status="UNREADABLE",
            warnings=[f"UNREADABLE_INPUT: {exc}"],
            metrics={"error": str(exc)},
            needs_human_review=True,
        )

    width, height = img.size
    gray_pil = img.convert("L")
    gray = np.asarray(gray_pil, dtype=np.uint8)

    brightness_mean = round(float(np.mean(gray)), 2)
    contrast_std = round(float(np.std(gray)), 2)
    laplacian_var = round(float(cv2.Laplacian(gray, cv2.CV_64F).var()), 2)

    # Foreground ratio relative to median background intensity
    bg_median = float(np.median(gray))
    fg_mask = np.abs(gray.astype(np.float32) - bg_median) > 25.0
    foreground_ratio = round(float(np.mean(fg_mask)), 5)

    # Border cropping/truncation check (2px strip along each edge)
    edge_ratios = {
        "top": float(np.mean(fg_mask[:2, :])),
        "bottom": float(np.mean(fg_mask[-2:, :])),
        "left": float(np.mean(fg_mask[:, :2])),
        "right": float(np.mean(fg_mask[:, -2:])),
    }
    max_border_fg_ratio = round(max(edge_ratios.values()), 4)
    cropped_edges = [edge for edge, ratio in edge_ratios.items() if ratio >= CROP_BORDER_FG_RATIO]

    skew_angle_deg = 0.0
    skew_confidence = 0.0
    if check_skew and min(width, height) >= CRITICAL_MIN_DIM_PX and foreground_ratio >= BLANK_FG_RATIO:
        try:
            skew_angle_deg, skew_confidence = estimate_skew_angle(img)
        except Exception:
            skew_angle_deg, skew_confidence = 0.0, 0.0

    metrics: Dict[str, Any] = {
        "width": width,
        "height": height,
        "laplacian_variance": laplacian_var,
        "brightness_mean": brightness_mean,
        "contrast_std": contrast_std,
        "foreground_ratio": foreground_ratio,
        "max_border_fg_ratio": max_border_fg_ratio,
        "cropped_edges": cropped_edges,
        "skew_angle_deg": round(float(skew_angle_deg), 2),
        "skew_confidence": round(float(skew_confidence), 2),
    }

    warnings: List[str] = []
    is_unreadable = False
    is_poor = False

    if width < CRITICAL_MIN_DIM_PX or height < CRITICAL_MIN_DIM_PX:
        warnings.append(f"UNREADABLE_RESOLUTION: {width}x{height}px is below minimum {CRITICAL_MIN_DIM_PX}px")
        is_unreadable = True
    elif width < MIN_READABLE_DIM_PX or height < MIN_READABLE_DIM_PX:
        warnings.append(f"LOW_RESOLUTION: {width}x{height}px is below recommended {MIN_READABLE_DIM_PX}px")
        is_poor = True

    if foreground_ratio < BLANK_FG_RATIO and contrast_std < CRITICAL_CONTRAST_STD:
        warnings.append("EMPTY_OR_BLANK_PAGE: no foreground content detected")
        is_unreadable = True

    if not is_unreadable:
        if laplacian_var < BLUR_POOR_VARIANCE:
            warnings.append(f"SEVERE_BLUR: sharpness variance {laplacian_var} < {BLUR_POOR_VARIANCE}")
            is_poor = True
        elif laplacian_var < BLUR_FAIR_VARIANCE:
            warnings.append(f"MODERATE_BLUR: sharpness variance {laplacian_var} < {BLUR_FAIR_VARIANCE}")

        if contrast_std < LOW_CONTRAST_STD:
            warnings.append(f"LOW_CONTRAST: grayscale std {contrast_std} < {LOW_CONTRAST_STD}")
            is_poor = True

        if brightness_mean < DARK_BRIGHTNESS_MEAN:
            warnings.append(f"TOO_DARK: mean brightness {brightness_mean} < {DARK_BRIGHTNESS_MEAN}")
            is_poor = True
        elif brightness_mean > WASHED_OUT_BRIGHTNESS_MEAN and foreground_ratio < 0.01:
            warnings.append(f"WASHED_OUT: mean brightness {brightness_mean} > {WASHED_OUT_BRIGHTNESS_MEAN}")
            is_poor = True

        if cropped_edges:
            warnings.append(f"POTENTIAL_CROPPING: foreground touches {', '.join(cropped_edges)} border(s)")

        if abs(skew_angle_deg) >= SKEW_HINT_MIN_DEG and skew_confidence >= SKEW_HINT_MIN_CONF:
            warnings.append(f"SKEW_DETECTED: estimated {skew_angle_deg:.1f} deg tilt")

    if is_unreadable:
        status: QualityStatus = "UNREADABLE"
    elif is_poor or len(warnings) >= 2:
        status = "POOR"
    elif len(warnings) == 1:
        status = "FAIR"
    else:
        status = "GOOD"

    return QualityAssessment(
        overall_status=status,
        warnings=warnings,
        metrics=metrics,
        needs_human_review=(status != "GOOD"),
    )


def assess_pdf_page_quality(page: Any, dpi: int = 150, check_skew: bool = True) -> QualityAssessment:
    """Renders a PyMuPDF page and assesses its visual quality."""
    try:
        pix = page.get_pixmap(dpi=dpi)
        img = PIL.Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
    except Exception as exc:
        return QualityAssessment(
            overall_status="UNREADABLE",
            warnings=[f"UNREADABLE_PAGE: {exc}"],
            metrics={"error": str(exc)},
            needs_human_review=True,
        )
    return assess_image_quality(img, check_skew=check_skew)
