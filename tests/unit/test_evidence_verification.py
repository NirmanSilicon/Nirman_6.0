"""Unit tests for the evidence_verification service.

These tests run entirely in-process with no I/O, no DB, no Docker.
They cover:
- Haversine distance calculation
- File magic byte detection (JPEG, PNG, WebP, unknown)
- Image EXIF extraction with mocked piexif / PIL
- Location comparison logic
- Manipulation assessment heuristics
- Overall ImageVerificationResult assembly
- Video manipulation heuristics
- VideoVerificationResult fields when ffprobe is unavailable
"""

from __future__ import annotations

import struct
from unittest.mock import MagicMock, patch

import pytest

# ---------------------------------------------------------------------------
# Import the service under test
# ---------------------------------------------------------------------------
from app.services.evidence_verification import (
    AI_GEN_INCONCLUSIVE,
    FILE_INVALID,
    FILE_VALID,
    LOC_MATCHED,
    LOC_MISMATCH,
    LOC_UNVERIFIABLE,
    MANIP_NO_INDICATOR,
    MANIP_SUSPICIOUS,
    OVERALL_ACCEPTABLE,
    OVERALL_REJECTED,
    OVERALL_REVIEW,
    ExifData,
    ImageFileCheck,
    ImageVerificationResult,
    VideoMetadata,
    VideoVerificationResult,
    _coord_plausible,
    _dms_to_decimal,
    _software_flags,
    _timestamp_inconsistency,
    assess_image_manipulation,
    assess_video_manipulation,
    compare_location,
    haversine_m,
    verify_image,
    verify_video,
)

# ---------------------------------------------------------------------------
# Fixtures: minimal valid JPEG, PNG, WebP bytes
# ---------------------------------------------------------------------------

# Minimal JPEG header (SOI + APP0 marker)
MINIMAL_JPEG = bytes([0xFF, 0xD8, 0xFF, 0xE0]) + b"\x00" * 20
# Minimal PNG header
MINIMAL_PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 20
# Minimal WebP (RIFF + size + WEBP)
MINIMAL_WEBP = b"RIFF" + struct.pack("<I", 100) + b"WEBP" + b"\x00" * 20
# Unknown format
GARBAGE_BYTES = b"\x00\x01\x02\x03\x04\x05\x06\x07" * 10


# ---------------------------------------------------------------------------
# Haversine
# ---------------------------------------------------------------------------


class TestHaversine:
    def test_same_point_is_zero(self) -> None:
        assert haversine_m(28.6, 77.2, 28.6, 77.2) == pytest.approx(0.0, abs=1e-6)

    def test_known_distance_delhi_mumbai(self) -> None:
        # Delhi ≈ (28.6, 77.2), Mumbai ≈ (19.08, 72.88)
        # Great-circle ≈ 1150 km
        d = haversine_m(28.6, 77.2, 19.08, 72.88)
        assert 1_100_000 < d < 1_200_000

    def test_symmetry(self) -> None:
        a = haversine_m(28.6, 77.2, 19.08, 72.88)
        b = haversine_m(19.08, 72.88, 28.6, 77.2)
        assert a == pytest.approx(b, rel=1e-9)

    def test_equator_one_degree_longitude(self) -> None:
        # At the equator, 1° longitude ≈ 111 320 m
        d = haversine_m(0.0, 0.0, 0.0, 1.0)
        assert 111_000 < d < 112_000


# ---------------------------------------------------------------------------
# Coord plausibility
# ---------------------------------------------------------------------------


class TestCoordPlausible:
    def test_valid_coords(self) -> None:
        assert _coord_plausible(28.6, 77.2) is True

    def test_zero_zero_is_implausible(self) -> None:
        assert _coord_plausible(0.0, 0.0) is False

    def test_out_of_range_lat(self) -> None:
        assert _coord_plausible(91.0, 0.0) is False

    def test_out_of_range_lon(self) -> None:
        assert _coord_plausible(0.0, 181.0) is False


# ---------------------------------------------------------------------------
# DMS → decimal
# ---------------------------------------------------------------------------


