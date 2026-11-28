"""Tests for how the final report shows findings and advice."""

from ghostsight.reporting.formatters import format_final_report
from ghostsight.reporting.models import (
    Finding,
    FindingStatus,
    ScanResult,
    Service,
)

ADVICE = "Update the software."


def make_finding(
    title: str = "Example finding",
    severity: str = "medium",
    remediation: str = ADVICE,
) -> Finding:
    """Return one potential finding."""
    return Finding(
        title=title,
        description="Demonstration only.",
        severity=severity,
        confidence=0.5,
        status=FindingStatus.POTENTIAL,
        cve_ids=["CVE-2024-0001"],
        cvss_score=5.3,
        evidence=["Banner: OpenSSH 8.9p1"],
        remediation=remediation,
        affected_service="ssh",
    )


def make_scan(findings: list[Finding]) -> ScanResult:
    """Return a small scan holding the given findings."""
    return ScanResult(
        target="192.0.2.10",
        scan_id="test-001",
        profile="low-noise",
        started_at="2026-01-01T00:00:00+00:00",
        finished_at="2026-01-01T00:01:00+00:00",
        duration_seconds=60.0,
        scanner="nmap",
        authorised=True,
        notes=["Example note."],
        services=[
            Service(
                host="192.0.2.10",
                port=22,
                protocol="tcp",
                name="ssh",
                version="OpenSSH 8.9p1",
            )
        ],
        findings=findings,
    )


def advice_lines(report: str) -> list[str]:
    """Return the report lines that contain the test advice sentence."""
    return [line for line in report.splitlines() if ADVICE in line]


def test_same_advice_is_printed_once_with_a_count() -> None:
    findings = [make_finding(title=f"Finding {n}") for n in range(3)]

    report = format_final_report(make_scan(findings))

    lines = advice_lines(report)
    assert len(lines) == 1
    assert "applies to 3 findings" in lines[0]


def test_single_advice_has_no_count() -> None:
    report = format_final_report(make_scan([make_finding()]))

    assert advice_lines(report) == [f"  - {ADVICE}"]
    assert "applies to" not in report


def test_different_advice_is_printed_in_first_seen_order() -> None:
    findings = [
        make_finding(title="First", remediation="Do the first thing."),
        make_finding(title="Second", remediation="Do the second thing."),
        make_finding(title="Third", remediation="Do the first thing."),
    ]

    report = format_final_report(make_scan(findings))

    assert report.count("Do the first thing.") == 1
    assert report.count("Do the second thing.") == 1
    assert report.index("Do the first thing.") < report.index("Do the second thing.")


def test_unknown_severity_is_labelled_as_unknown() -> None:
    report = format_final_report(make_scan([make_finding(severity="unknown")]))

    assert "[Severity unknown]" in report
    assert "[Not detected]" not in report


def test_known_severity_label_is_unchanged() -> None:
    report = format_final_report(make_scan([make_finding(severity="high")]))

    assert "[high] Example finding" in report


def test_blank_advice_falls_back_to_the_review_sentence() -> None:
    report = format_final_report(make_scan([make_finding(remediation="  ")]))

    assert "Review the findings and confirm them before acting." in report
