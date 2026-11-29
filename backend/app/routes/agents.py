import uuid
from fastapi import APIRouter, HTTPException
from app.database import insert_record, list_records, update_record
from app.models.agent import AgentCreate

router = APIRouter(prefix="/api/agents", tags=["agents"])


@router.get("")
def get_agents():
    return list_records("agents")


@router.post("")
def create_agent(body: AgentCreate):
    agent = {"id": "agt-" + uuid.uuid4().hex[:8], "name": body.name, "type": body.type,
             "active": True, "permissions": body.permissions, "requests": 0}
    insert_record("agents", agent)
    return agent


@router.get("/{agent_id}")
def get_agent(agent_id: str):
    agent = next((item for item in list_records("agents") if item["id"] == agent_id), None)
    if agent is None:
        raise HTTPException(404, "Agent not found")
    return agent


@router.patch("/{agent_id}/toggle")
def toggle_agent(agent_id: str):
    agent = next((item for item in list_records("agents") if item["id"] == agent_id), None)
    if agent is None:
        raise HTTPException(404, "Agent not found")
    agent["active"] = not agent["active"]
    update_record("agents", agent_id, agent)
    return agent
