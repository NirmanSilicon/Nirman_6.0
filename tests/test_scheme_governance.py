"""Tests for Scheme Governance & Rule-Version Intelligence."""

from dataclasses import FrozenInstanceError
from datetime import date, datetime

import pytest

from docuready.rules.governance import (
    ApprovalState,
    SchemeGovernanceRegistry,
    SchemeRuleVersion,
)


def _make_rule_version(
    *,
    scheme_id: str = "odisha_pms",
    rule_id: str = "RULE-INCOME-CEILING",
    version: str = "1.0.0",
    source_url: str = "https://scholarship.odisha.gov.in/guidelines/2026.pdf",
    issuing_authority: str = "ST & SC Development Department, Govt of Odisha",
    clause_ref: str = "Clause 4.2(a)",
    effective_from: date | None = date(2026, 4, 1),
    effective_to: date | None = date(2027, 3, 31),
    approval_state: ApprovalState = ApprovalState.OFFICIAL_SOURCE_VERIFIED,
    approved_by: str | None = None,
    approved_at: date | datetime | None = None,
    summary: str = "Family annual income must not exceed INR 2,50,000.",
) -> SchemeRuleVersion:
    return SchemeRuleVersion(
        scheme_id=scheme_id,
        rule_id=rule_id,
        version=version,
        source_url=source_url,
        issuing_authority=issuing_authority,
        clause_ref=clause_ref,
        effective_from=effective_from,
        effective_to=effective_to,
        approval_state=approval_state,
        approved_by=approved_by,
        approved_at=approved_at,
        summary=summary,
    )


def test_approval_state_enum_members() -> None:
    expected = {
        "OFFICIAL_SOURCE_VERIFIED",
        "SECONDARY_SOURCE_ONLY",
        "UNVERIFIED",
        "EXPIRED",
        "CONFLICTING",
        "HUMAN_REVIEW_REQUIRED",
    }
    assert {state.value for state in ApprovalState} == expected


def test_scheme_rule_version_is_frozen_and_validates_invariants() -> None:
    rv = _make_rule_version()
    with pytest.raises(FrozenInstanceError):
        rv.summary = "mutated"  # type: ignore[misc]

    with pytest.raises(ValueError):
        _make_rule_version(scheme_id="   ")

    with pytest.raises(ValueError):
        _make_rule_version(
            effective_from=date(2026, 12, 1),
            effective_to=date(2026, 1, 1),
        )


def test_draft_registration_does_not_auto_activate() -> None:
    registry = SchemeGovernanceRegistry()
    v1 = _make_rule_version(
        version="1.0.0",
        approval_state=ApprovalState.OFFICIAL_SOURCE_VERIFIED,
    )
    registry.register_draft_version(v1)

    assert registry.get_active_version("odisha_pms", "RULE-INCOME-CEILING") is None
    assert (
        registry.is_binding_allowed(
            "odisha_pms", "RULE-INCOME-CEILING", as_of=date(2026, 11, 29)
        )
        is False
    )

    # Explicitly activate v1
    activated = registry.approve_and_activate(
        "odisha_pms",
        "RULE-INCOME-CEILING",
        "1.0.0",
        approver="governance-officer-1",
        as_of=date(2026, 11, 29),
    )
    assert activated.approved_by == "governance-officer-1"
    assert registry.get_active_version("odisha_pms", "RULE-INCOME-CEILING") == activated

    # Registering a newer source update v2 MUST NOT overwrite active_version
    v2 = _make_rule_version(
        version="2.0.0",
        approval_state=ApprovalState.OFFICIAL_SOURCE_VERIFIED,
        summary="Updated ceiling INR 3,00,000.",
    )
    registry.register_draft_version(v2)

    active = registry.get_active_version("odisha_pms", "RULE-INCOME-CEILING")
    assert active is not None
    assert active.version == "1.0.0"
    assert len(registry.get_history("odisha_pms", "RULE-INCOME-CEILING")) == 2


def test_duplicate_version_registration_rejected() -> None:
    registry = SchemeGovernanceRegistry()
    v1 = _make_rule_version(version="1.0.0")
    registry.register_draft_version(v1)
    with pytest.raises(ValueError):
        registry.register_draft_version(v1)


@pytest.mark.parametrize(
    "disallowed_state",
    [
        ApprovalState.SECONDARY_SOURCE_ONLY,
        ApprovalState.UNVERIFIED,
        ApprovalState.EXPIRED,
        ApprovalState.CONFLICTING,
        ApprovalState.HUMAN_REVIEW_REQUIRED,
    ],
)
def test_non_verified_states_cannot_be_activated(disallowed_state: ApprovalState) -> None:
    registry = SchemeGovernanceRegistry()
    draft = _make_rule_version(version="1.0.0", approval_state=disallowed_state)
    registry.register_draft_version(draft)

    with pytest.raises(PermissionError):
        registry.approve_and_activate(
            "odisha_pms",
            "RULE-INCOME-CEILING",
            "1.0.0",
            approver="policy-reviewer",
            as_of=date(2026, 11, 29),
        )

    assert registry.get_active_version("odisha_pms", "RULE-INCOME-CEILING") is None
    assert (
        registry.is_binding_allowed(
            "odisha_pms", "RULE-INCOME-CEILING", as_of=date(2026, 11, 29)
        )
        is False
    )


