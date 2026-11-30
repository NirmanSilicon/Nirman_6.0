"""Secure batch ZIP intake for applicant document packets.

Provides defensive ZIP extraction that isolates each applicant packet into its
own subdirectory and enforces strict protections against Zip Slip path
traversal, symlink extraction, decompression bombs, unsupported file types,
and empty files.
"""

from __future__ import annotations

import ntpath
import re
import shutil
import stat
import uuid
import zipfile
import zlib
from pathlib import Path

ALLOWED_EXTENSIONS: frozenset[str] = frozenset({".pdf", ".png", ".jpg", ".jpeg"})

_CHUNK_SIZE: int = 64 * 1024
_WINDOWS_RESERVED_NAMES: frozenset[str] = frozenset(
    {
        "CON",
        "PRN",
        "AUX",
        "NUL",
        *(f"COM{i}" for i in range(1, 10)),
        *(f"LPT{i}" for i in range(1, 10)),
    }
)


class ZipSecurityError(ValueError):
    """Raised when a ZIP archive violates safety, size, path, or type rules."""


def _sanitize_packet_name(stem: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", stem).strip("._-")
    if not cleaned:
        return "packet"
    return cleaned[:64]


def _create_isolated_packet_dir(dest_root: Path, zip_path: Path) -> Path:
    packet_slug = _sanitize_packet_name(zip_path.stem)
    packet_dir_name = f"{packet_slug}_{uuid.uuid4().hex[:8]}"
    packet_dir = (dest_root / packet_dir_name).resolve()
    if packet_dir.parent != dest_root or not packet_dir.is_relative_to(dest_root):
        raise ZipSecurityError("Failed to create an isolated packet directory.")
    packet_dir.mkdir(parents=True, exist_ok=False)
    return packet_dir


def _is_symlink_or_special_entry(info: zipfile.ZipInfo) -> bool:
    unix_mode = info.external_attr >> 16
    if stat.S_ISLNK(unix_mode):
        return True
    file_type = stat.S_IFMT(unix_mode)
    if file_type != 0 and file_type not in (stat.S_IFREG, stat.S_IFDIR):
        return True
    # Windows FILE_ATTRIBUTE_REPARSE_POINT (0x0400) when created on DOS/NTFS systems.
    if info.create_system in (0, 10, 11, 14) and (info.external_attr & 0x0400) != 0:
        return True
    return False


def _validate_and_resolve_entry_path(
    raw_name: str,
    packet_dir: Path,
    dest_root: Path,
    *,
    is_dir: bool,
) -> Path:
    if not raw_name or "\x00" in raw_name:
        raise ZipSecurityError(f"Invalid ZIP entry path: {raw_name!r}")

    if raw_name.startswith(("/", "\\")):
        raise ZipSecurityError(f"Absolute or UNC path is not allowed: {raw_name!r}")

    if re.match(r"^[A-Za-z]:", raw_name) or ntpath.splitdrive(raw_name)[0]:
        raise ZipSecurityError(f"Drive letter path is not allowed: {raw_name!r}")

    if not is_dir and raw_name.endswith(("/", "\\")):
        raise ZipSecurityError(f"File entry cannot end with a path separator: {raw_name!r}")

    trimmed = raw_name.rstrip("/\\") if is_dir else raw_name
    if not trimmed:
        raise ZipSecurityError(f"Empty ZIP entry path: {raw_name!r}")

    raw_parts = re.split(r"[\\/]+", trimmed)
    clean_parts: list[str] = []
    for part in raw_parts:
        if part == "":
            raise ZipSecurityError(f"Malformed path segment in ZIP entry: {raw_name!r}")
        if part == "..":
            raise ZipSecurityError(f"Path traversal ('..') is not allowed: {raw_name!r}")
        if part == ".":
            continue
        if part != part.rstrip(" ."):
            raise ZipSecurityError(f"Trailing dot or space in path segment: {raw_name!r}")
        base_name = part.split(".", 1)[0].upper()
        if base_name in _WINDOWS_RESERVED_NAMES:
            raise ZipSecurityError(f"Reserved filename is not allowed: {raw_name!r}")
        clean_parts.append(part)

    if not clean_parts:
        if is_dir:
            return packet_dir
        raise ZipSecurityError(f"ZIP entry resolves to no filename: {raw_name!r}")

    candidate = packet_dir.joinpath(*clean_parts)

    # Ensure no existing ancestor within packet_dir is a symlink before resolving.
    cursor = packet_dir
    for part in clean_parts[:-1]:
        cursor = cursor / part
        if cursor.exists() and cursor.is_symlink():
            raise ZipSecurityError(f"Symlink parent directory encountered: {raw_name!r}")

    resolved = candidate.resolve()
    if resolved == packet_dir or not resolved.is_relative_to(packet_dir):
        raise ZipSecurityError(f"Entry escapes isolated packet directory: {raw_name!r}")
    if not resolved.is_relative_to(dest_root):
        raise ZipSecurityError(f"Entry escapes destination directory: {raw_name!r}")

    if not is_dir and resolved.suffix.lower() not in ALLOWED_EXTENSIONS:
        raise ZipSecurityError(
            f"Unsupported file extension '{resolved.suffix}' in {raw_name!r}. "
            f"Allowed: {sorted(ALLOWED_EXTENSIONS)}"
        )

    return resolved


def safe_extract_zip(
    zip_path: Path,
    dest_dir: Path,
    max_files: int = 20,
    max_total_bytes: int = 100 * 1024 * 1024,
    max_single_bytes: int = 50 * 1024 * 1024,
) -> list[Path]:
    """Safely extract an applicant ZIP packet into an isolated subdirectory.

    Args:
        zip_path: Path to the source ZIP archive.
        dest_dir: Base directory under which an isolated packet subdirectory is created.
        max_files: Maximum number of file entries permitted in the archive.
        max_total_bytes: Maximum cumulative uncompressed bytes across all entries.
        max_single_bytes: Maximum uncompressed bytes permitted for any single entry.

    Returns:
        Sorted list of extracted file paths inside the isolated packet subdirectory.

    Raises:
        FileNotFoundError: If ``zip_path`` does not exist or is not a regular file.
        ValueError: If size/count limits are non-positive.
        ZipSecurityError: If any security, format, size, extension, or empty-file
            check fails. Partial extractions are cleaned up before raising.
    """
    if max_files <= 0 or max_total_bytes <= 0 or max_single_bytes <= 0:
        raise ValueError("max_files, max_total_bytes, and max_single_bytes must be positive.")

    src_zip = Path(zip_path)
    if not src_zip.is_file():
        raise FileNotFoundError(f"ZIP archive not found: {src_zip}")

    dest_path = Path(dest_dir)
    if dest_path.exists() and not dest_path.is_dir():
        raise ZipSecurityError(f"Destination path is not a directory: {dest_path}")
    dest_path.mkdir(parents=True, exist_ok=True)
    dest_root = dest_path.resolve()

    packet_dir = _create_isolated_packet_dir(dest_root, src_zip)
    extracted_paths: list[Path] = []
    seen_targets: set[Path] = set()

    try:
        try:
            zf_ctx = zipfile.ZipFile(src_zip, "r")
        except zipfile.BadZipFile as exc:
            raise ZipSecurityError(f"Invalid or corrupted ZIP archive: {src_zip.name}") from exc

        with zf_ctx as zf:
            infos = zf.infolist()
            max_entries = max(max_files * 10, 1000)
            if len(infos) > max_entries:
                raise ZipSecurityError(
                    f"Archive contains too many entries ({len(infos)} > {max_entries})."
                )

            file_count = 0
            declared_total_bytes = 0
            actual_total_bytes = 0

            for info in infos:
                if _is_symlink_or_special_entry(info):
                    raise ZipSecurityError(
                        f"Symlink or special file entry is not allowed: {info.filename!r}"
                    )

                if info.flag_bits & 0x1:
                    raise ZipSecurityError(
                        f"Encrypted ZIP entries are not supported: {info.filename!r}"
                    )

                is_dir = info.is_dir()
                target_path = _validate_and_resolve_entry_path(
                    info.filename,
                    packet_dir,
                    dest_root,
                    is_dir=is_dir,
                )

                if is_dir:
                    if target_path != packet_dir:
                        target_path.mkdir(parents=True, exist_ok=True)
                    continue

                file_count += 1
                if file_count > max_files:
                    raise ZipSecurityError(
                        f"ZIP exceeds maximum allowed file count ({max_files})."
                    )

                if info.file_size < 0:
                    raise ZipSecurityError(f"Invalid negative file size: {info.filename!r}")
                if info.file_size == 0:
                    raise ZipSecurityError(f"Empty file is not allowed: {info.filename!r}")
                if info.file_size > max_single_bytes:
                    raise ZipSecurityError(
                        f"Entry {info.filename!r} exceeds max_single_bytes ({max_single_bytes})."
                    )

                declared_total_bytes += info.file_size
                if declared_total_bytes > max_total_bytes:
                    raise ZipSecurityError(
                        f"ZIP exceeds max_total_bytes ({max_total_bytes})."
                    )

                if target_path in seen_targets or target_path.exists():
                    raise ZipSecurityError(
                        f"Duplicate target path in ZIP archive: {info.filename!r}"
                    )
                seen_targets.add(target_path)

                target_path.parent.mkdir(parents=True, exist_ok=True)

                entry_bytes = 0
                try:
                    with zf.open(info, "r") as member_stream, target_path.open("wb") as out_file:
                        while True:
                            remaining_single = max_single_bytes - entry_bytes
                            remaining_total = max_total_bytes - actual_total_bytes
                            read_limit = min(_CHUNK_SIZE, remaining_single + 1, remaining_total + 1)
                            chunk = member_stream.read(read_limit)
                            if not chunk:
                                break
                            entry_bytes += len(chunk)
                            if entry_bytes > max_single_bytes:
                                raise ZipSecurityError(
                                    f"Decompressed entry {info.filename!r} exceeds "
                                    f"max_single_bytes ({max_single_bytes})."
                                )
                            actual_total_bytes += len(chunk)
                            if actual_total_bytes > max_total_bytes:
                                raise ZipSecurityError(
                                    f"Cumulative decompressed size exceeds "
                                    f"max_total_bytes ({max_total_bytes})."
                                )
                            out_file.write(chunk)
                except (zipfile.BadZipFile, zlib.error, EOFError) as exc:
                    raise ZipSecurityError(
                        f"Corrupted or malformed ZIP entry {info.filename!r}."
                    ) from exc

                if entry_bytes == 0:
                    raise ZipSecurityError(f"Empty file is not allowed: {info.filename!r}")

                extracted_paths.append(target_path)

        if not extracted_paths:
            raise ZipSecurityError("ZIP archive contains no valid document files.")

        return sorted(extracted_paths)
    except Exception:
        shutil.rmtree(packet_dir, ignore_errors=True)
        raise