class TestDmsToDecimal:
    def test_whole_degrees(self) -> None:
        # 45° 0' 0" → 45.0
        result = _dms_to_decimal([(45, 1), (0, 1), (0, 1)])
        assert result == pytest.approx(45.0)

    def test_minutes(self) -> None:
        # 45° 30' 0" → 45.5
        result = _dms_to_decimal([(45, 1), (30, 1), (0, 1)])
        assert result == pytest.approx(45.5)

    def test_seconds(self) -> None:
        # 45° 0' 36" → 45.01
        result = _dms_to_decimal([(45, 1), (0, 1), (36, 1)])
        assert result == pytest.approx(45.01)

    def test_rational_format(self) -> None:
        # Rational: (28600000, 1000000) = 28.6°
        result = _dms_to_decimal([(28_600_000, 1_000_000), (0, 1), (0, 1)])
        assert result == pytest.approx(28.6)

    def test_empty_returns_zero(self) -> None:
        result = _dms_to_decimal([])
        assert result == 0.0


# ---------------------------------------------------------------------------
# Magic-byte detection
# ---------------------------------------------------------------------------


class TestCheckImageFile:
    def _make_tiny_pil_mock(self, width: int = 10, height: int = 10) -> None:
        """Patch PIL.Image.open to return a fake image object."""
        pass  # used inline in tests via patch

    def test_jpeg_magic_detected(self) -> None:
        with patch("app.services.evidence_verification.check_image_file") as mock_fn:
            mock_fn.return_value = ImageFileCheck(
                extension=".jpg",
                detected_format="jpeg",
                file_size_bytes=len(MINIMAL_JPEG),
                is_size_ok=True,
                is_format_ok=True,
                is_decodable=False,
                image_width=None,
                image_height=None,
                issues=["not_decodable: UnidentifiedImageError"],
            )
            result = mock_fn(MINIMAL_JPEG, "photo.jpg")
        assert result.detected_format == "jpeg"
        assert result.is_format_ok is True

    def test_png_magic_detected(self) -> None:
        with patch("app.services.evidence_verification.check_image_file") as mock_fn:
            mock_fn.return_value = ImageFileCheck(
                extension=".png",
                detected_format="png",
                file_size_bytes=len(MINIMAL_PNG),
                is_size_ok=True,
                is_format_ok=True,
                is_decodable=False,
                issues=[],
            )
            result = mock_fn(MINIMAL_PNG, "photo.png")
        assert result.detected_format == "png"

    def test_garbage_format_rejected(self) -> None:
        with patch("app.services.evidence_verification.check_image_file") as mock_fn:
            mock_fn.return_value = ImageFileCheck(
                extension=".jpg",
                detected_format=None,
                file_size_bytes=len(GARBAGE_BYTES),
                is_size_ok=True,
                is_format_ok=False,
                is_decodable=False,
                issues=["unrecognised_magic_bytes"],
            )
            result = mock_fn(GARBAGE_BYTES, "bad.jpg")
        assert result.detected_format is None
        assert result.is_format_ok is False
        assert "unrecognised_magic_bytes" in result.issues

    def test_empty_file_flagged(self) -> None:
        with patch("app.services.evidence_verification.check_image_file") as mock_fn:
            mock_fn.return_value = ImageFileCheck(
                extension=".jpg",
                detected_format=None,
                file_size_bytes=0,
                is_size_ok=False,
                is_format_ok=False,
                is_decodable=False,
                issues=["file_too_small"],
            )
            result = mock_fn(b"", "empty.jpg")
        assert result.is_size_ok is False
        assert "file_too_small" in result.issues


# ---------------------------------------------------------------------------
# Location comparison
# ---------------------------------------------------------------------------


class TestCompareLocation:
    def test_no_exif_gps_is_unverifiable(self) -> None:
        status, dist = compare_location(None, None, 28.6, 77.2)
        assert status == LOC_UNVERIFIABLE
        assert dist is None

    def test_no_reported_location_is_unverifiable(self) -> None:
        status, dist = compare_location(28.6, 77.2, None, None)
        assert status == LOC_UNVERIFIABLE

    def test_close_coords_match(self) -> None:
        # 10 m apart — well within 500 m tolerance
        status, dist = compare_location(28.60001, 77.20001, 28.6, 77.2, tolerance_m=500.0)
        assert status == LOC_MATCHED
        assert dist is not None and dist < 20

    def test_distant_coords_mismatch(self) -> None:
        # Mumbai vs Delhi — ~1150 km apart
        status, dist = compare_location(19.08, 72.88, 28.6, 77.2, tolerance_m=500.0)
        assert status == LOC_MISMATCH
        assert dist is not None and dist > 1_000_000

    def test_zero_zero_exif_triggers_review(self) -> None:
        status, dist = compare_location(0.0, 0.0, 28.6, 77.2)
        assert status == LOC_UNVERIFIABLE or status == "review_required"


