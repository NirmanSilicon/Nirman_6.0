from fastapi import APIRouter
from app.database import list_audit_records

router = APIRouter(prefix="/api/audit-logs", tags=["audit"])


@router.get("")
def get_audit_logs():
    return list_audit_records()
