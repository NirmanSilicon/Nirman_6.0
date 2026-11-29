"""ClearView local API (runs on the owner's computer)."""
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import SessionLocal, init_db
from .routers import ask, business, core, finance, setup, signals
from .services import feed


def _refresh_feed() -> None:
    db = SessionLocal()
    try:
        feed.refresh(db)
    except Exception:  # noqa: BLE001 - a failed refresh keeps the last good feed (SIG-11)
        pass
    finally:
        db.close()


def _refresh_loop(stop: threading.Event) -> None:
    # Live weather and headlines change during the day: check the shared feed regularly (SIG-10).
    while not stop.wait(settings.feed_refresh_minutes * 60):
        _refresh_feed()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    _refresh_feed()  # at start-up; failure is fine, the last good feed stays
    stop = threading.Event()
    if settings.feed_refresh_minutes > 0:
        threading.Thread(target=_refresh_loop, args=(stop,), daemon=True).start()
    yield
    stop.set()


app = FastAPI(title="ClearView API", version="1.0.0", lifespan=lifespan,
              description="Local API for ClearView. Business data stays on this computer.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins.split(","), allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])
for r in (core.router, setup.router, business.router, ask.router, finance.router, signals.router):
    app.include_router(r)
