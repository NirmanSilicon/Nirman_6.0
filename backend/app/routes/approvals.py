from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException
from app.database import add_audit_record, list_records, update_record

router = APIRouter(prefix="/api/approvals", tags=["approvals"])


@router.get("")
def get_pending_approvals():
    return [
        item
        for item in list_records("requests")
        if item.get("approval_status") == "PENDING"
    ]


def resolve(request_id: str, approved: bool):
    request = next(
        (item for item in list_records("requests") if item["id"] == request_id), None
    )
    if request is None:
        raise HTTPException(404, "Request not found")
    if (
        request["decision"] != "HUMAN APPROVAL"
        or request.get("approval_status") != "PENDING"
    ):
        raise HTTPException(409, "This request cannot be reviewed")
    request["approval_status"] = "APPROVED" if approved else "REJECTED"
    request["decision"] = "ALLOW" if approved else "BLOCK"
    request["reason"] = (
        "Administrator approved the simulated action."
        if approved
        else "Administrator rejected the simulated action."
    )
    request["resource_accessed"] = approved
    request["timestamp"] = datetime.now(timezone.utc).isoformat()
    update_record("requests", request_id, request)
    fields = (
        "id",
        "agent_id",
        "agent_name",
        "action_type",
        "resource",
        "risk_score",
        "decision",
        "reason",
        "timestamp",
        "approval_status",
        "file_scan",
    )
    add_audit_record({key: request.get(key) for key in fields})
    return request


@router.post("/{request_id}/approve")
def approve(request_id: str):
    return resolve(request_id, True)


@router.post("/{request_id}/reject")
def reject(request_id: str):
    return resolve(request_id, False)
