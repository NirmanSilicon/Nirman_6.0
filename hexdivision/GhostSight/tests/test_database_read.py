"""analyse and explain read the scan from the database, not the JSON file."""

from pathlib import Path

import pytest
from typer.testing import CliRunner

from ghostsight.database.scan_sync import get_database_path
from ghostsight.intelligence.ai_explanation import AiExplanation
from ghostsight.intelligence.analysis import Analysis
from ghostsight.main import app
from ghostsight.reporting.generator import generate_scan_reports
from ghostsight.reporting.models import (
    Finding,
    FindingStatus,
    ScanResult,
    Service,
)

runner = CliRunner()

COMMANDS = ["analyse", "explain"]


def fake_analysis(services, load_cache) -> Analysis:
    return Analysis(findings=(), notes=(), services_checked=1)


def fake_explanation(prompt: str, model: str) -> AiExplanation:
    return AiExplanation(
        summary="Port 22 is open and worth checking.",
        next_steps=["Check for updates."],
    )


@pytest.fixture(autouse=True)
def fakes(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("ghostsight.main.analyse_services", fake_analysis)
    monkeypatch.setattr(
        "ghostsight.main.generate_explanation", fake_explanation
    )


def store_scan() -> Path:
    """Save a real scan folder (and database row) in the throwaway home."""
    scan = ScanResult(
        target="127.0.0.1",
        scan_id="read-1",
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


@pytest.mark.parametrize("command", COMMANDS)
def test_command_reads_the_database_not_the_file(command: str) -> None:
    directory = store_scan()
    (directory / "scan_data.json").write_text("not json", encoding="utf-8")

    result = runner.invoke(app, [command])

    assert result.exit_code == 0


@pytest.mark.parametrize("command", COMMANDS)
def test_scan_missing_from_the_database_says_to_import(command: str) -> None:
    store_scan()
    get_database_path().unlink()

    result = runner.invoke(app, [command])

    assert result.exit_code == 4
    assert "ghostsight db import" in result.output


@pytest.mark.parametrize("command", COMMANDS)
def test_broken_database_exits_4_with_a_clear_message(command: str) -> None:
    store_scan()
    get_database_path().write_text(
        "this is not a database " * 20, encoding="utf-8"
    )

    result = runner.invoke(app, [command])

    assert result.exit_code == 4
    assert "database" in result.output.lower()
