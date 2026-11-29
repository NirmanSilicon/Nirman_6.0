"""ghostsight db import: an old scan becomes usable from the database."""

import pytest
from typer.testing import CliRunner

from ghostsight.database.scan_sync import get_database_path
from ghostsight.intelligence.analysis import Analysis
from ghostsight.main import app
from ghostsight.reporting.generator import generate_scan_reports, get_scans_root
from ghostsight.reporting.models import ScanResult, Service

runner = CliRunner()


def fake_analysis(services, load_cache) -> Analysis:
    return Analysis(findings=(), notes=(), services_checked=1)


@pytest.fixture(autouse=True)
def fakes(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("ghostsight.main.analyse_services", fake_analysis)


def old_style_scan(name: str = "scan_001") -> None:
    """Make a scan folder with files and no database row, like an old scan."""
    scan = ScanResult(
        target="127.0.0.1",
        scan_id=f"old-{name}",
        scanner="nmap",
        services=[
            Service(host="127.0.0.1", port=22, protocol="tcp", name="ssh")
        ],
    )
    generate_scan_reports(scan, directory=get_scans_root() / name)
    get_database_path().unlink()


def test_import_makes_an_old_scan_usable() -> None:
    old_style_scan()
    before = runner.invoke(app, ["analyse"])
    assert before.exit_code == 4
    assert "ghostsight db import" in before.output

    result = runner.invoke(app, ["db", "import"])
    assert result.exit_code == 0
    assert "Imported: 1" in result.output

    after = runner.invoke(app, ["analyse"])
    assert after.exit_code == 0


def test_a_second_run_imports_nothing_new() -> None:
    old_style_scan()
    runner.invoke(app, ["db", "import"])

    second = runner.invoke(app, ["db", "import"])

    assert second.exit_code == 0
    assert "Imported: 0" in second.output
    assert "Already in the database: 1" in second.output


def test_a_damaged_file_is_named_and_skipped() -> None:
    old_style_scan("scan_002")
    broken = get_scans_root() / "scan_001"
    broken.mkdir()
    (broken / "scan_data.json").write_text("not json", encoding="utf-8")

    result = runner.invoke(app, ["db", "import"])

    assert result.exit_code == 0
    assert "Imported: 1" in result.output
    assert "Damaged: 1" in result.output
    assert "Skipped scan_001" in result.output


def test_a_broken_database_exits_4_with_a_clear_message() -> None:
    path = get_database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("this is not a database " * 20, encoding="utf-8")

    result = runner.invoke(app, ["db", "import"])

    assert result.exit_code == 4
    assert "Cannot import" in result.output
    assert result.exception is None or isinstance(result.exception, SystemExit)


def test_no_saved_scans_says_so() -> None:
    result = runner.invoke(app, ["db", "import"])

    assert result.exit_code == 0
    assert "Nothing to import" in result.output


def test_the_db_group_lists_import() -> None:
    result = runner.invoke(app, ["db", "--help"])

    assert result.exit_code == 0
    assert "import" in result.output
