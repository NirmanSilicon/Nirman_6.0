"""Tests for Workstream A: Core Document Intelligence (quality assessment & OCR confidence/uncertainty)."""

import PIL.Image
import PIL.ImageDraw

from docuready.ingest.quality_assessor import QualityAssessment, assess_image_quality
from docuready.ingest.extractor import compute_field_ocr_confidence, assess_field_uncertainty


def _make_text_like_image(width: int = 800, height: int = 600) -> PIL.Image.Image:
    img = PIL.Image.new("L", (width, height), color=250)
    draw = PIL.ImageDraw.Draw(img)
    for y in range(100, 450, 40):
        draw.rectangle([100, y, 700, y + 12], fill=20)
    return img


def test_assess_image_quality_good_document():
    img = _make_text_like_image()
    res = assess_image_quality(img, check_skew=False)
    assert isinstance(res, QualityAssessment)
    assert res.overall_status in ("GOOD", "FAIR")
    assert res.metrics["width"] == 800
    assert res.metrics["height"] == 600


def test_assess_image_quality_blank_page_flagged_for_review():
    blank = PIL.Image.new("L", (800, 600), color=255)
    res = assess_image_quality(blank, check_skew=False)
    assert res.overall_status in ("POOR", "UNREADABLE")
    assert res.needs_human_review is True
    assert any("BLANK" in w or "CONTRAST" in w for w in res.warnings)


def test_assess_image_quality_low_resolution_flagged():
    tiny = _make_text_like_image(120, 100)
    res = assess_image_quality(tiny, check_skew=False)
    assert res.overall_status in ("POOR", "UNREADABLE")
    assert res.needs_human_review is True
    assert any("RESOLUTION" in w for w in res.warnings)


def test_assess_image_quality_corrupted_bytes_unreadable():
    res = assess_image_quality(b"not-a-valid-image", check_skew=False)
    assert res.overall_status == "UNREADABLE"
    assert res.needs_human_review is True
    assert any("UNREADABLE_INPUT" in w for w in res.warnings)


def test_assess_image_quality_empty_bytes_unreadable():
    res = assess_image_quality(b"", check_skew=False)
    assert res.overall_status == "UNREADABLE"
    assert res.needs_human_review is True


def test_compute_field_ocr_confidence_and_uncertainty():
    assert compute_field_ocr_confidence([90.0, 80.0]) == 0.85
    assert compute_field_ocr_confidence([0.9, 0.7]) == 0.8
    assert compute_field_ocr_confidence([]) == 0.0

    uncertain, reason = assess_field_uncertainty("applicant_name", "sample", ocr_confidence=0.40)
    assert uncertain is True
    assert reason is not None

    certain, reason2 = assess_field_uncertainty("applicant_name", "sample", ocr_confidence=0.92)
    assert certain is False
    assert reason2 is None
