from typing import Literal
from pydantic import BaseModel, Field


class EvaluateRequest(BaseModel):
    agent_id: str
    action_type: str = Field(min_length=2, max_length=60)
    resource: str = Field(min_length=1, max_length=120)
    description: str = Field(max_length=2000)


class SecurityDecision(BaseModel):
    id: str
    agent_id: str
    agent_name: str
    action_type: str
    resource: str
    description: str
    risk_score: int
    risk_category: str
    risk_factors: list[str]
    decision: Literal["ALLOW", "BLOCK", "HUMAN APPROVAL"]
    reason: str
    approval_status: str | None = None
    timestamp: str
    resource_accessed: bool
    file_scan: dict | None = None
