"""validate reads the scan from the database, not the JSON file."""

from pathlib import Path

from typer.testing import CliRunner

from ghostsight.database.scan_sync import get_database_path
from ghostsight.main import app
from ghostsight.reporting.generator import generate_scan_reports
from ghostsight.reporting.models import Finding, FindingStatus, ScanResult, Service

runner = CliRunner()


def store_scan() -> Path:
    """Save a real scan folder (and database row) in the throwaway home."""
    scan = ScanResult(
        target="127.0.0.1",
        scan_id="validate-read-1",
        scanner="nmap",
        services=[
            Service(host="127.0.0.1", port=22, protocol="tcp", name="ssh")
        ],
        findings=[
            Finding(
                title="CVE-2024-0001: a:b 1.0 may be affected",
                status=FindingStatus.POTENTIAL,
            )
        ],
    )
    return generate_scan_reports(scan).directory


def test_validate_reads_the_database_not_the_file() -> None:
    directory = store_scan()
    (directory / "scan_data.json").write_text("not json", encoding="utf-8")

    result = runner.invoke(app, ["validate"])

    # The scan loaded, so the lab gate refused it (no scope file): exit 1.
    assert result.exit_code == 1
    assert result.exception is None or isinstance(result.exception, SystemExit)
    assert "ghostsight db import" not in result.output


def test_scan_missing_from_the_database_says_to_import() -> None:
    store_scan()
    get_database_path().unlink()

    result = runner.invoke(app, ["validate"])

    assert result.exit_code == 4
    assert "ghostsight db import" in result.output


def test_broken_database_exits_4_with_a_clear_message() -> None:
    store_scan()
    get_database_path().write_text(
        "this is not a database " * 20, encoding="utf-8"
    )

    result = runner.invoke(app, ["validate"])

    assert result.exit_code == 4
    assert "database" in result.output.lower()
