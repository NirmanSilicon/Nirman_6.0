"""Tests for the SQLite scan store."""

import sqlite3
import stat
from collections.abc import Iterator
from dataclasses import replace
from pathlib import Path

import pytest

from ghostsight.database.store import (
    SCHEMA_VERSION,
    DatabaseError,
    ScanNotInDatabaseError,
    has_scan,
    load_scan,
    open_database,
    save_scan,
    scan_names,
    scans_mentioning_cve,
)
from ghostsight.reporting.models import (
    Finding,
    FindingStatus,
    ScanResult,
    Service,
)

HOSTILE = "x'); DROP TABLE scans; --\nline two \u00e9\u4e2d ?%s"


def make_scan(target: str = "192.0.2.10", cve: str = "CVE-2024-0001") -> ScanResult:
    """Return a scan that uses every field."""
    return ScanResult(
        target=target,
        scan_id=f"scan-{target}",
        profile="low-noise",
        started_at="2026-01-01T00:00:00+00:00",
        finished_at="2026-01-01T00:01:00+00:00",
        duration_seconds=60.5,
        scanner="nmap 7.94",
        authorised=True,
        notes=["First note.", "Second note."],
        services=[
            Service(
                host=target,
                port=22,
                protocol="tcp",
                name="ssh",
                version="OpenSSH 9.6p1",
                extra_info="Ubuntu",
                state="open",
                cpe=["cpe:/a:openbsd:openssh:9.6p1", "cpe:/o:linux:linux_kernel"],
                product="OpenSSH",
                product_version="9.6p1",
            ),
            Service(host=target, port=631, protocol="tcp", name="ipp"),
        ],
        findings=[
            Finding(
                title=f"{cve}: may be affected",
                description="Version match only.",
                severity="high",
                confidence=0.0,
                status=FindingStatus.POTENTIAL,
                cve_ids=[cve, "CVE-2024-0002"],
                cvss_score=8.1,
                evidence=["Line one", "Line two"],
                remediation="Update the software.",
                affected_service="port 22/tcp",
            ),
            Finding(
                title="port 631/tcp: 2 CVE records could not be checked",
                severity="unknown",
                status=FindingStatus.UNKNOWN,
                cvss_score=None,
                affected_service="port 631/tcp",
            ),
        ],
        ai_analysis="AI text.",
        validation_notes=["Checked."],
        analysis_performed=True,
    )


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return tmp_path / "test.db"


@pytest.fixture
def conn(db_path: Path) -> Iterator[sqlite3.Connection]:
    connection = open_database(db_path)
    yield connection
    connection.close()


def test_scan_round_trips_unchanged(conn: sqlite3.Connection) -> None:
    scan = make_scan()
    save_scan(conn, "scan_001", scan)
    assert load_scan(conn, "scan_001") == scan


def test_empty_scan_round_trips(conn: sqlite3.Connection) -> None:
    scan = ScanResult(target="192.0.2.10", scan_id="empty-001")
    save_scan(conn, "scan_001", scan)
    assert load_scan(conn, "scan_001") == scan


def test_hostile_text_is_stored_as_plain_text(conn: sqlite3.Connection) -> None:
    base = make_scan()
    finding = replace(
        base.findings[0], title=HOSTILE, evidence=[HOSTILE], cve_ids=[HOSTILE]
    )
    scan = replace(
        base,
        target=HOSTILE,
        notes=[HOSTILE],
        ai_analysis=HOSTILE,
        findings=[finding],
    )
    save_scan(conn, "scan_001", scan)
    assert load_scan(conn, "scan_001") == scan
    assert scan_names(conn) == ["scan_001"]


def test_data_survives_closing_and_reopening(db_path: Path) -> None:
    scan = make_scan()
    first = open_database(db_path)
    save_scan(first, "scan_001", scan)
    first.close()
    second = open_database(db_path)
    try:
        assert load_scan(second, "scan_001") == scan
    finally:
        second.close()


def test_saving_again_replaces_the_scan(conn: sqlite3.Connection) -> None:
    first = make_scan()
    save_scan(conn, "scan_001", first)
    second = replace(
        first,
        services=first.services[:1],
        findings=first.findings[:1],
        notes=["Only note."],
        validation_notes=[],
    )
    save_scan(conn, "scan_001", second)
    assert load_scan(conn, "scan_001") == second
    assert scan_names(conn) == ["scan_001"]


def test_two_scans_stay_separate(conn: sqlite3.Connection) -> None:
    one = make_scan(target="192.0.2.10")
    two = make_scan(target="192.0.2.20")
    save_scan(conn, "scan_001", one)
    save_scan(conn, "scan_002", two)
    assert load_scan(conn, "scan_001") == one
    assert load_scan(conn, "scan_002") == two


