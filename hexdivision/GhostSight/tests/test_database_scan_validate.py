"""The scan and validate save sites stop cleanly on a broken database."""

from pathlib import Path

import pytest
from typer.testing import CliRunner

import ghostsight.main as cli
from ghostsight.database.scan_sync import get_database_path
from ghostsight.integrations import metasploit_rpc as rpc
from ghostsight.integrations.nmap_parser import ParsedScan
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
from ghostsight.security.policy import default_policy_path
from ghostsight.security.scope_manager import default_scope_path
from ghostsight.validation.check_run import CheckRun
from ghostsight.validation.status_rules import CheckOutcome
from ghostsight.validation.validation_apply import CheckResult

runner = CliRunner()

TARGET = "10.0.0.5"
MODULE = "auxiliary/scanner/smb/smb_ms17_010"
DATABASE_EXIT_CODE = 4


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def break_database() -> None:
    write(get_database_path(), "this is not a database " * 20)


def snapshot(directory: Path) -> dict[str, bytes]:
    return {
        item.name: item.read_bytes() for item in sorted(directory.iterdir())
    }


def assert_database_refusal(result) -> None:
    assert result.exit_code == DATABASE_EXIT_CODE
    assert "database" in result.output.lower()


def fake_nmap(*args: object, **kwargs: object) -> ParsedScan:
    return ParsedScan(
        services=[
            Service(
                host="127.0.0.1",
                port=22,
                protocol="tcp",
                name="ssh",
                version="OpenSSH 9.6p1",
                extra_info="",
            )
        ],
        hosts_up=1,
        hosts_total=1,
        elapsed_seconds=1.0,
        nmap_version="7.94SVN",
        completed=True,
    )


def test_scan_stops_on_a_broken_database(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr("ghostsight.scanner.run_nmap", fake_nmap)
    write(default_scope_path(), '[scope]\nallowed = ["127.0.0.1"]\n')
    break_database()

    result = runner.invoke(app, ["scan", "--target", "127.0.0.1"])

    assert_database_refusal(result)
    assert not list(get_scans_root().glob("*/scan_data.json"))


def test_validate_save_stops_on_a_broken_database(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(rpc.PASSWORD_ENV, "test-password")

    def fake_run(settings: object, target: str, plan: tuple) -> CheckRun:
        result = CheckResult(0, MODULE, CheckOutcome.VULNERABLE)
        return CheckRun(results=(result,), skipped=())

    def no_lookup(*args: object, **kwargs: object) -> None:
        raise AssertionError("a lookup was made outside the check runner")

    monkeypatch.setattr(cli, "run_planned_checks", fake_run)
    monkeypatch.setattr(cli, "find_candidates", no_lookup)
    write(default_scope_path(), f'[scope]\nallowed = ["{TARGET}"]\n')
    write(
        default_policy_path(),
        "[policy]\nmax_target_addresses = 1024\n\n"
        f'[lab]\nallowed = ["{TARGET}"]\n',
    )
    scan = ScanResult(
        target=TARGET,
        scan_id="confirm-db-1",
        scanner="nmap",
        services=[
            Service(host=TARGET, port=445, protocol="tcp", name="microsoft-ds")
        ],
        findings=[
            Finding(
                title="CVE-2017-0144: smb may be affected",
                status=FindingStatus.POTENTIAL,
                cve_ids=["CVE-2017-0144"],
                affected_service="port 445/tcp",
            )
        ],
    )
    directory = generate_scan_reports(scan).directory
    break_database()
    before = snapshot(directory)

    result = runner.invoke(app, ["validate", "--confirm"])

    assert_database_refusal(result)
    assert snapshot(directory) == before