def test_explicit_approver_and_registration_required() -> None:
    registry = SchemeGovernanceRegistry()
    v1 = _make_rule_version(version="1.0.0")
    registry.register_draft_version(v1)

    with pytest.raises(ValueError):
        registry.approve_and_activate(
            "odisha_pms",
            "RULE-INCOME-CEILING",
            "1.0.0",
            approver="   ",
            as_of=date(2026, 11, 29),
        )

    with pytest.raises(ValueError):
        registry.approve_and_activate(
            "odisha_pms",
            "RULE-INCOME-CEILING",
            "9.9.9",
            approver="policy-reviewer",
            as_of=date(2026, 11, 29),
        )

    with pytest.raises(ValueError):
        registry.approve_and_activate(
            "unknown_scheme",
            "RULE-UNKNOWN",
            "1.0.0",
            approver="policy-reviewer",
            as_of=date(2026, 11, 29),
        )


def test_expired_rule_cannot_activate_and_stops_binding_after_effective_to() -> None:
    registry = SchemeGovernanceRegistry()
    expired_draft = _make_rule_version(
        version="0.9.0",
        effective_from=date(2025, 4, 1),
        effective_to=date(2026, 3, 31),
        approval_state=ApprovalState.OFFICIAL_SOURCE_VERIFIED,
    )
    registry.register_draft_version(expired_draft)

    with pytest.raises(ValueError):
        registry.approve_and_activate(
            "odisha_pms",
            "RULE-INCOME-CEILING",
            "0.9.0",
            approver="policy-reviewer",
            as_of=date(2026, 11, 29),
        )

    # Activate within window, then verify binding turns False once as_of passes effective_to
    current = _make_rule_version(
        version="1.0.0",
        effective_from=date(2026, 4, 1),
        effective_to=date(2027, 3, 31),
        approval_state=ApprovalState.OFFICIAL_SOURCE_VERIFIED,
    )
    registry.register_draft_version(current)
    registry.approve_and_activate(
        "odisha_pms",
        "RULE-INCOME-CEILING",
        "1.0.0",
        approver="policy-reviewer",
        as_of=date(2026, 4, 1),
    )

    assert registry.is_binding_allowed("odisha_pms", "RULE-INCOME-CEILING", date(2026, 3, 31)) is False
    assert registry.is_binding_allowed("odisha_pms", "RULE-INCOME-CEILING", date(2026, 4, 1)) is True
    assert registry.is_binding_allowed("odisha_pms", "RULE-INCOME-CEILING", date(2027, 3, 31)) is True
    assert registry.is_binding_allowed("odisha_pms", "RULE-INCOME-CEILING", date(2027, 4, 1)) is False


def test_future_effective_rule_preapproved_does_not_bind_until_effective_from() -> None:
    registry = SchemeGovernanceRegistry()
    future_rule = _make_rule_version(
        version="2.0.0",
        effective_from=date(2027, 4, 1),
        effective_to=None,
        approval_state=ApprovalState.OFFICIAL_SOURCE_VERIFIED,
    )
    registry.register_draft_version(future_rule)
    registry.approve_and_activate(
        "odisha_pms",
        "RULE-INCOME-CEILING",
        "2.0.0",
        approver="director-welfare",
        as_of=date(2026, 11, 29),
    )

    assert registry.is_binding_allowed("odisha_pms", "RULE-INCOME-CEILING", date(2026, 11, 29)) is False
    assert registry.is_binding_allowed("odisha_pms", "RULE-INCOME-CEILING", date(2027, 4, 1)) is True
    assert registry.is_binding_allowed("odisha_pms", "RULE-INCOME-CEILING", date(2030, 1, 1)) is True


def test_history_and_compare_versions_diffing() -> None:
    registry = SchemeGovernanceRegistry()
    v1 = _make_rule_version(
        version="1.0.0",
        clause_ref="Clause 4.2(a)",
        effective_from=date(2025, 4, 1),
        effective_to=date(2026, 3, 31),
        approval_state=ApprovalState.OFFICIAL_SOURCE_VERIFIED,
        summary="Income ceiling INR 2,50,000.",
    )
    v2 = _make_rule_version(
        version="2.0.0",
        clause_ref="Clause 4.2(b)",
        effective_from=date(2026, 4, 1),
        effective_to=date(2027, 3, 31),
        approval_state=ApprovalState.HUMAN_REVIEW_REQUIRED,
        summary="Proposed ceiling revision INR 3,00,000.",
    )
    registry.register_draft_version(v1)
    registry.register_draft_version(v2)

    history = registry.get_history("odisha_pms", "RULE-INCOME-CEILING")
    assert [entry.version for entry in history] == ["1.0.0", "2.0.0"]
    # Returned history must be a defensive copy
    history.clear()
    assert len(registry.get_history("odisha_pms", "RULE-INCOME-CEILING")) == 2

    diff = registry.compare_versions(v1, v2)
    assert diff["from_version"] == "1.0.0"
    assert diff["to_version"] == "2.0.0"
    assert diff["has_changes"] is True
    assert diff["approval_state_changed"] is True
    assert diff["effective_window_changed"] is True
    assert diff["changed_fields"]["clause_ref"] == {
        "from": "Clause 4.2(a)",
        "to": "Clause 4.2(b)",
    }
    assert diff["changed_fields"]["summary"] == {
        "from": "Income ceiling INR 2,50,000.",
        "to": "Proposed ceiling revision INR 3,00,000.",
    }
    assert "scheme_id" in diff["unchanged_fields"]
    assert "rule_id" in diff["unchanged_fields"]

    # Identical content with different version label has no content changes
    v1_clone = _make_rule_version(version="1.0.1")
    v1_base = _make_rule_version(version="1.0.0")
    no_diff = registry.compare_versions(v1_base, v1_clone)
    assert no_diff["has_changes"] is False
    assert no_diff["changed_fields"] == {}