def test_scan_names_are_sorted(conn: sqlite3.Connection) -> None:
    save_scan(conn, "scan_002", make_scan())
    save_scan(conn, "scan_001", make_scan())
    assert scan_names(conn) == ["scan_001", "scan_002"]


def test_has_scan(conn: sqlite3.Connection) -> None:
    assert not has_scan(conn, "scan_001")
    save_scan(conn, "scan_001", make_scan())
    assert has_scan(conn, "scan_001")
    assert not has_scan(conn, "scan_002")


def test_loading_a_missing_scan_raises(conn: sqlite3.Connection) -> None:
    assert issubclass(ScanNotInDatabaseError, DatabaseError)
    with pytest.raises(ScanNotInDatabaseError) as info:
        load_scan(conn, "scan_009")
    assert "scan_009" not in str(info.value)
    assert "db import" in str(info.value)


def test_new_database_file_is_private(db_path: Path, conn: sqlite3.Connection) -> None:
    assert stat.S_IMODE(db_path.stat().st_mode) == 0o600


def test_missing_folder_is_created(tmp_path: Path) -> None:
    path = tmp_path / "a" / "b" / "test.db"
    open_database(path).close()
    assert path.is_file()


def test_schema_version_is_recorded(conn: sqlite3.Connection) -> None:
    assert SCHEMA_VERSION >= 1
    assert conn.execute("PRAGMA user_version").fetchone()[0] == SCHEMA_VERSION


def test_foreign_keys_are_on(conn: sqlite3.Connection) -> None:
    assert conn.execute("PRAGMA foreign_keys").fetchone()[0] == 1


def test_newer_database_is_refused_and_left_alone(db_path: Path) -> None:
    raw = sqlite3.connect(db_path)
    raw.execute(f"PRAGMA user_version = {SCHEMA_VERSION + 1}")
    raw.commit()
    raw.close()
    with pytest.raises(DatabaseError):
        open_database(db_path)
    check = sqlite3.connect(db_path)
    version = check.execute("PRAGMA user_version").fetchone()[0]
    check.close()
    assert version == SCHEMA_VERSION + 1


def test_a_file_that_is_not_a_database_is_refused(db_path: Path) -> None:
    db_path.write_text("this is not a database. " * 100, encoding="utf-8")
    with pytest.raises(DatabaseError):
        open_database(db_path)


def test_failed_save_keeps_the_old_data(conn: sqlite3.Connection) -> None:
    original = make_scan()
    save_scan(conn, "scan_001", original)
    conn.execute(
        "CREATE TRIGGER boom BEFORE INSERT ON findings "
        "WHEN NEW.title = 'boom' "
        "BEGIN SELECT RAISE(ABORT, 'boom'); END"
    )
    conn.commit()
    first = original.findings[0]
    broken = replace(
        make_scan(target="192.0.2.99"),
        findings=[replace(first, title="fine"), replace(first, title="boom")],
    )
    with pytest.raises(DatabaseError):
        save_scan(conn, "scan_001", broken)
    assert load_scan(conn, "scan_001") == original


def test_cve_search_finds_the_right_scans(conn: sqlite3.Connection) -> None:
    save_scan(conn, "scan_001", make_scan(cve="CVE-2024-0001"))
    save_scan(conn, "scan_002", make_scan(target="192.0.2.20", cve="CVE-2024-6387"))
    assert scans_mentioning_cve(conn, "CVE-2024-6387") == ["scan_002"]
    assert scans_mentioning_cve(conn, "CVE-2024-0002") == ["scan_001", "scan_002"]


def test_cve_search_ignores_case_and_spaces(conn: sqlite3.Connection) -> None:
    save_scan(conn, "scan_001", make_scan(cve="CVE-2024-6387"))
    assert scans_mentioning_cve(conn, "  cve-2024-6387 ") == ["scan_001"]


def test_cve_search_for_an_unknown_id_is_empty(conn: sqlite3.Connection) -> None:
    save_scan(conn, "scan_001", make_scan())
    assert scans_mentioning_cve(conn, "CVE-1999-0001") == []


def test_resave_removes_old_cve_links(conn: sqlite3.Connection) -> None:
    save_scan(conn, "scan_001", make_scan(cve="CVE-2024-0001"))
    save_scan(conn, "scan_001", make_scan(cve="CVE-2024-5555"))
    assert scans_mentioning_cve(conn, "CVE-2024-0001") == []
    assert scans_mentioning_cve(conn, "CVE-2024-5555") == ["scan_001"]
    assert scans_mentioning_cve(conn, "CVE-2024-0002") == ["scan_001"]
