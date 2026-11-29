"""Multi-applicant packet workspace management and isolated staging.

Manages per-applicant document packet directories under a single workspace root,
enforces multi-applicant isolation, validates non-empty inputs, integrates
secure ZIP batch intake via ``docuready.ingest.batch_intake.safe_extract_zip``,
and tracks packet lifecycle transitions.
"""

from __future__ import annotations

import re
import shutil
import threading
import uuid
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from pathlib import Path
from typing import Optional

from docuready.ingest.batch_intake import safe_extract_zip

VALID_CHECK_MODES: tuple[str, ...] = (
    "single_document",
    "grouped_documents",
    "welfare_scheme",
)


class PacketStatus(str, Enum):
    """Lifecycle status for a staged applicant document packet."""

    QUEUED = "QUEUED"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class PacketIsolationError(ValueError):
    """Raised when an operation attempts to mix files across applicant packets."""


@dataclass
class ApplicantPacketRecord:
    """Tracked metadata and staged file paths for a single applicant packet."""

    packet_id: str
    applicant_ref: str
    check_mode: str
    scheme_id: Optional[str]
    staged_dir: Path
    files: list[Path] = field(default_factory=list)
    status: PacketStatus = PacketStatus.QUEUED
    error_message: Optional[str] = None
    created_at: str = ""
    updated_at: str = ""

    def to_dict(self) -> dict[str, object]:
        """Serialize packet metadata into a JSON-friendly dictionary."""
        return {
            "packet_id": self.packet_id,
            "applicant_ref": self.applicant_ref,
            "check_mode": self.check_mode,
            "scheme_id": self.scheme_id,
            "staged_dir": str(self.staged_dir),
            "files": [str(path) for path in self.files],
            "status": self.status.value,
            "error_message": self.error_message,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _sanitize_slug(value: str, fallback: str = "applicant") -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", value).strip("._-")
    if not cleaned:
        return fallback
    return cleaned[:48]


def _normalize_applicant_ref(applicant_ref: str) -> str:
    if not isinstance(applicant_ref, str) or not applicant_ref.strip():
        raise ValueError("applicant_ref must be a non-empty string.")
    return applicant_ref.strip()


def _validate_check_mode(check_mode: str) -> str:
    if not isinstance(check_mode, str) or check_mode not in VALID_CHECK_MODES:
        raise ValueError(
            f"Unsupported check_mode {check_mode!r}; expected one of {VALID_CHECK_MODES}."
        )
    return check_mode


class BatchPacketWorkspace:
    """Isolated multi-applicant workspace for staging and tracking packets."""

    def __init__(self, root_dir: Path | str) -> None:
        root_path = Path(root_dir)
        if root_path.exists() and not root_path.is_dir():
            raise ValueError(f"Workspace root_dir is not a directory: {root_path}")
        root_path.mkdir(parents=True, exist_ok=True)
        self.root_dir: Path = root_path.resolve()
        self._packets: dict[str, ApplicantPacketRecord] = {}
        self._lock = threading.RLock()

    def _allocate_packet_dir(self, applicant_ref: str, packet_id: str) -> Path:
        slug = _sanitize_slug(applicant_ref)
        dir_name = f"{slug}_{packet_id}"
        staged_dir = (self.root_dir / dir_name).resolve()
        if staged_dir.parent != self.root_dir or not staged_dir.is_relative_to(self.root_dir):
            raise PacketIsolationError("Failed to allocate an isolated packet directory.")
        staged_dir.mkdir(parents=True, exist_ok=False)
        return staged_dir

    def _ensure_not_cross_applicant_file(self, candidate: Path, applicant_ref: str) -> None:
        resolved = candidate.resolve()
        for existing in self._packets.values():
            if existing.applicant_ref != applicant_ref and resolved.is_relative_to(existing.staged_dir):
                raise PacketIsolationError(
                    f"Cannot mix file {candidate.name!r} from applicant "
                    f"{existing.applicant_ref!r} into packet for {applicant_ref!r}."
                )
        # Also refuse staging any file already living inside another packet dir under root_dir
        # even if its record was created outside the current registry.
        if resolved.is_relative_to(self.root_dir):
            for existing in self._packets.values():
                if resolved.is_relative_to(existing.staged_dir):
                    if existing.applicant_ref != applicant_ref:
                        raise PacketIsolationError(
                            f"Cannot mix staged file {candidate.name!r} across applicants."
                        )
                    return
            raise PacketIsolationError(
                f"Cannot ingest unmanaged workspace-internal file {candidate.name!r}."
            )

    def _get_packet_locked(self, packet_id: str) -> ApplicantPacketRecord:
        if packet_id not in self._packets:
            raise KeyError(f"Unknown packet_id: {packet_id!r}")
        return self._packets[packet_id]

    def create_packet(
        self,
        applicant_ref: str,
        files: Sequence[Path | str],
        check_mode: str = "welfare_scheme",
        scheme_id: Optional[str] = None,
    ) -> ApplicantPacketRecord:
        """Stage validated non-empty files into an isolated per-packet directory."""
        clean_applicant = _normalize_applicant_ref(applicant_ref)
        valid_mode = _validate_check_mode(check_mode)

        if isinstance(files, (str, bytes, Path)) or not isinstance(files, Sequence):
            raise TypeError("files must be a sequence of file paths.")
        if not files:
            raise ValueError("Packet must contain at least one file.")

        with self._lock:
            validated_sources: list[Path] = []
            seen_names: set[str] = set()

            for raw_file in files:
                src = Path(raw_file)
                if src.is_symlink():
                    raise ValueError(f"Symlink file is not allowed: {src}")
                if not src.exists():
                    raise FileNotFoundError(f"Input file does not exist: {src}")
                if not src.is_file():
                    raise ValueError(f"Input path is not a regular file: {src}")

                self._ensure_not_cross_applicant_file(src, clean_applicant)

                if src.stat().st_size <= 0:
                    raise ValueError(f"Empty file is not allowed: {src.name}")

                if src.name in seen_names:
                    raise ValueError(f"Duplicate filename in packet: {src.name!r}")
                seen_names.add(src.name)
                validated_sources.append(src)

            packet_id = f"pkt_{uuid.uuid4().hex[:12]}"
            staged_dir = self._allocate_packet_dir(clean_applicant, packet_id)
            staged_files: list[Path] = []

            try:
                for src in validated_sources:
                    dest = (staged_dir / src.name).resolve()
                    if dest.parent != staged_dir or not dest.is_relative_to(staged_dir):
                        raise PacketIsolationError(f"Invalid staged target path for {src.name!r}")
                    shutil.copy2(src, dest)
                    staged_files.append(dest)
            except Exception:
                shutil.rmtree(staged_dir, ignore_errors=True)
                raise

            now = _utc_now_iso()
            record = ApplicantPacketRecord(
                packet_id=packet_id,
                applicant_ref=clean_applicant,
                check_mode=valid_mode,
                scheme_id=scheme_id,
                staged_dir=staged_dir,
                files=sorted(staged_files),
                status=PacketStatus.QUEUED,
                error_message=None,
                created_at=now,
                updated_at=now,
            )
            self._packets[packet_id] = record
            return record

    def import_zip_packet(
        self,
        applicant_ref: str,
        zip_path: Path | str,
        check_mode: str = "welfare_scheme",
        scheme_id: Optional[str] = None,
        *,
        max_files: int = 20,
        max_total_bytes: int = 100 * 1024 * 1024,
        max_single_bytes: int = 50 * 1024 * 1024,
    ) -> ApplicantPacketRecord:
        """Safely extract an applicant ZIP archive into an isolated packet directory."""
        clean_applicant = _normalize_applicant_ref(applicant_ref)
        valid_mode = _validate_check_mode(check_mode)
        src_zip = Path(zip_path)

        with self._lock:
            if src_zip.exists():
                self._ensure_not_cross_applicant_file(src_zip, clean_applicant)

            packet_id = f"pkt_{uuid.uuid4().hex[:12]}"
            staged_dir = self._allocate_packet_dir(clean_applicant, packet_id)
            try:
                extracted = safe_extract_zip(
                    src_zip,
                    staged_dir,
                    max_files=max_files,
                    max_total_bytes=max_total_bytes,
                    max_single_bytes=max_single_bytes,
                )
            except Exception:
                shutil.rmtree(staged_dir, ignore_errors=True)
                raise

            now = _utc_now_iso()
            record = ApplicantPacketRecord(
                packet_id=packet_id,
                applicant_ref=clean_applicant,
                check_mode=valid_mode,
                scheme_id=scheme_id,
                staged_dir=staged_dir,
                files=sorted(extracted),
                status=PacketStatus.QUEUED,
                error_message=None,
                created_at=now,
                updated_at=now,
            )
            self._packets[packet_id] = record
            return record

    def mark_processing(self, packet_id: str) -> ApplicantPacketRecord:
        """Transition a QUEUED packet to PROCESSING."""
        with self._lock:
            record = self._get_packet_locked(packet_id)
            if record.status != PacketStatus.QUEUED:
                raise ValueError(
                    f"Cannot start processing packet {packet_id!r} from status {record.status.value}."
                )
            if not record.staged_dir.is_dir():
                raise FileNotFoundError(f"Staged directory missing for packet {packet_id!r}")
            record.status = PacketStatus.PROCESSING
            record.error_message = None
            record.updated_at = _utc_now_iso()
            return record

    def mark_completed(self, packet_id: str) -> ApplicantPacketRecord:
        """Transition a PROCESSING packet to COMPLETED."""
        with self._lock:
            record = self._get_packet_locked(packet_id)
            if record.status != PacketStatus.PROCESSING:
                raise ValueError(
                    f"Cannot mark packet {packet_id!r} completed from status {record.status.value}."
                )
            record.status = PacketStatus.COMPLETED
            record.error_message = None
            record.updated_at = _utc_now_iso()
            return record

    def mark_failed(
        self,
        packet_id: str,
        error_message: str = "Packet processing failed",
    ) -> ApplicantPacketRecord:
        """Transition a QUEUED or PROCESSING packet to FAILED with an error message."""
        if not isinstance(error_message, str) or not error_message.strip():
            raise ValueError("error_message must be a non-empty string.")
        with self._lock:
            record = self._get_packet_locked(packet_id)
            if record.status not in (PacketStatus.QUEUED, PacketStatus.PROCESSING):
                raise ValueError(
                    f"Cannot mark packet {packet_id!r} failed from status {record.status.value}."
                )
            record.status = PacketStatus.FAILED
            record.error_message = error_message.strip()
            record.updated_at = _utc_now_iso()
            return record

    def retry_packet(self, packet_id: str) -> ApplicantPacketRecord:
        """Re-queue a FAILED packet back to QUEUED and clear its error_message."""
        with self._lock:
            record = self._get_packet_locked(packet_id)
            if record.status != PacketStatus.FAILED:
                raise ValueError(
                    f"Only FAILED packets can be retried; packet {packet_id!r} is {record.status.value}."
                )
            if not record.staged_dir.is_dir():
                raise FileNotFoundError(f"Staged directory missing for packet {packet_id!r}")
            record.status = PacketStatus.QUEUED
            record.error_message = None
            record.updated_at = _utc_now_iso()
            return record

    def cancel_packet(
        self,
        packet_id: str,
        reason: Optional[str] = None,
    ) -> ApplicantPacketRecord:
        """Cancel a QUEUED, PROCESSING, or FAILED packet."""
        with self._lock:
            record = self._get_packet_locked(packet_id)
            if record.status in (PacketStatus.COMPLETED, PacketStatus.CANCELLED):
                raise ValueError(
                    f"Cannot cancel packet {packet_id!r} from status {record.status.value}."
                )
            record.status = PacketStatus.CANCELLED
            if reason is not None and reason.strip():
                record.error_message = reason.strip()
            record.updated_at = _utc_now_iso()
            return record

    def get_packet(self, packet_id: str) -> ApplicantPacketRecord:
        """Return the record for ``packet_id``, raising KeyError if unknown."""
        with self._lock:
            return self._get_packet_locked(packet_id)

    def list_packets(
        self,
        *,
        applicant_ref: Optional[str] = None,
        status: Optional[PacketStatus | str] = None,
    ) -> list[ApplicantPacketRecord]:
        """List tracked packets, optionally filtered by applicant_ref and/or status."""
        target_status: Optional[PacketStatus] = None
        if status is not None:
            target_status = status if isinstance(status, PacketStatus) else PacketStatus(status)

        target_applicant = applicant_ref.strip() if applicant_ref is not None else None

        with self._lock:
            records = list(self._packets.values())
            if target_applicant is not None:
                records = [r for r in records if r.applicant_ref == target_applicant]
            if target_status is not None:
                records = [r for r in records if r.status == target_status]
            return records

    def delete_packet(self, packet_id: str) -> None:
        """Delete a packet record and remove its staged directory from disk."""
        with self._lock:
            record = self._get_packet_locked(packet_id)
            staged_dir = record.staged_dir
            if staged_dir.exists():
                shutil.rmtree(staged_dir)
            del self._packets[packet_id]


__all__ = [
    "ApplicantPacketRecord",
    "BatchPacketWorkspace",
    "PacketIsolationError",
    "PacketStatus",
    "VALID_CHECK_MODES",
]