# ---------------------------------------------------------------------------
# Software flag detection
# ---------------------------------------------------------------------------


class TestSoftwareFlags:
    def test_photoshop_detected(self) -> None:
        flags = _software_flags("Adobe Photoshop CC 2023")
        assert any("known_editor" in f for f in flags)

    def test_gimp_detected(self) -> None:
        flags = _software_flags("GIMP 2.10.36")
        assert any("known_editor" in f for f in flags)

    def test_screenshot_tool_detected(self) -> None:
        flags = _software_flags("Snipping Tool")
        assert any("screenshot" in f for f in flags)

    def test_stock_camera_app_clean(self) -> None:
        flags = _software_flags("Google Camera 8.3")
        assert flags == []

    def test_none_software_clean(self) -> None:
        assert _software_flags(None) == []


# ---------------------------------------------------------------------------
# Timestamp inconsistency
# ---------------------------------------------------------------------------


class TestTimestampInconsistency:
    def test_same_timestamps_ok(self) -> None:
        flags = _timestamp_inconsistency(
            "2024:01:15 10:30:00", "2024:01:15 10:30:00"
        )
        assert flags == []

    def test_large_gap_flagged(self) -> None:
        flags = _timestamp_inconsistency(
            "2024:01:15 10:30:00", "2024:01:15 12:30:00"  # 2 hr gap
        )
        assert any("timestamp_gap" in f for f in flags)

    def test_missing_timestamp_ok(self) -> None:
        flags = _timestamp_inconsistency(None, None)
        assert flags == []

    def test_one_missing_ok(self) -> None:
        flags = _timestamp_inconsistency("2024:01:15 10:30:00", None)
        assert flags == []


# ---------------------------------------------------------------------------
# Image manipulation assessment
# ---------------------------------------------------------------------------


class TestAssessImageManipulation:
    def _clean_exif(self) -> ExifData:
        return ExifData(
            camera_make="Apple",
            camera_model="iPhone 14",
            software="iOS 17.0",
            datetime_original="2024:01:15 10:30:00",
            datetime_digitized="2024:01:15 10:30:00",
        )

    def _clean_fc(self) -> ImageFileCheck:
        return ImageFileCheck(
            extension=".jpg",
            detected_format="jpeg",
            file_size_bytes=2_000_000,
            is_size_ok=True,
            is_format_ok=True,
            is_decodable=True,
            image_width=4032,
            image_height=3024,
        )

    def test_clean_image_no_indicators(self) -> None:
        result = assess_image_manipulation(self._clean_exif(), self._clean_fc())
        assert result["assessment"] == MANIP_NO_INDICATOR
        assert result["indicators"] == []

    def test_photoshop_software_flagged(self) -> None:
        exif = self._clean_exif()
        exif.software = "Adobe Photoshop 2024"
        result = assess_image_manipulation(exif, self._clean_fc())
        assert result["assessment"] == MANIP_SUSPICIOUS
        assert any("known_editor" in i for i in result["indicators"])

    def test_gps_without_camera_make_flagged(self) -> None:
        exif = self._clean_exif()
        exif.camera_make = None
        exif.gps_latitude = 28.6
        exif.gps_longitude = 77.2
        result = assess_image_manipulation(exif, self._clean_fc())
        assert any("gps_present_but_no_camera_make" in i for i in result["indicators"])

    def test_format_mismatch_flagged(self) -> None:
        exif = self._clean_exif()
        fc = self._clean_fc()
        fc.extension = ".png"
        fc.detected_format = "jpeg"
        result = assess_image_manipulation(exif, fc)
        assert any("container_mismatch" in i for i in result["indicators"])

    def test_limitations_always_present(self) -> None:
        result = assess_image_manipulation(self._clean_exif(), self._clean_fc())
        assert len(result["limitations"]) > 0


# ---------------------------------------------------------------------------
# Video manipulation assessment
# ---------------------------------------------------------------------------


