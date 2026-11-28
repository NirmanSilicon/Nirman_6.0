"""Tests for the findings summary and the order of the attention list."""

from ghostsight.reporting.formatters import format_final_report
from ghostsight.reporting.models import (
    Finding,
    FindingStatus,
    ScanResult,
    Service,
)

GLANCE = "FINDINGS AT A GLANCE"
ATTENTION = "WHAT NEEDS ATTENTION"
NEXT_STEPS = "RECOMMENDED NEXT STEPS"


def make_finding(
    title: str = "Example finding",
    severity: str = "medium",
    score: float | None = 5.0,
    status: FindingStatus = FindingStatus.POTENTIAL,
    service: str = "port 22/tcp",
) -> Finding:
    """Return one finding."""
    return Finding(
        title=title,
        description="Demonstration only.",
        severity=severity,
        confidence=0.0,
        status=status,
        cve_ids=["CVE-2024-0001"],
        cvss_score=score,
        evidence=[],
        remediation="Update the software.",
        affected_service=service,
    )


def render(findings: list[Finding]) -> str:
    """Return the final report for a small scan holding the findings."""
    scan = ScanResult(
        target="192.0.2.10",
        scan_id="test-001",
        profile="low-noise",
        started_at="2026-01-01T00:00:00+00:00",
        finished_at="2026-01-01T00:01:00+00:00",
        duration_seconds=60.0,
        scanner="nmap",
        authorised=True,
        notes=[],
        services=[
            Service(
                host="192.0.2.10",
                port=22,
                protocol="tcp",
                name="ssh",
                version="OpenSSH 9.6p1",
            )
        ],
        findings=findings,
    )
    return format_final_report(scan)


def section(report: str, start: str, end: str) -> str:
    """Return the text between two headings."""
    return report.split(start, 1)[1].split(end, 1)[0]


def glance_lines(findings: list[Finding]) -> list[str]:
    """Return the lines of the summary section."""
    return section(render(findings), GLANCE, ATTENTION).splitlines()


def assert_in_order(text: str, items: list[str]) -> None:
    """Check that each item appears in text in the order given."""
    positions = [text.index(item) for item in items]
    assert positions == sorted(positions)


def test_summary_section_is_present() -> None:
    assert GLANCE in render([make_finding()])


def test_summary_sits_between_found_and_attention() -> None:
    report = render([make_finding()])
    assert report.index("WHAT WAS FOUND") < report.index(GLANCE)
    assert report.index(GLANCE) < report.index(ATTENTION)


def test_counts_are_given_per_service() -> None:
    lines = glance_lines(
        [
            make_finding(severity="critical"),
            make_finding(severity="high"),
            make_finding(severity="high"),
            make_finding(severity="medium", service="port 631/tcp"),
        ]
    )
    assert "  port 22/tcp: 3 findings" in lines
    assert "    Severity : 1 critical, 2 high" in lines
    assert "  port 631/tcp: 1 finding" in lines


def test_status_counts_are_shown() -> None:
    lines = glance_lines(
        [
            make_finding(),
            make_finding(
                severity="unknown", score=None, status=FindingStatus.UNKNOWN
            ),
        ]
    )
    assert "    Status   : 1 potential, 1 unknown" in lines


def test_unrecognised_severity_is_counted_as_not_rated() -> None:
    lines = glance_lines(
        [
            make_finding(severity=" HIGH "),
            make_finding(severity="unknown"),
            make_finding(severity="banana"),
        ]
    )
    assert "    Severity : 1 high, 2 not rated" in lines


def test_severity_counts_run_from_critical_to_low() -> None:
    lines = glance_lines(
        [
            make_finding(severity="low"),
            make_finding(severity="medium"),
            make_finding(severity="high"),
            make_finding(severity="critical"),
        ]
    )
    expected = "    Severity : 1 critical, 1 high, 1 medium, 1 low"
    assert expected in lines


def test_attention_list_puts_highest_severity_first() -> None:
    report = render(
        [
            make_finding(title="Low one", severity="low"),
            make_finding(title="Medium one", severity="medium"),
            make_finding(title="Critical one", severity="critical"),
            make_finding(title="High one", severity="high"),
        ]
    )
    attention = section(report, ATTENTION, NEXT_STEPS)
    assert_in_order(
        attention, ["Critical one", "High one", "Medium one", "Low one"]
    )


def test_same_severity_puts_higher_score_first() -> None:
    report = render(
        [
            make_finding(title="High score 7.5", severity="high", score=7.5),
            make_finding(title="High score 8.8", severity="high", score=8.8),
        ]
    )
    attention = section(report, ATTENTION, NEXT_STEPS)
    assert_in_order(attention, ["High score 8.8", "High score 7.5"])


def test_equal_findings_keep_their_stored_order() -> None:
    report = render(
        [
            make_finding(title="First medium"),
            make_finding(title="Second medium"),
        ]
    )
    attention = section(report, ATTENTION, NEXT_STEPS)
    assert_in_order(attention, ["First medium", "Second medium"])


def test_unrated_findings_are_listed_last() -> None:
    report = render(
        [
            make_finding(
                title="Could not check",
                severity="unknown",
                score=None,
                status=FindingStatus.UNKNOWN,
            ),
            make_finding(title="Low one", severity="low"),
        ]
    )
    attention = section(report, ATTENTION, NEXT_STEPS)
    assert_in_order(attention, ["Low one", "Could not check"])


def test_summary_says_a_version_match_is_not_proof() -> None:
    report = render([make_finding()])
    assert "not proof" in section(report, GLANCE, ATTENTION)


def test_no_summary_when_there_are_no_findings() -> None:
    assert GLANCE not in render([])


def test_false_positives_are_not_counted() -> None:
    lines = glance_lines(
        [
            make_finding(),
            make_finding(status=FindingStatus.FALSE_POSITIVE),
        ]
    )
    assert "  port 22/tcp: 1 finding" in lines


def test_service_text_is_cleaned() -> None:
    report = render([make_finding(service="port 22/tcp\nINJECTED\x1b[31m")])
    assert "\x1b" not in report
    assert not any(line.startswith("INJECTED") for line in report.splitlines())


def test_missing_service_gets_a_plain_label() -> None:
    lines = glance_lines([make_finding(service="")])
    assert "  service not recorded: 1 finding" in lines
