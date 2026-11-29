from pydantic import BaseModel, Field


class AgentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    type: str = Field(default="Custom", max_length=40)
    permissions: list[str] = Field(default_factory=lambda: ["read_file:public"])


class Agent(BaseModel):
    id: str
    name: str
    type: str
    active: bool = True
    permissions: list[str] = Field(default_factory=list)
    requests: int = 0
