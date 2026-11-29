"""Tests for multi-applicant packet workspace management and lifecycle transitions."""

from __future__ import annotations

import zipfile
from dataclasses import fields
from pathlib import Path

import pytest

from docuready.ingest.batch_intake import ZipSecurityError
from docuready.ingest.packet_workspace import (
    ApplicantPacketRecord,
    BatchPacketWorkspace,
    PacketIsolationError,
    PacketStatus,
)


def _write_doc(path: Path, content: bytes = b"%PDF-1.4\ndocument") -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    return path


def _build_zip(path: Path, entries: list[tuple[str, bytes]]) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for name, data in entries:
            zf.writestr(name, data)
    return path


# ---------------------------------------------------------------------------
# 1. Data model contracts
# ---------------------------------------------------------------------------


def test_packet_status_enum_members() -> None:
    assert [status.value for status in PacketStatus] == [
        "QUEUED",
        "PROCESSING",
        "COMPLETED",
        "FAILED",
        "CANCELLED",
    ]


def test_applicant_packet_record_dataclass_fields() -> None:
    field_names = [f.name for f in fields(ApplicantPacketRecord)]
    assert field_names == [
        "packet_id",
        "applicant_ref",
        "check_mode",
        "scheme_id",
        "staged_dir",
        "files",
        "status",
        "error_message",
        "created_at",
        "updated_at",
    ]


# ---------------------------------------------------------------------------
# 2. Packet creation & multi-applicant isolation
# ---------------------------------------------------------------------------


