from pydantic import BaseModel


class AuditEntry(BaseModel):
    id: str
    agent_id: str
    agent_name: str
    action_type: str
    resource: str
    risk_score: int
    decision: str
    reason: str
    timestamp: str
    approval_status: str | None = None
    file_scan: dict | None = None
