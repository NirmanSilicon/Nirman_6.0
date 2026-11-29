"""ClearView local API (runs on the owner's computer)."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import SessionLocal, init_db
from .routers import ask, business, core, finance, setup
from .services import feed


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    # Pull the shared feed at start-up (SIG-10). Failure is fine: the last good feed stays.
    db = SessionLocal()
    try:
        feed.refresh(db)
    finally:
        db.close()
    yield


app = FastAPI(title="ClearView API", version="1.0.0", lifespan=lifespan,
              description="Local API for ClearView. Business data stays on this computer.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins.split(","), allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])
for r in (core.router, setup.router, business.router, ask.router, finance.router):
    app.include_router(r)