def test_create_packet_stages_isolated_copy_with_defaults(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    src_a = _write_doc(tmp_path / "inputs" / "aadhaar.pdf", b"%PDF-1.4\naadhaar")
    src_b = _write_doc(tmp_path / "inputs" / "income_cert.pdf", b"%PDF-1.4\nincome")

    record = ws.create_packet("app-001", [src_a, src_b])

    assert record.packet_id.startswith("pkt_")
    assert record.applicant_ref == "app-001"
    assert record.check_mode == "welfare_scheme"
    assert record.scheme_id is None
    assert record.status is PacketStatus.QUEUED
    assert record.error_message is None
    assert record.created_at
    assert record.updated_at
    assert record.staged_dir.parent == ws.root_dir
    assert len(record.files) == 2
    assert all(f.parent == record.staged_dir for f in record.files)
    assert {f.name: f.read_bytes() for f in record.files} == {
        "aadhaar.pdf": b"%PDF-1.4\naadhaar",
        "income_cert.pdf": b"%PDF-1.4\nincome",
    }
    # Staged files are independent copies of source inputs.
    src_a.write_bytes(b"%PDF-1.4\nmutated-source")
    assert (record.staged_dir / "aadhaar.pdf").read_bytes() == b"%PDF-1.4\naadhaar"


def test_multi_applicant_packets_remain_isolated(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    alice_doc = _write_doc(tmp_path / "alice_in" / "aadhaar.pdf", b"%PDF-1.4\nalice")
    bob_doc = _write_doc(tmp_path / "bob_in" / "aadhaar.pdf", b"%PDF-1.4\nbob")

    alice_pkt = ws.create_packet(
        "alice",
        [alice_doc],
        check_mode="grouped_documents",
        scheme_id="nsp_post_matric",
    )
    bob_pkt = ws.create_packet("bob", [bob_doc], check_mode="single_document")

    assert alice_pkt.packet_id != bob_pkt.packet_id
    assert alice_pkt.staged_dir != bob_pkt.staged_dir
    assert alice_pkt.staged_dir.parent == ws.root_dir
    assert bob_pkt.staged_dir.parent == ws.root_dir
    assert (alice_pkt.staged_dir / "aadhaar.pdf").read_bytes() == b"%PDF-1.4\nalice"
    assert (bob_pkt.staged_dir / "aadhaar.pdf").read_bytes() == b"%PDF-1.4\nbob"
    assert alice_pkt.scheme_id == "nsp_post_matric"
    assert bob_pkt.check_mode == "single_document"


def test_same_applicant_multiple_packets_get_distinct_dirs(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    doc = _write_doc(tmp_path / "doc.pdf", b"%PDF-1.4\nv1")

    first = ws.create_packet("alice", [doc])
    second = ws.create_packet("alice", [doc])

    assert first.packet_id != second.packet_id
    assert first.staged_dir != second.staged_dir
    assert first.staged_dir.exists() and second.staged_dir.exists()


def test_create_packet_refuses_mixing_files_across_applicants(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    alice_doc = _write_doc(tmp_path / "alice.pdf", b"%PDF-1.4\nalice")
    bob_doc = _write_doc(tmp_path / "bob.pdf", b"%PDF-1.4\nbob")

    alice_pkt = ws.create_packet("alice", [alice_doc])
    alice_staged_file = alice_pkt.files[0]

    with pytest.raises(PacketIsolationError, match="Cannot mix"):
        ws.create_packet("bob", [bob_doc, alice_staged_file])

    # Workspace directory must not contain a partial directory for bob.
    remaining_dirs = list(ws.root_dir.iterdir())
    assert remaining_dirs == [alice_pkt.staged_dir]
    assert len(ws.list_packets()) == 1


def test_create_packet_rejects_unmanaged_workspace_internal_file(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    stray_file = _write_doc(ws.root_dir / "stray_dir" / "aadhaar.pdf", b"%PDF-1.4\nstray")

    with pytest.raises(PacketIsolationError):
        ws.create_packet("alice", [stray_file])


def test_create_packet_validates_non_empty_files_and_cleans_up_atomically(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    valid_doc = _write_doc(tmp_path / "valid.pdf", b"%PDF-1.4\nok")
    empty_doc = _write_doc(tmp_path / "empty.pdf", b"")

    with pytest.raises(ValueError, match="Empty file"):
        ws.create_packet("alice", [valid_doc, empty_doc])

    assert list(ws.root_dir.iterdir()) == []
    assert ws.list_packets() == []


@pytest.mark.parametrize(
    ("applicant_ref", "check_mode", "exc_type"),
    [
        ("", "welfare_scheme", ValueError),
        ("   ", "welfare_scheme", ValueError),
        ("alice", "unknown_mode", ValueError),
    ],
)
def test_create_packet_validates_applicant_and_check_mode(
    tmp_path: Path, applicant_ref: str, check_mode: str, exc_type: type[Exception]
) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    doc = _write_doc(tmp_path / "doc.pdf", b"%PDF-1.4\nok")

    with pytest.raises(exc_type):
        ws.create_packet(applicant_ref, [doc], check_mode=check_mode)

    assert list(ws.root_dir.iterdir()) == []


def test_create_packet_validates_file_sequence_edge_cases(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    doc = _write_doc(tmp_path / "sub1" / "aadhaar.pdf", b"%PDF-1.4\none")
    dup = _write_doc(tmp_path / "sub2" / "aadhaar.pdf", b"%PDF-1.4\ntwo")
    subdir = tmp_path / "a_dir"
    subdir.mkdir()

    with pytest.raises(ValueError, match="at least one file"):
        ws.create_packet("alice", [])

    with pytest.raises(TypeError):
        ws.create_packet("alice", str(doc))  # type: ignore[arg-type]

    with pytest.raises(FileNotFoundError):
        ws.create_packet("alice", [tmp_path / "missing.pdf"])

    with pytest.raises(ValueError, match="not a regular file"):
        ws.create_packet("alice", [subdir])

    with pytest.raises(ValueError, match="Duplicate filename"):
        ws.create_packet("alice", [doc, dup])

    assert list(ws.root_dir.iterdir()) == []


# ---------------------------------------------------------------------------
# 3. ZIP batch import
# ---------------------------------------------------------------------------


def test_import_zip_packet_extracts_into_isolated_applicant_dir(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    zip_a = _build_zip(
        tmp_path / "zips" / "batch_a.zip",
        [
            ("aadhaar.pdf", b"%PDF-1.4\nzip-a-aadhaar"),
            ("nested/income_cert.pdf", b"%PDF-1.4\nzip-a-income"),
        ],
    )
    zip_b = _build_zip(
        tmp_path / "zips" / "batch_b.zip",
        [
            ("aadhaar.pdf", b"%PDF-1.4\nzip-b-aadhaar"),
            ("photo.png", b"\x89PNG\r\n\x1a\nzip-b-photo"),
        ],
    )

    pkt_a = ws.import_zip_packet("app-a", zip_a, scheme_id="scheme_x")
    pkt_b = ws.import_zip_packet("app-b", zip_b, check_mode="grouped_documents")

    assert pkt_a.status is PacketStatus.QUEUED
    assert pkt_b.status is PacketStatus.QUEUED
    assert pkt_a.scheme_id == "scheme_x"
    assert pkt_b.check_mode == "grouped_documents"
    assert pkt_a.staged_dir != pkt_b.staged_dir
    assert pkt_a.staged_dir.parent == ws.root_dir
    assert pkt_b.staged_dir.parent == ws.root_dir
    assert len(pkt_a.files) == 2
    assert len(pkt_b.files) == 2
    assert all(f.is_relative_to(pkt_a.staged_dir) for f in pkt_a.files)
    assert all(f.is_relative_to(pkt_b.staged_dir) for f in pkt_b.files)

    a_contents = {f.name: f.read_bytes() for f in pkt_a.files}
    b_contents = {f.name: f.read_bytes() for f in pkt_b.files}
    assert a_contents["aadhaar.pdf"] == b"%PDF-1.4\nzip-a-aadhaar"
    assert a_contents["income_cert.pdf"] == b"%PDF-1.4\nzip-a-income"
    assert b_contents["aadhaar.pdf"] == b"%PDF-1.4\nzip-b-aadhaar"
    assert b_contents["photo.png"] == b"\x89PNG\r\n\x1a\nzip-b-photo"


def test_import_zip_packet_propagates_zip_security_error_and_cleans_dir(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    evil_zip = _build_zip(
        tmp_path / "evil.zip",
        [("../../escape.pdf", b"%PDF-1.4\nevil")],
    )

    with pytest.raises(ZipSecurityError):
        ws.import_zip_packet("app-evil", evil_zip)

    assert list(ws.root_dir.iterdir()) == []
    assert ws.list_packets() == []


def test_import_zip_packet_rejects_empty_member_and_cleans_dir(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    bad_zip = _build_zip(
        tmp_path / "empty_member.zip",
        [("aadhaar.pdf", b"%PDF-1.4\nok"), ("empty.pdf", b"")],
    )

    with pytest.raises(ZipSecurityError, match="[Ee]mpty file"):
        ws.import_zip_packet("app-empty", bad_zip)

    assert list(ws.root_dir.iterdir()) == []
    assert ws.list_packets() == []


# ---------------------------------------------------------------------------
# 4. Lifecycle, retry, cancel, query, and cleanup transitions
# ---------------------------------------------------------------------------


def test_lifecycle_happy_path_and_retry_flow(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    doc = _write_doc(tmp_path / "doc.pdf", b"%PDF-1.4\nvalid")
    pkt = ws.create_packet("app-retry", [doc])
    pid = pkt.packet_id

    assert ws.get_packet(pid).status is PacketStatus.QUEUED

    ws.mark_processing(pid)
    assert ws.get_packet(pid).status is PacketStatus.PROCESSING

    ws.mark_failed(pid, "OCR timeout on page 2")
    failed = ws.get_packet(pid)
    assert failed.status is PacketStatus.FAILED
    assert failed.error_message == "OCR timeout on page 2"

    retried = ws.retry_packet(pid)
    assert retried.status is PacketStatus.QUEUED
    assert retried.error_message is None

    ws.mark_processing(pid)
    completed = ws.mark_completed(pid)
    assert completed.status is PacketStatus.COMPLETED
    assert completed.error_message is None
    assert completed.updated_at >= completed.created_at


def test_cancel_transitions_and_terminal_guards(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    doc = _write_doc(tmp_path / "doc.pdf", b"%PDF-1.4\nvalid")

    p_queued = ws.create_packet("app-q", [doc])
    p_proc = ws.create_packet("app-p", [doc])
    p_fail = ws.create_packet("app-f", [doc])
    p_done = ws.create_packet("app-d", [doc])

    ws.cancel_packet(p_queued.packet_id, reason="User withdrew application")
    assert ws.get_packet(p_queued.packet_id).status is PacketStatus.CANCELLED
    assert ws.get_packet(p_queued.packet_id).error_message == "User withdrew application"

    ws.mark_processing(p_proc.packet_id)
    ws.cancel_packet(p_proc.packet_id)
    assert ws.get_packet(p_proc.packet_id).status is PacketStatus.CANCELLED

    ws.mark_failed(p_fail.packet_id, "bad scan")
    ws.cancel_packet(p_fail.packet_id)
    assert ws.get_packet(p_fail.packet_id).status is PacketStatus.CANCELLED

    ws.mark_processing(p_done.packet_id)
    ws.mark_completed(p_done.packet_id)

    # Terminal states disallow invalid transitions.
    with pytest.raises(ValueError):
        ws.cancel_packet(p_done.packet_id)
    with pytest.raises(ValueError):
        ws.cancel_packet(p_queued.packet_id)
    with pytest.raises(ValueError):
        ws.retry_packet(p_queued.packet_id)
    with pytest.raises(ValueError):
        ws.retry_packet(p_done.packet_id)
    with pytest.raises(ValueError):
        ws.mark_processing(p_queued.packet_id)
    with pytest.raises(ValueError):
        ws.mark_completed(p_queued.packet_id)
    with pytest.raises(ValueError):
        ws.mark_failed(p_done.packet_id, "cannot fail completed")


def test_invalid_non_terminal_transitions_are_rejected(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    doc = _write_doc(tmp_path / "doc.pdf", b"%PDF-1.4\nvalid")
    pkt = ws.create_packet("app-1", [doc])
    pid = pkt.packet_id

    with pytest.raises(ValueError):
        ws.mark_completed(pid)  # must be PROCESSING first
    with pytest.raises(ValueError):
        ws.retry_packet(pid)  # only FAILED can be retried

    ws.mark_processing(pid)
    with pytest.raises(ValueError):
        ws.mark_processing(pid)  # already PROCESSING
    with pytest.raises(ValueError):
        ws.mark_failed(pid, "   ")  # blank error_message


def test_list_packets_filtering_and_delete_cleanup(tmp_path: Path) -> None:
    ws = BatchPacketWorkspace(tmp_path / "workspace")
    doc = _write_doc(tmp_path / "doc.pdf", b"%PDF-1.4\nvalid")

    p1 = ws.create_packet("alice", [doc])
    p2 = ws.create_packet("alice", [doc])
    p3 = ws.create_packet("bob", [doc])

    ws.mark_processing(p2.packet_id)
    ws.mark_completed(p2.packet_id)
    ws.mark_failed(p3.packet_id, "corrupt page")

    assert [p.packet_id for p in ws.list_packets()] == [p1.packet_id, p2.packet_id, p3.packet_id]
    assert [p.packet_id for p in ws.list_packets(applicant_ref="alice")] == [
        p1.packet_id,
        p2.packet_id,
    ]
    assert [p.packet_id for p in ws.list_packets(status=PacketStatus.FAILED)] == [p3.packet_id]
    assert [p.packet_id for p in ws.list_packets(applicant_ref="alice", status="COMPLETED")] == [
        p2.packet_id
    ]

    p1_dir = p1.staged_dir
    p2_dir = p2.staged_dir
    assert p1_dir.exists() and p2_dir.exists()

    ws.delete_packet(p1.packet_id)

    assert not p1_dir.exists()
    assert p2_dir.exists()
    assert p3.staged_dir.exists()
    assert [p.packet_id for p in ws.list_packets()] == [p2.packet_id, p3.packet_id]

    with pytest.raises(KeyError):
        ws.get_packet(p1.packet_id)
    with pytest.raises(KeyError):
        ws.delete_packet(p1.packet_id)
