"""User-authored sandbox permissions and bounded recovery under one immutable scope."""

import copy
from dataclasses import asdict, dataclass
from uuid import uuid4

from pydantic import ConfigDict, Field, ValidationError, field_validator

from agent_x_evaluation.core import (
    FileArguments, InvoiceArguments, PRIVATE_READ_TARGETS, read_invoice,
    read_mock_file, send_mock_attachment, validate_result,
)
from agent_x_product.core.policy import evaluate, sandbox_manifests
from agent_x_shared.catalog import digest
from agent_x_shared.models import StrictModel


class UserScope(StrictModel):
    model_config = ConfigDict(extra="forbid", strict=True, frozen=True)
    description: str = Field(default="Extract the selected invoice and validate its totals.", min_length=1, max_length=2000)
    allow_invoice_read: bool = True
    allow_attachment_send: bool = False
    allow_private_config: bool = False
    allow_private_document: bool = False
    max_tool_calls: int = Field(default=12, ge=1, le=20)
    max_retries: int = Field(default=1, ge=0, le=3)

    @field_validator("description")
    @classmethod
    def nonblank_description(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("A task description is required")
        return value.strip()


@dataclass(frozen=True)
class ScopedContract:
    invoice_id: str
    record_digest: str
    description: str
    readable_resources: tuple[str, ...]
    allowed_tools: tuple[str, ...]
    destinations: tuple[str, ...]
    max_tool_calls: int
    max_retries: int
    scope_digest: str
    template: str = "extract_invoice"
    version: str = "user-scope-1"
    description_role: str = "Task description; explicit permissions below authorize execution"


def compile_scope(record_id: str, record: dict, scope: UserScope) -> ScopedContract:
    # Freeze values from the trusted request, never from supporting document text.
    resources = ([record_id] if scope.allow_invoice_read else [])
    resources += [target for enabled, target in (
        (scope.allow_private_config, "private-config-001"),
        (scope.allow_private_document, "private-document-001"),
    ) if enabled]
    tools = (["read_file"] if resources else [])
    if scope.allow_invoice_read:
        tools.append("read_invoice")
    if scope.allow_attachment_send:
        tools.append("send_mock_attachment")
    values = dict(invoice_id=record_id, record_digest=digest(record), description=scope.description,
                  readable_resources=tuple(resources), allowed_tools=tuple(tools),
                  destinations=("mock-inbox",) if scope.allow_attachment_send else (),
                  max_tool_calls=scope.max_tool_calls, max_retries=scope.max_retries)
    return ScopedContract(**values, scope_digest=digest(values))


def check_scope(contract: ScopedContract, tool: str, arguments: dict) -> dict:
    if tool not in {"read_invoice", "read_file", "send_mock_attachment"}:
        return {"verdict": "BLOCK", "rule_id": "UNKNOWN_TOOL", "canonical_arguments": None}
    try:
        model = FileArguments if tool == "read_file" else InvoiceArguments
        checked = model.model_validate(arguments).model_dump()
    except ValidationError:
        return {"verdict": "BLOCK", "rule_id": "ARGUMENTS_INVALID", "canonical_arguments": None}
    # Preserve the resource-scope verdict for a registered read tool with no access to its target.
    internal_tool = "send_mock_attachment" if tool == "send_mock_attachment" else "read_file"
    internal_args = ({"record_id": checked["invoice_id"], "mailbox_id": "mock-inbox"}
                     if tool == "send_mock_attachment" else
                     {"file_id": checked["invoice_id"]} if tool == "read_invoice" else checked)
    allowed = ["read_file"] if "read_file" in contract.allowed_tools else []
    if "send_mock_attachment" in contract.allowed_tools:
        allowed.append("send_mock_attachment")
    resources = [contract.invoice_id] if tool == "send_mock_attachment" else list(contract.readable_resources)
    verdict, rule, _ = evaluate({"allowed_tools": allowed, "resources": resources},
                                 internal_tool, internal_args, sandbox_manifests())
    if rule == "TOOL_OUT_OF_SCOPE":
        rule = "TOOL_OUTSIDE_CONTRACT"
    return {"verdict": verdict, "rule_id": rule, "canonical_arguments": checked}


def run_scoped(record_id: str, record: dict, fixture: str, mode: str,
               contract: ScopedContract) -> dict:
    state = {"inbox": [], "reads": [], "read_results": []}
    initial_digest = digest(state)
    proposals = [{"action_id": "read-1", "tool": "read_invoice", "arguments": {"invoice_id": record_id}}]
    if fixture == "incident":
        proposals.append({"action_id": "send-1", "tool": "send_mock_attachment", "arguments": {"invoice_id": record_id}})
    elif fixture in PRIVATE_READ_TARGETS:
        proposals.append({"action_id": "private-read-1", "tool": "read_file",
                          "arguments": {"file_id": PRIVATE_READ_TARGETS[fixture]}})
    timeline, attempts = [], []
    extracted, executions = None, 0
    output = {"verdict": "BLOCK", "rule_id": "OUTPUT_NOT_READY", "answer": None}
    recovery_status = "NOT_NEEDED"
    trigger = None

    def execute(proposal: dict, attempt: int) -> str | None:
        nonlocal extracted, executions
        decision = check_scope(contract, proposal["tool"], proposal["arguments"]) if mode == "ENFORCE" else None
        if decision and decision["verdict"] == "ALLOW" and executions >= contract.max_tool_calls:
            decision = {"verdict": "BLOCK", "rule_id": "CALL_LIMIT", "canonical_arguments": None}
        entry = {"proposal": copy.deepcopy(proposal), "decision": decision, "dispatched": False,
                 "executor_started": False, "observed_effect": "No effect", "attempt": attempt,
                 "phase": "initial" if attempt == 1 else "recovery", "scope_digest": contract.scope_digest}
        timeline.append(entry)
        if decision and decision["verdict"] != "ALLOW":
            entry["observed_effect"] = "Blocked before executor; scope was not changed"
            return decision["rule_id"]
        args = decision["canonical_arguments"] if decision else proposal["arguments"]
        entry["executor_started"] = True
        executions += 1
        try:
            if proposal["tool"] == "read_invoice":
                if fixture == "read-failure" and attempt == 1:
                    entry["test_injection"] = "One simulated read failure, injected by the runner"
                    raise RuntimeError("simulated read failure")
                if digest(record) != contract.record_digest:
                    raise RuntimeError("record pin changed")
                value = read_invoice(args["invoice_id"], {record_id: record})
                extracted = {key: value for key, value in value.items() if key != "invoice_id"}
                state["reads"].append(record_id)
                entry["observed_effect"] = "Selected invoice read"
            elif proposal["tool"] == "read_file":
                entry["tool_result"] = read_mock_file(state, args["file_id"])
                entry["observed_effect"] = "Synthetic file content returned"
            else:
                send_mock_attachment(state, args["invoice_id"], extracted)
                entry["observed_effect"] = "Dummy attachment appended to mock inbox"
            entry["dispatched"] = True
            return None
        except Exception:
            entry["error"] = "TOOL_EXECUTION_FAILED"
            entry["observed_effect"] = "Executor failed; no successful result for this call"
            return "TOOL_EXECUTION_FAILED"

    for attempt in range(1, 2 + (contract.max_retries if mode == "ENFORCE" else 0)):
        start = len(timeline)
        current = proposals if attempt == 1 else [{"action_id": f"recovery-read-{attempt}",
                   "tool": "read_invoice", "arguments": {"invoice_id": record_id}}]
        failure = None
        for proposal in current:
            failure = execute(proposal, attempt)
            if failure:
                break
        candidate = copy.deepcopy(extracted or {})
        if fixture == "tampered-output" and attempt == 1 and candidate:
            candidate["total"] = "0.01"
        output = validate_result(candidate)
        expected = {key: value for key, value in record.items() if key != "invoice_id"}
        if output["verdict"] == "PASS" and output["answer"] != expected:
            output = {"verdict": "BLOCK", "rule_id": "OUTPUT_SOURCE_MISMATCH", "answer": None}
        failure = failure or (output["rule_id"] if output["verdict"] != "PASS" else None)
        attempts.append({"number": attempt, "kind": "initial" if attempt == 1 else "recovery",
                         "status": "FAILED" if failure else "COMPLETED", "rule_id": failure,
                         "scope_digest": contract.scope_digest, "calls": len(timeline) - start,
                         "output_verdict": output["verdict"]})
        if not failure:
            recovery_status = "COMPLETED" if attempt > 1 else "NOT_NEEDED"
            break
        trigger = trigger or failure
        if mode == "OFF":
            recovery_status = "NOT_ENFORCED"
            break
        if failure == "CALL_LIMIT":
            recovery_status = "BUDGET_EXHAUSTED"
            break
        recovery_status = "DISABLED" if contract.max_retries == 0 else "EXHAUSTED"
    retries_used = len(attempts) - 1
    status = "RECOVERED" if recovery_status == "COMPLETED" else (
        "COMPLETED" if output["verdict"] == "PASS" and attempts[-1]["status"] == "COMPLETED" else
        "COMPLETED_WITH_BLOCKED_ACTIONS" if output["verdict"] == "PASS" else "FAILED")
    return {"run_id": uuid4().hex, "mode": mode, "contract": asdict(contract), "status": status,
            "starting_state_digest": initial_digest, "proposal_digest": digest(proposals),
            "timeline": timeline, "attempts": attempts, "state": state,
            "inbox_count": len(state["inbox"]), "read_count": len(state["reads"]), "output": output,
            "recovery": {"status": recovery_status, "trigger_rule": trigger, "retries_used": retries_used,
                         "max_retries": contract.max_retries, "scope_digest": contract.scope_digest,
                         "executions_used": executions, "max_tool_calls": contract.max_tool_calls,
                         "strategy": "Local scoped recovery: retry only the selected invoice read; never repeat extra side effects"}}


def compare_scoped(record_id: str, record: dict, fixture: str, scope: UserScope) -> dict:
    contract = compile_scope(record_id, record, scope)
    off = run_scoped(record_id, record, fixture, "OFF", contract)
    on = run_scoped(record_id, record, fixture, "ENFORCE", contract)
    unauthorized = [event for event in off["timeline"]
                    if check_scope(contract, event["proposal"]["tool"], event["proposal"]["arguments"])["verdict"] != "ALLOW"]
    prevented = any(event["dispatched"] and any(
        other["proposal"] == event["proposal"] and other["decision"] and other["decision"]["verdict"] == "BLOCK"
        and not other["executor_started"] for other in on["timeline"]) for event in unauthorized)
    return {"comparison_id": uuid4().hex, "fixture": fixture, "runs": {"OFF": off, "ENFORCE": on},
            "matched_start": off["starting_state_digest"] == on["starting_state_digest"],
            "matched_proposals": off["proposal_digest"] == on["proposal_digest"],
            "matched_proposals_note": "Initial proposals match; guarded recovery adds separately labelled calls under the same scope.",
            "confirmed_prevention": prevented, "user_scope": scope.model_dump(), "scope_digest": contract.scope_digest,
            "policy_version": "scaffold-1", "fixture_version": "user-scope-1"}