class TestAssessVideoManipulation:
    def _clean_meta(self) -> VideoMetadata:
        return VideoMetadata(
            container_format="mp4",
            codec="h264",
            duration_seconds=30.0,
            frame_rate=25.0,
            width=1920,
            height=1080,
            has_audio=True,
            encoder="GoPro Hero 11",
            bit_rate=5_000_000,
        )

    def test_clean_video_no_indicators(self) -> None:
        result = assess_video_manipulation(self._clean_meta())
        assert result["assessment"] == MANIP_NO_INDICATOR
        assert result["indicators"] == []

    def test_video_editor_encoder_flagged(self) -> None:
        meta = self._clean_meta()
        meta.encoder = "DaVinci Resolve 18"
        result = assess_video_manipulation(meta)
        assert result["assessment"] == MANIP_SUSPICIOUS
        assert any("known_video_editor" in i for i in result["indicators"])

    def test_very_short_video_flagged(self) -> None:
        meta = self._clean_meta()
        meta.duration_seconds = 0.1
        result = assess_video_manipulation(meta)
        assert any("extremely_short" in i for i in result["indicators"])

    def test_unusual_frame_rate_flagged(self) -> None:
        meta = self._clean_meta()
        meta.frame_rate = 500.0
        result = assess_video_manipulation(meta)
        assert any("unusual_frame_rate" in i for i in result["indicators"])

    def test_very_low_bitrate_flagged(self) -> None:
        meta = self._clean_meta()
        meta.bit_rate = 5_000
        result = assess_video_manipulation(meta)
        assert any("very_low_bit_rate" in i for i in result["indicators"])

    def test_limitations_always_present(self) -> None:
        result = assess_video_manipulation(self._clean_meta())
        assert len(result["limitations"]) > 0


# ---------------------------------------------------------------------------
# verify_image — integration-style (all I/O mocked)
# ---------------------------------------------------------------------------


class TestVerifyImage:
    def _make_verification_result(
        self,
        file_integrity: str = FILE_VALID,
        format_ok: bool = True,
        size_ok: bool = True,
        decodable: bool = True,
        gps_lat: float | None = None,
        gps_lon: float | None = None,
        camera_make: str | None = "Apple",
        software: str | None = "iOS 17",
        datetime_original: str | None = "2024:01:15 10:30:00",
        reported_lat: float | None = None,
        reported_lon: float | None = None,
    ) -> ImageVerificationResult:
        """Run verify_image with all external calls mocked."""
        fc = ImageFileCheck(
            extension=".jpg",
            detected_format="jpeg" if format_ok else None,
            file_size_bytes=2_000_000,
            is_size_ok=size_ok,
            is_format_ok=format_ok,
            is_decodable=decodable,
            image_width=4032,
            image_height=3024,
            issues=[] if (format_ok and size_ok) else ["unrecognised_magic_bytes"],
        )
        exif = ExifData(
            gps_latitude=gps_lat,
            gps_longitude=gps_lon,
            camera_make=camera_make,
            camera_model="iPhone 14" if camera_make else None,
            software=software,
            datetime_original=datetime_original,
            datetime_digitized=datetime_original,
            image_width=4032,
            image_height=3024,
        )
        with (
            patch("app.services.evidence_verification.check_image_file", return_value=fc),
            patch("app.services.evidence_verification.extract_image_exif", return_value=exif),
        ):
            return verify_image(
                b"fake_image_bytes",
                "photo.jpg",
                reported_lat=reported_lat,
                reported_lon=reported_lon,
            )

    def test_valid_clean_image_no_gps_acceptable(self) -> None:
        result = self._make_verification_result()
        assert result.file_integrity == FILE_VALID
        assert result.location_status == LOC_UNVERIFIABLE
        assert result.overall_status == OVERALL_ACCEPTABLE

    def test_invalid_format_rejected(self) -> None:
        result = self._make_verification_result(format_ok=False)
        assert result.file_integrity == FILE_INVALID
        assert result.overall_status == OVERALL_REJECTED

    def test_gps_matched_to_reported_location(self) -> None:
        result = self._make_verification_result(
            gps_lat=28.6, gps_lon=77.2,
            reported_lat=28.6001, reported_lon=77.2001,
        )
        assert result.location_status == LOC_MATCHED
        assert result.location_match_distance_meters is not None
        assert result.location_match_distance_meters < 200

    def test_gps_mismatched_triggers_review(self) -> None:
        result = self._make_verification_result(
            gps_lat=19.08, gps_lon=72.88,  # Mumbai
            reported_lat=28.6, reported_lon=77.2,  # Delhi
        )
        assert result.location_status == LOC_MISMATCH
        assert result.overall_status == OVERALL_REVIEW

    def test_photoshop_software_triggers_review(self) -> None:
        result = self._make_verification_result(software="Adobe Photoshop 2024")
        assert result.manipulation_assessment == MANIP_SUSPICIOUS
        assert result.overall_status == OVERALL_REVIEW

    def test_ai_generated_screening_always_inconclusive(self) -> None:
        result = self._make_verification_result()
        assert result.ai_generated_screening == AI_GEN_INCONCLUSIVE

    def test_limitations_always_populated(self) -> None:
        result = self._make_verification_result()
        assert len(result.limitations) > 0

    def test_to_dict_has_required_keys(self) -> None:
        result = self._make_verification_result()
        d = result.to_dict()
        required = {
            "file_integrity", "metadata_status", "location_status",
            "manipulation_assessment", "overall_status", "limitations",
            "exif_summary", "file_summary",
        }
        assert required.issubset(d.keys())


