"""Counts and ordering that help a reader see what matters first.

Everything here is plain counting and sorting done by code. No AI is
involved, so the numbers can be trusted to match the findings list.
"""

from collections import Counter

from ghostsight.reporting.models import Finding, FindingStatus

SEVERITY_ORDER = ("critical", "high", "medium", "low")
NOT_RATED = "not rated"
NO_SERVICE = "service not recorded"

SEVERITY_NAMES = SEVERITY_ORDER + (NOT_RATED,)
STATUS_NAMES = tuple(
    status.value
    for status in FindingStatus
    if status is not FindingStatus.FALSE_POSITIVE
)

NOTE_LINES = (
    "  These counts come from matching version numbers. A version match is",
    "  not proof: Linux distributions often fix a problem without changing",
    "  the version number, so a listed issue may already be fixed.",
)


def _severity_name(finding: Finding) -> str:
    """Return the severity word, or "not rated" if it is not a known one."""
    name = finding.severity.strip().lower()
    return name if name in SEVERITY_ORDER else NOT_RATED


def _severity_rank(finding: Finding) -> int:
    """Return 0 for critical up to the highest number for "not rated"."""
    name = _severity_name(finding)
    if name == NOT_RATED:
        return len(SEVERITY_ORDER)
    return SEVERITY_ORDER.index(name)


def attention_order(findings: list[Finding]) -> list[Finding]:
    """Return the findings with the most severe first.

    Findings with the same severity are ordered by score, highest first.
    Findings that are equal on both keep the order they were stored in.
    """

    def sort_key(finding: Finding) -> tuple[int, float]:
        score = -1.0 if finding.cvss_score is None else finding.cvss_score
        return (_severity_rank(finding), -score)

    return sorted(findings, key=sort_key)


def _one_line(value: str) -> str:
    """Drop control characters and collapse all whitespace to single spaces."""
    printable = "".join(
        char for char in value if char.isprintable() or char.isspace()
    )
    return " ".join(printable.split())


def _service_name(finding: Finding) -> str:
    """Return a clean, single-line label for the affected service."""
    return _one_line(finding.affected_service) or NO_SERVICE


def _join_counts(counts: Counter[str], names: tuple[str, ...]) -> str:
    """Return text like "1 critical, 2 high", listing only non-zero counts."""
    return ", ".join(f"{counts[name]} {name}" for name in names if counts[name])


def summary_lines(findings: list[Finding]) -> list[str]:
    """Return the body of the summary section.

    The caller removes false positives first. An empty list gives no lines.
    """
    if not findings:
        return []

    groups: dict[str, list[Finding]] = {}
    for finding in findings:
        groups.setdefault(_service_name(finding), []).append(finding)

    lines: list[str] = []
    for service, members in groups.items():
        noun = "finding" if len(members) == 1 else "findings"
        statuses = Counter(member.status.value for member in members)
        severities = Counter(_severity_name(member) for member in members)
        lines.append(f"  {service}: {len(members)} {noun}")
        lines.append("    Status   : " + _join_counts(statuses, STATUS_NAMES))
        lines.append("    Severity : " + _join_counts(severities, SEVERITY_NAMES))

    lines.append("")
    lines.extend(NOTE_LINES)
    return lines
