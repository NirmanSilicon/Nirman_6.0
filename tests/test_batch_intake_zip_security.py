"""Security and isolation test suite for batch ZIP intake (docuready.ingest.batch_intake)."""

from __future__ import annotations

import io
import stat
import struct
import zipfile
from pathlib import Path

import pytest

from docuready.ingest.batch_intake import ZipSecurityError, safe_extract_zip


def _build_zip(path: Path, entries: list[tuple[str, bytes, int | None]], *, compress: bool = True) -> Path:
    compression = zipfile.ZIP_DEFLATED if compress else zipfile.ZIP_STORED
    with zipfile.ZipFile(path, "w", compression=compression) as zf:
        for name, data, ext_attr in entries:
            info = zipfile.ZipInfo(name)
            info.compress_type = compression
            if ext_attr is not None:
                info.external_attr = ext_attr
            zf.writestr(info, data)
    return path


def _build_spoofed_header_bomb_zip(path: Path, entry_name: str, real_payload: bytes, spoofed_size: int) -> Path:
    """Creates a valid DEFLATE ZIP whose local and central headers lie about uncompressed size."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(entry_name, real_payload)

    raw = bytearray(buf.getvalue())
    real_size_bytes = struct.pack("<I", len(real_payload))
    spoofed_bytes = struct.pack("<I", spoofed_size)

    # Local file header uncompressed size sits at offset +22 from PK\x03\x04.
    lfh_idx = raw.index(b"PK\x03\x04")
    assert raw[lfh_idx + 22 : lfh_idx + 26] == real_size_bytes
    raw[lfh_idx + 22 : lfh_idx + 26] = spoofed_bytes

    # Central directory header uncompressed size sits at offset +24 from PK\x01\x02.
    cdh_idx = raw.index(b"PK\x01\x02")
    assert raw[cdh_idx + 24 : cdh_idx + 28] == real_size_bytes
    raw[cdh_idx + 24 : cdh_idx + 28] = spoofed_bytes

    path.write_bytes(bytes(raw))
    return path


# ---------------------------------------------------------------------------
# 1. Valid ZIP intake
# ---------------------------------------------------------------------------


def test_valid_zip_intake_extracts_allowed_types_into_isolated_dir(tmp_path: Path) -> None:
    zip_path = _build_zip(
        tmp_path / "applicant_rahul.zip",
        [
            ("docs/", b"", (stat.S_IFDIR | 0o755) << 16),
            ("aadhaar.pdf", b"%PDF-1.4\naadhaar", None),
            ("docs/income_cert.PDF", b"%PDF-1.4\nincome", None),
            ("photo.png", b"\x89PNG\r\n\x1a\nphoto", None),
            ("passbook.jpg", b"\xff\xd8\xff\xe0passbook", None),
            ("marksheet.jpeg", b"\xff\xd8\xff\xe0marksheet", None),
        ],
    )
    dest_dir = tmp_path / "staging"

    extracted = safe_extract_zip(zip_path, dest_dir)

    assert len(extracted) == 5
    packet_roots = {p.relative_to(dest_dir.resolve()).parts[0] for p in extracted}
    assert len(packet_roots) == 1
    packet_subdir = dest_dir.resolve() / next(iter(packet_roots))
    assert packet_subdir.name.startswith("applicant_rahul_")

    by_name = {p.name: p.read_bytes() for p in extracted}
    assert by_name == {
        "aadhaar.pdf": b"%PDF-1.4\naadhaar",
        "income_cert.PDF": b"%PDF-1.4\nincome",
        "photo.png": b"\x89PNG\r\n\x1a\nphoto",
        "passbook.jpg": b"\xff\xd8\xff\xe0passbook",
        "marksheet.jpeg": b"\xff\xd8\xff\xe0marksheet",
    }


# ---------------------------------------------------------------------------
# 2. Path traversal protection
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "malicious_name",
    [
        "../../evil.pdf",
        "docs/../../../evil.pdf",
        "/etc/evil.pdf",
        r"\evil.pdf",
        r"\\server\share\evil.pdf",
        r"C:\evil.pdf",
        "C:/evil.pdf",
        "C:evil.pdf",
        r"..\..\evil.pdf",
        r"sub\..\..\evil.pdf",
        "../../evil_dir/",
    ],
)
def test_path_traversal_variants_are_rejected(tmp_path: Path, malicious_name: str) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "traversal.zip",
        [(malicious_name, b"%PDF-1.4\nevil", None)],
    )

    with pytest.raises(ZipSecurityError):
        safe_extract_zip(zip_path, dest_dir)

    assert not (tmp_path / "evil.pdf").exists()
    assert not (tmp_path.parent / "evil.pdf").exists()
    assert list(dest_dir.iterdir()) == []


def test_null_byte_in_zip_entry_name_is_rejected(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "null_byte.zip",
        [("evil.pdf", b"%PDF-1.4\nevil", None)],
    )

    orig_infolist = zipfile.ZipFile.infolist

    def _null_infolist(self: zipfile.ZipFile) -> list[zipfile.ZipInfo]:
        infos = orig_infolist(self)
        for info in infos:
            info.filename = "evil.pdf\x00.exe"
        return infos

    monkeypatch.setattr(zipfile.ZipFile, "infolist", _null_infolist)

    with pytest.raises(ZipSecurityError, match="Invalid ZIP entry path"):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


# ---------------------------------------------------------------------------
# 3. Symlink & special file rejection
# ---------------------------------------------------------------------------


def test_symlink_entry_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    symlink_attr = (stat.S_IFLNK | 0o777) << 16
    zip_path = _build_zip(
        tmp_path / "symlink.zip",
        [("aadhaar.pdf", b"/etc/passwd", symlink_attr)],
    )

    with pytest.raises(ZipSecurityError, match="[Ss]ymlink"):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


def test_fifo_special_entry_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    fifo_attr = (stat.S_IFIFO | 0o600) << 16
    zip_path = _build_zip(
        tmp_path / "fifo.zip",
        [("aadhaar.pdf", b"data", fifo_attr)],
    )

    with pytest.raises(ZipSecurityError):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


def test_windows_reparse_point_entry_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = tmp_path / "reparse.zip"
    with zipfile.ZipFile(zip_path, "w") as zf:
        info = zipfile.ZipInfo("aadhaar.pdf")
        info.create_system = 0
        info.external_attr = 0x0400  # FILE_ATTRIBUTE_REPARSE_POINT
        zf.writestr(info, b"%PDF-1.4\nreparse")

    with pytest.raises(ZipSecurityError):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


# ---------------------------------------------------------------------------
# 4. Decompression bomb & limit protection
# ---------------------------------------------------------------------------


def test_single_entry_exceeding_max_single_bytes_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    payload = b"%PDF-1.4\n" + (b"A" * 4096)
    zip_path = _build_zip(tmp_path / "single_bomb.zip", [("big.pdf", payload, None)])

    with pytest.raises(ZipSecurityError, match="max_single_bytes"):
        safe_extract_zip(zip_path, dest_dir, max_single_bytes=1024, max_total_bytes=8192)

    assert list(dest_dir.iterdir()) == []


def test_cumulative_size_exceeding_max_total_bytes_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    part = b"%PDF-1.4\n" + (b"B" * 800)
    zip_path = _build_zip(
        tmp_path / "total_bomb.zip",
        [
            ("doc1.pdf", part, None),
            ("doc2.pdf", part, None),
        ],
    )

    with pytest.raises(ZipSecurityError, match="max_total_bytes"):
        safe_extract_zip(zip_path, dest_dir, max_single_bytes=1024, max_total_bytes=1200)

    assert list(dest_dir.iterdir()) == []


def test_spoofed_header_decompression_bomb_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    real_payload = b"%PDF-1.4\n" + (b"Z" * 100_000)
    zip_path = _build_spoofed_header_bomb_zip(
        tmp_path / "spoofed_bomb.zip",
        "bomb.pdf",
        real_payload=real_payload,
        spoofed_size=16,
    )

    with pytest.raises(ZipSecurityError):
        safe_extract_zip(zip_path, dest_dir, max_single_bytes=4096, max_total_bytes=1024 * 1024)

    assert list(dest_dir.iterdir()) == []


def test_streaming_read_limit_rejects_oversized_stream_despite_small_header(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "stream_bomb.zip",
        [("bomb.pdf", b"%PDF-1.4\n1234567", None)],
    )

    orig_open = zipfile.ZipFile.open

    def _bomb_open(self: zipfile.ZipFile, name: zipfile.ZipInfo | str, mode: str = "r", pwd: bytes | None = None):
        if isinstance(name, zipfile.ZipInfo) and name.filename == "bomb.pdf":
            return io.BytesIO(b"%PDF-1.4\n" + (b"X" * 10_000))
        return orig_open(self, name, mode=mode, pwd=pwd)

    monkeypatch.setattr(zipfile.ZipFile, "open", _bomb_open)

    with pytest.raises(ZipSecurityError, match="max_single_bytes"):
        safe_extract_zip(zip_path, dest_dir, max_single_bytes=1024, max_total_bytes=1024 * 1024)

    assert list(dest_dir.iterdir()) == []


def test_max_files_limit_is_enforced(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "too_many.zip",
        [(f"doc_{i}.pdf", b"%PDF-1.4\nok", None) for i in range(4)],
    )

    with pytest.raises(ZipSecurityError, match="maximum allowed file count"):
        safe_extract_zip(zip_path, dest_dir, max_files=3)

    assert list(dest_dir.iterdir()) == []


# ---------------------------------------------------------------------------
# 5. Unsupported extensions, empty files & malformed archives
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "bad_filename",
    [
        "payload.exe",
        "exploit.js",
        "aadhaar.pdf.exe",
        "script.JS",
        "README",
        "archive.zip",
    ],
)
def test_unsupported_extensions_are_rejected_atomically(tmp_path: Path, bad_filename: str) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "bad_ext.zip",
        [
            ("aadhaar.pdf", b"%PDF-1.4\nvalid", None),
            (bad_filename, b"malicious content", None),
        ],
    )

    with pytest.raises(ZipSecurityError, match="[Uu]nsupported file extension"):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


def test_empty_file_inside_zip_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "empty_member.zip",
        [
            ("aadhaar.pdf", b"%PDF-1.4\nvalid", None),
            ("empty.pdf", b"", None),
        ],
    )

    with pytest.raises(ZipSecurityError, match="[Ee]mpty file"):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


def test_empty_zip_archive_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(tmp_path / "empty.zip", [])

    with pytest.raises(ZipSecurityError):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


def test_corrupted_zip_archive_is_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    corrupt_zip = tmp_path / "corrupt.zip"
    corrupt_zip.write_bytes(b"not a zip archive")

    with pytest.raises(ZipSecurityError, match="[Cc]orrupted"):
        safe_extract_zip(corrupt_zip, dest_dir)

    assert list(dest_dir.iterdir()) == []


def test_encrypted_zip_entry_is_rejected(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "encrypted.zip",
        [("aadhaar.pdf", b"%PDF-1.4\nsecret", None)],
    )

    orig_infolist = zipfile.ZipFile.infolist

    def _encrypted_infolist(self: zipfile.ZipFile) -> list[zipfile.ZipInfo]:
        infos = orig_infolist(self)
        for info in infos:
            info.flag_bits |= 0x1
        return infos

    monkeypatch.setattr(zipfile.ZipFile, "infolist", _encrypted_infolist)

    with pytest.raises(ZipSecurityError, match="[Ee]ncrypted"):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


def test_duplicate_entry_paths_are_rejected(tmp_path: Path) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "duplicate.zip",
        [
            ("aadhaar.pdf", b"%PDF-1.4\nfirst", None),
            ("aadhaar.pdf", b"%PDF-1.4\nsecond", None),
        ],
    )

    with pytest.raises(ZipSecurityError, match="[Dd]uplicate"):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


@pytest.mark.parametrize("reserved_name", ["CON.pdf", "NUL.png", "COM1.jpg", "sub/LPT1.jpeg"])
def test_windows_reserved_device_names_are_rejected(tmp_path: Path, reserved_name: str) -> None:
    dest_dir = tmp_path / "staging"
    zip_path = _build_zip(
        tmp_path / "reserved.zip",
        [(reserved_name, b"%PDF-1.4\nreserved", None)],
    )

    with pytest.raises(ZipSecurityError, match="[Rr]eserved"):
        safe_extract_zip(zip_path, dest_dir)

    assert list(dest_dir.iterdir()) == []


# ---------------------------------------------------------------------------
# 6. Packet isolation
# ---------------------------------------------------------------------------


def test_multiple_applicant_zips_are_isolated_in_separate_subdirectories(tmp_path: Path) -> None:
    dest_dir = tmp_path / "batch_staging"
    zip_a = _build_zip(
        tmp_path / "applicant_a.zip",
        [
            ("aadhaar.pdf", b"%PDF-1.4\napplicant_A_aadhaar", None),
            ("income_cert.pdf", b"%PDF-1.4\napplicant_A_income", None),
        ],
    )
    zip_b = _build_zip(
        tmp_path / "applicant_b.zip",
        [
            ("aadhaar.pdf", b"%PDF-1.4\napplicant_B_aadhaar", None),
            ("income_cert.pdf", b"%PDF-1.4\napplicant_B_income", None),
        ],
    )

    paths_a = safe_extract_zip(zip_a, dest_dir)
    paths_b = safe_extract_zip(zip_b, dest_dir)

    dir_a = paths_a[0].parent
    dir_b = paths_b[0].parent
    assert dir_a != dir_b
    assert dir_a.parent == dest_dir.resolve()
    assert dir_b.parent == dest_dir.resolve()

    assert (dir_a / "aadhaar.pdf").read_bytes() == b"%PDF-1.4\napplicant_A_aadhaar"
    assert (dir_b / "aadhaar.pdf").read_bytes() == b"%PDF-1.4\napplicant_B_aadhaar"


def test_identical_zip_extracted_twice_remains_isolated(tmp_path: Path) -> None:
    dest_dir = tmp_path / "batch_staging"
    zip_path = _build_zip(
        tmp_path / "packet.zip",
        [("aadhaar.pdf", b"%PDF-1.4\nsame_content", None)],
    )

    first = safe_extract_zip(zip_path, dest_dir)
    second = safe_extract_zip(zip_path, dest_dir)

    assert len(first) == 1 and len(second) == 1
    assert first[0].parent != second[0].parent
    assert first[0].exists() and second[0].exists()
