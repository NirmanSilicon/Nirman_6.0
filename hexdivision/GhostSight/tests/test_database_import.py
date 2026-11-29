"""The importer copies scans saved as files into the database."""

import json
import sqlite3
from pathlib import Path

from ghostsight.database.importer import ImportResult, import_scans
from ghostsight.database.scan_sync import get_database_path
from ghostsight.database.store import load_scan, open_database
from ghostsight.reporting.generator import generate_scan_reports, get_scans_root
from ghostsight.reporting.models import ScanResult, Service


def make_scan(scan_id: str = "import-1") -> ScanResult:
    return ScanResult(
        target="127.0.0.1",
        scan_id=scan_id,
        scanner="nmap",
        services=[
            Service(host="127.0.0.1", port=22, protocol="tcp", name="ssh")
        ],
    )


def old_style_scan(name: str, scan: ScanResult) -> None:
    """Make a scan folder with files and no database row, like an old scan."""
    generate_scan_reports(scan, directory=get_scans_root() / name)
    get_database_path().unlink()


def run_import() -> ImportResult:
    conn = open_database(get_database_path())
    try:
        return import_scans(conn, get_scans_root())
    finally:
        conn.close()


def stored_scan(name: str) -> ScanResult:
    conn: sqlite3.Connection = open_database(get_database_path())
    try:
        return load_scan(conn, name)
    finally:
        conn.close()


def snapshot(root: Path) -> dict[str, bytes]:
    return {
        str(item.relative_to(root)): item.read_bytes()
        for item in sorted(root.rglob("*"))
        if item.is_file()
    }


def test_a_scan_with_files_and_no_row_is_imported() -> None:
    scan = make_scan()
    old_style_scan("scan_001", scan)

    result = run_import()

    assert result.imported == ("scan_001",)
    assert result.already_there == ()
    assert result.damaged == ()
    assert stored_scan("scan_001") == scan


def test_a_scan_already_in_the_database_is_skipped_and_wins() -> None:
    root = get_scans_root()
    generate_scan_reports(make_scan("in-database"), directory=root / "scan_001")
    other = make_scan("in-the-file")
    (root / "scan_001" / "scan_data.json").write_text(
        json.dumps(other.to_dict()), encoding="utf-8"
    )

    result = run_import()

    assert result.already_there == ("scan_001",)
    assert result.imported == ()
    assert stored_scan("scan_001").scan_id == "in-database"


def test_running_twice_imports_each_scan_once() -> None:
    old_style_scan("scan_001", make_scan())

    first = run_import()
    second = run_import()

    assert first.imported == ("scan_001",)
    assert second.imported == ()
    assert second.already_there == ("scan_001",)


def test_damaged_files_are_reported_and_the_rest_is_imported() -> None:
    root = get_scans_root()
    old_style_scan("scan_002", make_scan())
    (root / "scan_001").mkdir()
    (root / "scan_001" / "scan_data.json").write_text("not json", encoding="utf-8")
    (root / "scan_003").mkdir()
    (root / "scan_003" / "scan_data.json").write_bytes(b"\xff\xfe\x00\x01")

    result = run_import()

    assert result.imported == ("scan_002",)
    assert result.damaged == ("scan_001", "scan_003")


def test_importing_changes_and_deletes_no_file() -> None:
    root = get_scans_root()
    old_style_scan("scan_001", make_scan())
    (root / "scan_002").mkdir()
    (root / "scan_002" / "scan_data.json").write_text("not json", encoding="utf-8")
    before = snapshot(root)

    run_import()

    assert before
    assert snapshot(root) == before


def test_other_folders_files_and_links_are_ignored(tmp_path: Path) -> None:
    root = get_scans_root()
    elsewhere = tmp_path / "elsewhere"
    generate_scan_reports(make_scan(), directory=elsewhere)
    (root / "backup").mkdir(parents=True)
    (root / "backup" / "scan_data.json").write_text(
        (elsewhere / "scan_data.json").read_text(encoding="utf-8"),
        encoding="utf-8",
    )
    (root / "scan_005").write_text("a plain file", encoding="utf-8")
    (root / "scan_009").symlink_to(elsewhere, target_is_directory=True)

    result = run_import()

    assert result == ImportResult((), (), ())


def test_no_scans_folder_means_nothing_to_import() -> None:
    result = run_import()

    assert result == ImportResult((), (), ())
