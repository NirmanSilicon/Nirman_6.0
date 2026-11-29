import os
import sys
import tempfile
from pathlib import Path

import pytest

_tmp = tempfile.mkdtemp(prefix="clearview-test-")
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["DEMO_TODAY"] = "2026-12-01"
os.environ["OLLAMA_URL"] = "http://127.0.0.1:9"  # nothing listens here: tests use the templates
os.environ["ORCHESTRATOR_URL"] = "http://orchestrator.invalid"
os.environ["QUARANTINE_DIR"] = f"{_tmp}/quarantine"
os.environ["LIVE_SIGNALS"] = "false"  # tests never touch the internet
os.environ["FEED_REFRESH_MINUTES"] = "0"

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "orchestrator"))


@pytest.fixture(scope="session", autouse=True)
def fake_orchestrator():
    """Serve the cached feed in-process instead of over HTTP, and record what would be sent."""
    import server as orch  # orchestrator/server.py

    from app.services import outbound

    sent: list[dict] = []

    def fetch_feed(since_version):
        sent.append({"path": "/feed/latest", "params": {"since_version": since_version} if since_version else {}})
        snap = orch.build_snapshot()
        if since_version == snap["feed_version"]:
            return {"unchanged": True, "feed_version": snap["feed_version"]}
        return snap

    outbound.fetch_feed = fetch_feed
    outbound.SENT = sent
    yield sent


@pytest.fixture()
def client():
    from fastapi.testclient import TestClient

    from app.db import SessionLocal
    from app.main import app as api
    from app.routers.core import wipe

    with TestClient(api) as c:
        db = SessionLocal()
        wipe(db)
        db.close()
        yield c


@pytest.fixture()
def authed(client):
    r = client.post("/api/auth/setup", json={"passcode": "shakti1234", "language": "en"})
    assert r.status_code == 200, r.text
    client.headers["Authorization"] = f"Bearer {r.json()['token']}"
    return client


@pytest.fixture()
def demo(authed):
    r = authed.post("/api/demo/load")
    assert r.status_code == 200, r.text
    return authed
