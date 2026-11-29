"""Saving a scan also writes it to the SQLite database."""

from dataclasses import replace
from pathlib import Path

import pytest

from ghostsight.database.store import (
    DatabaseError,
    has_scan,
    load_scan,
    open_database,
)
from ghostsight.paths import get_home_dir
from ghostsight.reporting.generator import (
    generate_scan_reports,
    get_scans_root,
)
from ghostsight.reporting.models import (
    Finding,
    FindingStatus,
    ScanResult,
    Service,
)


def db_path() -> Path:
    return get_home_dir() / "output" / "ghostsight.db"


def make_scan() -> ScanResult:
    return ScanResult(
        target="10.0.0.5",
        scan_id="scan-test-1",
        services=[
            Service(host="10.0.0.5", port=22, protocol="tcp", name="ssh")
        ],
        findings=[Finding(title="Old SSH", status=FindingStatus.POTENTIAL)],
    )


def test_new_scan_is_saved_in_the_database() -> None:
    scan = make_scan()

    paths = generate_scan_reports(scan)

    assert paths.directory.name == "scan_001"
    conn = open_database(db_path())
    try:
        assert has_scan(conn, "scan_001")
        assert load_scan(conn, "scan_001") == scan
    finally:
        conn.close()


def test_saving_again_replaces_the_database_copy() -> None:
    scan = make_scan()
    paths = generate_scan_reports(scan)
    updated = replace(scan, ai_analysis="Second version of the text.")

    generate_scan_reports(updated, directory=paths.directory)

    conn = open_database(db_path())
    try:
        assert load_scan(conn, "scan_001") == updated
    finally:
        conn.close()


def test_folder_outside_the_scans_root_gets_no_database(tmp_path) -> None:
    generate_scan_reports(make_scan(), directory=tmp_path / "elsewhere")

    assert (tmp_path / "elsewhere" / "scan_data.json").exists()
    assert not db_path().exists()


@pytest.mark.parametrize("folder", ["backup", "scan_1x", "scan_"])
def test_odd_folder_names_get_no_database(folder: str) -> None:
    generate_scan_reports(make_scan(), directory=get_scans_root() / folder)

    assert not db_path().exists()


def test_database_failure_stops_before_any_file_is_written() -> None:
    db_path().parent.mkdir(parents=True)
    db_path().write_text("this is not a database " * 20, encoding="utf-8")
    directory = get_scans_root() / "scan_001"

    with pytest.raises(DatabaseError):
        generate_scan_reports(make_scan(), directory=directory)

    assert not (directory / "scan_data.json").exists()
    assert not (directory / "final_report.txt").exists()


def test_scan_named_folder_outside_the_scans_root_gets_no_database(tmp_path,) -> None:
    generate_scan_reports(make_scan(), directory=tmp_path / "scan_001")

    assert (tmp_path / "scan_001" / "scan_data.json").exists()
    assert not db_path().exists()
