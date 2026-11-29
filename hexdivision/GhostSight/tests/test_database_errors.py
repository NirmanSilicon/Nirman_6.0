"""A broken database stops a save with a clear message and exit code 4."""

from pathlib import Path

from typer.testing import CliRunner

from ghostsight.database.scan_sync import get_database_path
from ghostsight.intelligence.ai_explanation import AiExplanation
from ghostsight.intelligence.analysis import Analysis
from ghostsight.main import app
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

runner = CliRunner()

DATABASE_EXIT_CODE = 4


def store_scan() -> Path:
    """Save a real scan folder (and database) in the throwaway home."""
    scan = ScanResult(
        target="127.0.0.1",
        scan_id="db-error-1",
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
        analysis_performed=True,
    )
    return generate_scan_reports(scan).directory


def break_database() -> None:
    get_database_path().write_text(
        "this is not a database " * 20, encoding="utf-8"
    )


def snapshot(directory: Path) -> dict[str, bytes]:
    return {
        item.name: item.read_bytes() for item in sorted(directory.iterdir())
    }


def fake_analysis(services, load_cache) -> Analysis:
    finding = Finding(
        title="CVE-2024-0001: a:b 1.0 may be affected",
        status=FindingStatus.POTENTIAL,
        cve_ids=["CVE-2024-0001"],
        cvss_score=7.5,
        severity="high",
        affected_service="port 22/tcp",
    )
    return Analysis(
        findings=(finding,),
        notes=("CVE records checked: 3.",),
        services_checked=1,
    )


def fake_explanation(prompt: str, model: str) -> AiExplanation:
    return AiExplanation(
        summary="Port 22 is open and worth checking.",
        next_steps=["Check for updates."],
    )


def assert_database_refusal(result) -> None:
    assert result.exit_code == DATABASE_EXIT_CODE
    assert "database" in result.output.lower()


def test_analyse_save_stops_and_changes_nothing(monkeypatch) -> None:
    directory = store_scan()
    break_database()
    before = snapshot(directory)
    monkeypatch.setattr("ghostsight.main.analyse_services", fake_analysis)

    result = runner.invoke(app, ["analyse", "--save"])

    assert_database_refusal(result)
    assert snapshot(directory) == before


def test_explain_save_stops_and_changes_nothing(monkeypatch) -> None:
    directory = store_scan()
    break_database()
    before = snapshot(directory)
    monkeypatch.setattr(
        "ghostsight.main.generate_explanation", fake_explanation
    )

    result = runner.invoke(app, ["explain", "--save"])

    assert_database_refusal(result)
    assert snapshot(directory) == before


def test_report_stops_before_writing_any_file() -> None:
    get_database_path().parent.mkdir(parents=True)
    break_database()

    result = runner.invoke(app, ["report"])

    assert_database_refusal(result)
    assert not list(get_scans_root().glob("*/scan_data.json"))
