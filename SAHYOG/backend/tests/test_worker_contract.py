import asyncio
import inspect
import threading
from datetime import UTC, datetime
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from uuid import uuid4

from backend.app.services.notifier import MockEscalationNotifier
from backend.app.workers.timeout import process_expired_incidents, run_timeout_worker


def test_timeout_worker_is_async_and_bounded_by_limit() -> None:
    assert inspect.iscoroutinefunction(process_expired_incidents)
    assert "limit" in inspect.signature(process_expired_incidents).parameters
    assert inspect.iscoroutinefunction(run_timeout_worker)


def test_demo_notifier_is_idempotent() -> None:
    notifier = MockEscalationNotifier()
    first = asyncio.run(
        notifier.send_escalation_notification(
            incident_id=uuid4(),
            escalation_attempt_id=uuid4(),
            trigger_reason="VERIFICATION_TIMEOUT",
            idempotency_key="demo-key",
            context={},
        )
    )
    second = asyncio.run(
        notifier.send_escalation_notification(
            incident_id=uuid4(),
            escalation_attempt_id=uuid4(),
            trigger_reason="VERIFICATION_TIMEOUT",
            idempotency_key="demo-key",
            context={},
        )
    )
    assert first.status.value == "ACCEPTED"
    assert second == first


def test_non_sqlite_offloads_session_lifecycle_to_worker_threads() -> None:
    event_loop_tid = threading.get_ident()
    incident_id = uuid4()
    attempt_id = uuid4()
    session_events: list[tuple[str, int]] = []

    class FakeSession:
        def __init__(self) -> None:
            self.created_tid = threading.get_ident()
            session_events.append(("create", self.created_tid))

        def get_bind(self):
            return SimpleNamespace(dialect=SimpleNamespace(name="postgresql"))

        def begin(self):
            assert threading.get_ident() == self.created_tid
            cm = MagicMock()
            cm.__enter__.return_value = None
            cm.__exit__.return_value = False
            return cm

        def close(self) -> None:
            assert threading.get_ident() == self.created_tid
            session_events.append(("close", threading.get_ident()))

    class FakeSessionFactory:
        def __init__(self) -> None:
            self.kw = {
                "bind": SimpleNamespace(dialect=SimpleNamespace(name="postgresql"))
            }

        def __call__(self) -> FakeSession:
            return FakeSession()

    def fake_find(session, *, now, limit):
        assert threading.get_ident() == session.created_tid
        assert threading.get_ident() != event_loop_tid
        return [incident_id]

    def fake_begin(session, *, incident_id, idempotency_key, now):
        assert threading.get_ident() == session.created_tid
        assert threading.get_ident() != event_loop_tid
        return SimpleNamespace(
            escalation_attempt_id=attempt_id,
            idempotency_key=idempotency_key,
        )

    def fake_complete(
        session, *, incident_id, escalation_attempt_id, result, completed_at
    ):
        assert threading.get_ident() == session.created_tid
        assert threading.get_ident() != event_loop_tid

    notifier = MockEscalationNotifier()
    factory = FakeSessionFactory()

    with (
        patch(
            "backend.app.workers.timeout.find_expired_pending_incidents",
            side_effect=fake_find,
        ),
        patch(
            "backend.app.workers.timeout.begin_timeout_escalation",
            side_effect=fake_begin,
        ),
        patch(
            "backend.app.workers.timeout.complete_escalation", side_effect=fake_complete
        ),
    ):
        processed = asyncio.run(
            process_expired_incidents(
                factory,
                notifier,
                now=datetime.now(UTC),
                limit=10,
            )
        )

    assert processed == 1
    assert len(session_events) == 6
    assert all(tid != event_loop_tid for _, tid in session_events)
