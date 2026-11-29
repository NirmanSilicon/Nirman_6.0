from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import initialize_database
from app.routes import agents, approvals, audit, resources, security

app = FastAPI(title="AgentTrust API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
initialize_database()
app.include_router(agents.router)
app.include_router(security.router)
app.include_router(approvals.router)
app.include_router(audit.router)
app.include_router(resources.router)


@app.get("/api/health", tags=["system"])
def health():
    return {"status": "ok", "service": "AgentTrust API"}
