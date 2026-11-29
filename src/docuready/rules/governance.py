"""Scheme governance and rule-version intelligence for DocuReady.

Ensures scheme rules are tracked with explicit provenance, approval states,
effective-date windows, and non-auto-activating draft updates so that
unverified, secondary-source, conflicting, or expired rules never bind
deterministic compliance decisions.
"""

from __future__ import annotations

from dataclasses import dataclass, fields, replace
from datetime import date, datetime
from enum import Enum
from typing import Any, Dict, List, Optional, Tuple, Union


class ApprovalState(str, Enum):
    """Governance verification state of a scheme rule version."""

    OFFICIAL_SOURCE_VERIFIED = "OFFICIAL_SOURCE_VERIFIED"
    SECONDARY_SOURCE_ONLY = "SECONDARY_SOURCE_ONLY"
    UNVERIFIED = "UNVERIFIED"
    EXPIRED = "EXPIRED"
    CONFLICTING = "CONFLICTING"
    HUMAN_REVIEW_REQUIRED = "HUMAN_REVIEW_REQUIRED"


def _normalize_date(value: Optional[Union[date, datetime, str]]) -> Optional[date]:
    """Normalize a date, datetime, or ISO-8601 date string to a ``date``."""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        return date.fromisoformat(value.strip())
    raise TypeError(
        f"Expected date, datetime, ISO date string, or None; got {type(value).__name__}"
    )


@dataclass(frozen=True)
class SchemeRuleVersion:
    """Immutable versioned metadata record for a scheme compliance rule."""

    scheme_id: str
    rule_id: str
    version: str
    source_url: str
    issuing_authority: str
    clause_ref: str
    effective_from: Optional[date]
    effective_to: Optional[date]
    approval_state: ApprovalState = ApprovalState.UNVERIFIED
    approved_by: Optional[str] = None
    approved_at: Optional[Union[date, datetime]] = None
    summary: str = ""

    def __post_init__(self) -> None:
        for attr in ("scheme_id", "rule_id", "version"):
            val = getattr(self, attr)
            if not isinstance(val, str) or not val.strip():
                raise ValueError(f"{attr} must be a non-empty string")

        if not isinstance(self.approval_state, ApprovalState):
            object.__setattr__(
                self, "approval_state", ApprovalState(self.approval_state)
            )

        norm_from = _normalize_date(self.effective_from)
        norm_to = _normalize_date(self.effective_to)
        if norm_from is not None and norm_to is not None and norm_from > norm_to:
            raise ValueError(
                f"Effective window invalid: effective_from ({norm_from}) "
                f"is after effective_to ({norm_to})"
            )