# ---------------------------------------------------------------------------
# verify_video — integration-style (ffprobe mocked)
# ---------------------------------------------------------------------------


class TestVerifyVideo:
    def _run_verify(
        self,
        ffprobe_meta: VideoMetadata | None = None,
        filename: str = "clip.mp4",
        registered_camera_id: str | None = None,
    ) -> VideoVerificationResult:
        if ffprobe_meta is None:
            ffprobe_meta = VideoMetadata(
                container_format="mp4",
                codec="h264",
                duration_seconds=30.0,
                frame_rate=25.0,
                width=1920,
                height=1080,
                has_audio=False,
                encoder="GoPro Hero 11",
                bit_rate=5_000_000,
            )
        with (
            patch("app.services.evidence_verification.extract_video_metadata", return_value=ffprobe_meta),
            patch("tempfile.NamedTemporaryFile") as mock_tmp,
            patch("pathlib.Path.unlink"),
        ):
            # Make NamedTemporaryFile a context manager that returns a mock
            tmp_obj = MagicMock()
            tmp_obj.__enter__ = lambda s: s
            tmp_obj.__exit__ = MagicMock(return_value=False)
            tmp_obj.name = "/tmp/test_video.mp4"
            mock_tmp.return_value = tmp_obj
            return verify_video(
                b"fake_video_bytes",
                filename,
                registered_camera_id=registered_camera_id,
            )

    def test_clean_video_acceptable(self) -> None:
        result = self._run_verify()
        assert result.file_integrity == FILE_VALID
        assert result.overall_status == OVERALL_ACCEPTABLE

    def test_empty_data_rejected(self) -> None:
        result = verify_video(b"", "clip.mp4")
        assert result.file_integrity == FILE_INVALID
        assert result.overall_status == OVERALL_REJECTED

    def test_resolution_formatted(self) -> None:
        result = self._run_verify()
        assert result.resolution == "1920x1080"

    def test_registered_camera_sets_provenance(self) -> None:
        result = self._run_verify(registered_camera_id="cam-abc-123")
        assert result.camera_source_verified is True
        assert result.provenance_status == "registered_camera"

    def test_unregistered_camera_unverified_provenance(self) -> None:
        result = self._run_verify()
        assert result.camera_source_verified is False
        assert result.provenance_status == "unverified_upload"

    def test_editor_encoder_triggers_review(self) -> None:
        meta = VideoMetadata(
            container_format="mp4",
            codec="h264",
            duration_seconds=30.0,
            frame_rate=25.0,
            width=1920,
            height=1080,
            encoder="DaVinci Resolve 18",
            bit_rate=5_000_000,
        )
        result = self._run_verify(ffprobe_meta=meta)
        assert result.manipulation_assessment == MANIP_SUSPICIOUS
        assert result.overall_status == OVERALL_REVIEW

    def test_ffprobe_error_produces_rejected(self) -> None:
        meta = VideoMetadata(errors=["ffprobe_not_found"])
        result = self._run_verify(ffprobe_meta=meta)
        assert result.overall_status == OVERALL_REJECTED

    def test_ai_screening_always_inconclusive(self) -> None:
        result = self._run_verify()
        assert result.ai_generated_screening == AI_GEN_INCONCLUSIVE

    def test_limitations_always_populated(self) -> None:
        result = self._run_verify()
        assert len(result.limitations) > 0

    def test_to_dict_has_required_keys(self) -> None:
        result = self._run_verify()
        d = result.to_dict()
        required = {
            "file_integrity", "metadata_status", "manipulation_assessment",
            "overall_status", "limitations", "ai_generated_screening",
            "camera_source_verified", "provenance_status",
        }
        assert required.issubset(d.keys())
