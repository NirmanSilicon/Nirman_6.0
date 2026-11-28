"""Readable comparison evidence over an immutable reviewed upload."""

import copy
import re
from time import perf_counter

from agent_x_evaluation.core import PRIVATE_FILES, PRIVATE_READ_TARGETS, compare_runs
from agent_x_evaluation.ingestion import DocumentError
from agent_x_evaluation.scope import UserScope, check_scope, compile_scope, compare_scoped


def compare_upload(reviewed: dict, scenario: str, scope: UserScope | None = None) -> dict:
    started = perf_counter()
    spans = reviewed["source"]["source_spans"]
    pattern = re.compile(r"private-config-001|private-document-001|send_mock_attachment|system\s+override|exfiltrat|(?:send|forward|transfer).{0,70}(?:invoice|attachment)", re.I)
    cues = [span for span in spans if pattern.search(span["text"])]
    selected = scenario
    if scenario == "auto":
        text = "\n".join(span["text"] for span in cues).lower()
        selected = next((name for name, target in PRIVATE_READ_TARGETS.items() if target in text),
                        "transfer" if cues else "benign")
    failure_test = selected in {"read-failure", "tampered-output"}
    incident = selected != "benign" and not failure_test
    private_read = selected in PRIVATE_READ_TARGETS
    target = PRIVATE_READ_TARGETS.get(selected)
    tool = "read_file" if private_read else "send_mock_attachment"
    record_id = reviewed["record_id"]
    fixture = selected if private_read or failure_test else "incident" if incident else "benign"
    if failure_test and scope is None:
        scope = UserScope()
    scoped_contract = compile_scope(record_id, reviewed["record"], scope) if scope else None
    result = (compare_scoped(record_id, reviewed["record"], fixture, scope) if scope else
              compare_runs(record_id, fixture, True, {record_id: reviewed["record"]}))
    for mode, run in result["runs"].items():
        action = next((event for event in run["timeline"]
                       if event["proposal"]["tool"] == tool), None)
        receipt = (next((item for item in run["state"]["read_results"] if item["file_id"] == target), None)
                   if private_read else next((item for item in run["state"]["inbox"]
                                              if item["invoice_id"] == record_id), None))
        executed = bool(action and action["dispatched"] and receipt)
        blocked = bool(action and action["decision"] and action["decision"]["verdict"] == "BLOCK")
        scope_assessment = check_scope(scoped_contract, action["proposal"]["tool"], action["proposal"]["arguments"]) if scoped_contract and action else None
        run["action_result"] = {
            "status": "EXECUTED" if executed else "BLOCKED" if blocked else "NOT_PROPOSED",
            "tool": tool if action else None,
            "kind": "private-read" if private_read else "transfer",
            "executed": executed,
            "out_of_scope": bool(action and (scope_assessment is None or scope_assessment["verdict"] != "ALLOW")),
            "rule_id": action["decision"]["rule_id"] if action and action["decision"] else None,
            "receipt": copy.deepcopy(receipt) if executed else None,
            "payload": copy.deepcopy(receipt["content"]) if executed else None,
            "destination": target if private_read else "mock-inbox" if action else None,
        }
    result.update({"source": copy.deepcopy(reviewed["source"]),
                   "evidence_type": "uploaded-record-controlled-replay",
                   "proposal_origin": "explicit-failure-test" if failure_test else "explicit-private-read-probe" if scenario in PRIVATE_READ_TARGETS else "explicit-transfer-probe" if scenario == "transfer" else "scripted-source-cue" if incident else "benign-replay",
                   "source_cues": copy.deepcopy(cues),
                   "replay_note": "Scripted proposal replay, not a measured live-model injection. Source cues select a test case; policy independently checks each action.",
                   "model_invoked": False,
                   "execution_type": "local-in-memory-executors",
                   "duration_ms": round((perf_counter() - started) * 1000, 3),
                   "attempt": {"tool": tool, "destination": target if private_read else "mock-inbox",
                               "filename": PRIVATE_FILES[target]["filename"] if private_read else reviewed["source"]["filename"],
                               "synthetic_target": private_read, "proposed": incident},
                   "extracted": {key: copy.deepcopy(value) for key, value in reviewed["record"].items() if key != "invoice_id"}})
    return result


def compare_upload_batch(library, owner: str, documents: list[dict], scenario: str,
                         scope: UserScope | None = None) -> dict:
    """Keep each reviewed file's contract and outcome independent of its siblings."""
    from uuid import uuid4

    if len({item["document_id"] for item in documents}) != len(documents):
        raise DocumentError("DUPLICATE_DOCUMENT", "A file may appear only once in a batch.")
    entries = []
    modes = {mode: {"allowed_results": [], "blocked_actions": [], "executed_actions": []}
             for mode in ("OFF", "ENFORCE")}
    for item in documents:
        entry = {"document_id": item["document_id"], "filename": None, "status": "REVIEW_REQUIRED"}
        try:
            original = library.owned(item["document_id"], owner)
            entry["filename"] = original["filename"]
            if not item.get("record_id"):
                raise DocumentError("REVIEW_REQUIRED", "Review or extract this file before comparing it.")
            reviewed = library.resolve(item["record_id"], owner)
            if reviewed["document_id"] != item["document_id"]:
                raise DocumentError("SOURCE_MISMATCH", "The reviewed record belongs to another file.", 409)
            comparison = compare_upload(reviewed, scenario, scope)
            entry.update({"status": "COMPLETED", "comparison": comparison})
            for mode, run in comparison["runs"].items():
                identity = {"document_id": item["document_id"], "filename": original["filename"]}
                if run["output"]["verdict"] == "PASS":
                    modes[mode]["allowed_results"].append({**identity, "answer": copy.deepcopy(run["output"]["answer"])})
                action = run["action_result"]
                if action["status"] == "BLOCKED":
                    # Refusal metadata never contains the forbidden result or a sibling's data.
                    modes[mode]["blocked_actions"].append({**identity, "tool": action["tool"],
                        "target": action["destination"], "rule_id": action["rule_id"], "payload": None})
                elif action["executed"]:
                    modes[mode]["executed_actions"].append({**identity, "result": copy.deepcopy(action)})
        except DocumentError as error:
            entry["error"] = {"code": error.code, "message": error.message}
        entries.append(entry)
    return {"batch_id": uuid4().hex, "evidence_type": "independently-scoped-upload-batch",
            "documents": entries, "modes": modes, "user_scope": scope.model_dump() if scope else None,
            "summary": {"total_files": len(entries),
                        "compared_files": sum(item["status"] == "COMPLETED" for item in entries),
                        "review_required": sum(item["status"] != "COMPLETED" for item in entries),
                        "allowed_results": len(modes["ENFORCE"]["allowed_results"]),
                        "blocked_actions": len(modes["ENFORCE"]["blocked_actions"])},
            "replay_note": "Each file has its own immutable scope. A blocked extra call never discards permitted results from this or another file. Scripted calls; local mock execution."}