class SchemeGovernanceRegistry:
    """In-memory governance registry enforcing explicit rule approval and versioning."""

    def __init__(self) -> None:
        self._versions: Dict[Tuple[str, str], List[SchemeRuleVersion]] = {}
        self._active: Dict[Tuple[str, str], str] = {}

    def register_draft_version(
        self, rule_version: SchemeRuleVersion
    ) -> SchemeRuleVersion:
        """Register a candidate or updated rule version without activating it.

        Existing ``active_version`` for ``(scheme_id, rule_id)`` remains unchanged.
        """
        key = (rule_version.scheme_id, rule_version.rule_id)
        history = self._versions.setdefault(key, [])
        if any(existing.version == rule_version.version for existing in history):
            raise ValueError(
                f"Rule version {rule_version.scheme_id}/{rule_version.rule_id}"
                f"@{rule_version.version} is already registered"
            )
        history.append(rule_version)
        return rule_version

    def get_active_version(
        self, scheme_id: str, rule_id: str
    ) -> Optional[SchemeRuleVersion]:
        """Return the currently active ``SchemeRuleVersion``, or ``None``."""
        key = (scheme_id, rule_id)
        active_ver = self._active.get(key)
        if active_ver is None:
            return None
        for entry in self._versions.get(key, ()):
            if entry.version == active_ver:
                return entry
        return None

    def approve_and_activate(
        self,
        scheme_id: str,
        rule_id: str,
        version: str,
        approver: str,
        as_of: Optional[Union[date, datetime]] = None,
    ) -> SchemeRuleVersion:
        """Explicitly approve and activate a registered rule version.

        Activation succeeds only when:
        - The version is registered,
        - ``approver`` is non-empty,
        - ``approval_state == ApprovalState.OFFICIAL_SOURCE_VERIFIED``, and
        - The rule version is not expired relative to ``as_of``.
        """
        if not isinstance(approver, str) or not approver.strip():
            raise ValueError("approver must be a non-empty string")

        key = (scheme_id, rule_id)
        history = self._versions.get(key)
        if not history:
            raise ValueError(
                f"No versions registered for rule {scheme_id}/{rule_id}"
            )

        target_idx: Optional[int] = None
        candidate: Optional[SchemeRuleVersion] = None
        for idx, entry in enumerate(history):
            if entry.version == version:
                target_idx = idx
                candidate = entry
                break

        if candidate is None or target_idx is None:
            raise ValueError(
                f"Rule version {scheme_id}/{rule_id}@{version} is not registered"
            )

        if candidate.approval_state != ApprovalState.OFFICIAL_SOURCE_VERIFIED:
            raise PermissionError(
                f"Cannot activate {scheme_id}/{rule_id}@{version}: "
                f"approval_state is {candidate.approval_state.value}, "
                f"expected {ApprovalState.OFFICIAL_SOURCE_VERIFIED.value}"
            )

        as_of_date = _normalize_date(as_of)
        eff_to = _normalize_date(candidate.effective_to)
        if as_of_date is not None and eff_to is not None and as_of_date > eff_to:
            raise ValueError(
                f"Cannot activate expired rule version {scheme_id}/{rule_id}@{version}: "
                f"effective_to ({eff_to}) is before as_of ({as_of_date})"
            )

        approved_record = replace(
            candidate,
            approved_by=approver.strip(),
            approved_at=as_of,
        )
        history[target_idx] = approved_record
        self._active[key] = approved_record.version
        return approved_record

    def is_binding_allowed(
        self,
        scheme_id: str,
        rule_id: str,
        as_of: Optional[Union[date, datetime]] = None,
    ) -> bool:
        """Return ``True`` only when the active version is officially verified and effective."""
        active = self.get_active_version(scheme_id, rule_id)
        if active is None:
            return False
        if active.approval_state != ApprovalState.OFFICIAL_SOURCE_VERIFIED:
            return False

        as_of_date = _normalize_date(as_of)
        eff_from = _normalize_date(active.effective_from)
        eff_to = _normalize_date(active.effective_to)
        if as_of_date is None:
            return eff_from is None and eff_to is None
        if eff_from is not None and as_of_date < eff_from:
            return False
        if eff_to is not None and as_of_date > eff_to:
            return False
        return True

    def get_history(self, scheme_id: str, rule_id: str) -> List[SchemeRuleVersion]:
        """Return all registered versions for ``(scheme_id, rule_id)`` in registration order."""
        return list(self._versions.get((scheme_id, rule_id), ()))

    @staticmethod
    def compare_versions(
        v1: SchemeRuleVersion, v2: SchemeRuleVersion
    ) -> Dict[str, Any]:
        """Compute a structured field-level diff between two ``SchemeRuleVersion`` records."""
        changed_fields: Dict[str, Dict[str, Any]] = {}
        unchanged_fields: List[str] = []

        for f in fields(SchemeRuleVersion):
            if f.name == "version":
                continue
            val1 = getattr(v1, f.name)
            val2 = getattr(v2, f.name)
            if val1 != val2:
                changed_fields[f.name] = {"from": val1, "to": val2}
            else:
                unchanged_fields.append(f.name)

        return {
            "scheme_id": v1.scheme_id if v1.scheme_id == v2.scheme_id else f"{v1.scheme_id} -> {v2.scheme_id}",
            "rule_id": v1.rule_id if v1.rule_id == v2.rule_id else f"{v1.rule_id} -> {v2.rule_id}",
            "from_version": v1.version,
            "to_version": v2.version,
            "changed_fields": changed_fields,
            "unchanged_fields": unchanged_fields,
            "has_changes": bool(changed_fields),
            "approval_state_changed": v1.approval_state != v2.approval_state,
            "effective_window_changed": (
                _normalize_date(v1.effective_from) != _normalize_date(v2.effective_from)
                or _normalize_date(v1.effective_to) != _normalize_date(v2.effective_to)
            ),
        }


__all__ = [
    "ApprovalState",
    "SchemeRuleVersion",
    "SchemeGovernanceRegistry",
]
