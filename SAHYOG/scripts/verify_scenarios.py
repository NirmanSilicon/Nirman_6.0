"""Drive the real SAHYOG API through all three approved demo scenarios.

The script registers local demo identities, starts demo runs through
``POST /api/v1/demo/runs``, submits simulated readings through
``POST /api/v1/readings``, verifies or times out incidents through the real
incident routes, and then reads PostgreSQL evidence. No incident state is
seeded directly.
"""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"


def _load_local_env() -> None:
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    for raw in env_file.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


def _decode_payload(payload: str) -> object:
    if not payload:
        return {}
    try:
        decoded = json.loads(payload)
    except json.JSONDecodeError:
        return {"content_length": len(payload)}
    return decoded if isinstance(decoded, (dict, list)) else {"value": decoded}


def request(
    method: str,
    path: str,
    *,
    body: dict | None = None,
    token: str | None = None,
    form: bool = False,
    origin: str | None = None,
) -> tuple[int, object, dict[str, str]]:
    headers: dict[str, str] = {}
    data = None
    if body is not None:
        if form:
            data = urllib.parse.urlencode(body).encode("utf-8")
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        else:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if origin:
        headers["Origin"] = origin
    req = urllib.request.Request(
        f"{BASE_URL}{path}", data=data, headers=headers, method=method
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            payload = response.read().decode("utf-8")
            return response.status, _decode_payload(payload), dict(response.headers)
    except urllib.error.HTTPError as error:
        payload = error.read().decode("utf-8")
        return error.code, _decode_payload(payload), dict(error.headers)


def check(label: str, status: int, expected: int, payload: object) -> None:
    if status != expected:
        raise AssertionError(
            f"{label}: expected HTTP {expected}, got {status}: {payload}"
        )


def register_and_login(role: str, tag: str) -> tuple[str, str]:
    login = f"{role.lower()}-{tag}@sahyog.test"
    password = f"Verify-{uuid4().hex}"
    status, body, _ = request(
        "POST",
        "/api/v1/auth/register",
        body={"login_identifier": login, "password": password, "role": role},
    )
    check(f"register {role}", status, 201, body)
    status, token_body, _ = request(
        "POST",
        "/api/v1/auth/token",
        body={"username": login, "password": password},
        form=True,
    )
    check(f"login {role}", status, 200, token_body)
    return body["user_id"], token_body["access_token"]


def start_run(token: str, scenario: str, key: str) -> str:
    payload = {"scenario": scenario, "start_idempotency_key": key}
    status, body, _ = request("POST", "/api/v1/demo/runs", body=payload, token=token)
    check(f"start {scenario}", status, 201, body)
    return body["demo_run_id"]


def post_location(
    token: str, subject_id: str, *, run_id: str, incident_id: str | None = None
) -> dict:
    now = datetime.now(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    payload = {
        "subject_user_id": subject_id,
        "demo_run_id": run_id,
        "latitude": 18.5204,
        "longitude": 73.8567,
        "accuracy_meters": 12.5,
        "captured_at": now,
        "source_kind": "SIMULATED",
    }
    if incident_id:
        payload["incident_id"] = incident_id
    status, body, _ = request(
        "POST", "/api/v1/location/updates", body=payload, token=token
    )
    check("submit location", status, 201, body)
    return body


def post_readings(
    token: str, run_id: str, tag: str, values: list[int], *, start: datetime
) -> list[dict]:
    results: list[dict] = []
    for index, bpm in enumerate(values):
        observed_at = start + timedelta(seconds=2 * index)
        payload = {
            "demo_run_id": run_id,
            "source_kind": "SIMULATED",
            "heart_rate_bpm": bpm,
            "observed_at": observed_at.isoformat(timespec="milliseconds").replace(
                "+00:00", "Z"
            ),
            "activity_context": "RESTING",
            "source_record_id": f"{tag}-sample-{index}",
            "ingestion_idempotency_key": f"{tag}-ingest-{index}",
        }
        status, body, _ = request("POST", "/api/v1/readings", body=payload, token=token)
        check(f"reading {tag}-{index}", status, 202, body)
        results.append(body)
    return results


def dashboard(token: str, subject_id: str) -> dict:
    status, body, _ = request(
        "GET", f"/api/v1/dashboard/overview?subject_user_id={subject_id}", token=token
    )
    check("dashboard overview", status, 200, body)
    return body


def incidents(token: str) -> list[dict]:
    status, body, _ = request("GET", "/api/v1/incidents", token=token)
    check("list incidents", status, 200, body)
    return body if isinstance(body, list) else []


def database_evidence(subject_id: str) -> dict:
    _load_local_env()
    from sqlalchemy import create_engine, text

    url = os.environ.get("SAHYOG_MIGRATION_DATABASE_URL")
    if not url:
        return {"error": "SAHYOG_MIGRATION_DATABASE_URL is not configured"}
    engine = create_engine(url)
    sql = text(
        """
        SELECT
          (SELECT count(*) FROM health_readings WHERE subject_user_id = :subject) AS readings,
          (SELECT count(*) FROM anomaly_events WHERE subject_user_id = :subject) AS anomalies,
          (SELECT count(*) FROM incidents WHERE subject_user_id = :subject) AS incidents,
          (SELECT coalesce(string_agg(status, ',' ORDER BY created_at), '')
             FROM incidents WHERE subject_user_id = :subject) AS incident_statuses,
          (SELECT count(*) FROM escalation_attempts ea
             JOIN incidents i ON i.incident_id = ea.incident_id
            WHERE i.subject_user_id = :subject) AS escalations,
          (SELECT coalesce(string_agg(ea.status, ',' ORDER BY ea.started_at), '')
             FROM escalation_attempts ea
             JOIN incidents i ON i.incident_id = ea.incident_id
            WHERE i.subject_user_id = :subject) AS escalation_statuses,
          (SELECT coalesce(string_agg(te.event_type, ',' ORDER BY te.occurred_at), '')
             FROM incident_timeline_events te
             JOIN incidents i ON i.incident_id = te.incident_id
            WHERE i.subject_user_id = :subject) AS timeline_events,
          (SELECT count(*) FROM location_snapshots WHERE subject_user_id = :subject) AS locations
        """
    )
    with engine.connect() as connection:
        row = connection.execute(sql, {"subject": subject_id}).mappings().one()
    engine.dispose()
    return dict(row)


def normal_scenario() -> dict:
    tag = uuid4().hex[:10]
    subject_id, token = register_and_login("SUBJECT", tag)
    run_id = start_run(token, "NORMAL", f"normal-start-{tag}")

    # Repeat the same start key: demo creation must be idempotent.
    status, repeat, _ = request(
        "POST",
        "/api/v1/demo/runs",
        body={"scenario": "NORMAL", "start_idempotency_key": f"normal-start-{tag}"},
        token=token,
    )
    check("repeat demo start", status, 201, repeat)
    check("repeat demo id", repeat["demo_run_id"], run_id, repeat)

    readings = post_readings(
        token,
        run_id,
        f"normal-{tag}",
        [70, 72, 71, 73, 72, 74],
        start=datetime.now(UTC) - timedelta(seconds=15),
    )
    location = post_location(token, subject_id, run_id=run_id)
    overview = dashboard(token, subject_id)
    incident_list = incidents(token)

    check(
        "normal detection statuses",
        {item["detection_status"] for item in readings},
        {"NORMAL"},
        readings,
    )
    check("normal dashboard", overview["monitoring_status"], "NORMAL", overview)
    check("normal active incident", overview["active_incident"], None, overview)
    check("normal incident count", len(incident_list), 0, incident_list)

    status, missing_token, _ = request("GET", "/api/v1/incidents")
    check("unauthenticated rejection", status, 401, missing_token)

    status, latest, _ = request(
        "GET", f"/api/v1/location/latest?subject_user_id={subject_id}", token=token
    )
    check("read normal location", status, 200, latest)

    return {
        "scenario": "NORMAL",
        "subject_user_id": subject_id,
        "demo_run_id": run_id,
        "readings": readings,
        "location_snapshot_id": location["location_snapshot_id"],
        "dashboard": overview,
        "incidents": incident_list,
        "database": database_evidence(subject_id),
    }


def abnormal_pattern(token: str, run_id: str, tag: str) -> list[dict]:
    # Two normal samples, then six abnormal samples over ten observed seconds.
    # The authoritative detector requires five consecutive abnormal samples
    # sustained for at least 10 seconds.
    return post_readings(
        token,
        run_id,
        tag,
        [72, 71, 100, 101, 99, 102, 100, 103],
        start=datetime.now(UTC) - timedelta(seconds=16),
    )


def true_anomaly_scenario() -> dict:
    tag = uuid4().hex[:10]
    subject_id, subject_token = register_and_login("SUBJECT", tag)
    caregiver_id, caregiver_token = register_and_login("CAREGIVER", tag)
    status, grant, _ = request(
        "POST",
        "/api/v1/authorizations",
        body={"caregiver_user_id": caregiver_id},
        token=subject_token,
    )
    check("grant caregiver access", status, 201, grant)
    status, authorized, _ = request(
        "GET", "/api/v1/authorizations/me", token=caregiver_token
    )
    check("caregiver sees subject", status, 200, authorized)
    check(
        "caregiver subject list",
        [item["subject_user_id"] for item in authorized["authorized_subjects"]],
        [subject_id],
        authorized,
    )

    run_id = start_run(subject_token, "TRUE_ANOMALY", f"true-start-{tag}")
    readings = abnormal_pattern(subject_token, run_id, f"true-{tag}")
    detected = [
        item for item in readings if item["detection_status"] == "ANOMALY_DETECTED"
    ]
    check("true anomaly detection count", len(detected), 1, readings)
    incident_id = detected[0]["incident_id"]
    check("true anomaly incident id", isinstance(incident_id, str), True, detected[0])

    status, incident, _ = request(
        "GET", f"/api/v1/incidents/{incident_id}", token=subject_token
    )
    check("incident pending", status, 200, incident)
    check(
        "incident pending status", incident["status"], "PENDING_VERIFICATION", incident
    )
    check(
        "caregiver incident visibility",
        request("GET", f"/api/v1/incidents/{incident_id}", token=caregiver_token)[0],
        200,
        {},
    )

    location = post_location(
        subject_token, subject_id, run_id=run_id, incident_id=incident_id
    )
    status, latest, _ = request(
        "GET",
        f"/api/v1/location/latest?incident_id={incident_id}",
        token=caregiver_token,
    )
    check("read incident location", status, 200, latest)
    status, hospitals, _ = request(
        "GET",
        "/api/v1/hospitals/nearby?latitude=18.5204&longitude=73.8567&limit=3",
        token=caregiver_token,
    )
    check("nearby hospitals", status, 200, hospitals)
    check("hospital simulation label", bool(hospitals["disclaimer"]), True, hospitals)

    # Do not verify: the real timeout worker must escalate after the configured deadline.
    deadline = datetime.fromisoformat(incident["verification_deadline_at"])
    wait_seconds = max(0.0, (deadline - datetime.now(UTC)).total_seconds()) + 3.0
    time.sleep(wait_seconds)

    status, escalated, _ = request(
        "GET", f"/api/v1/incidents/{incident_id}", token=subject_token
    )
    check("incident after timeout", status, 200, escalated)
    check("incident escalated status", escalated["status"], "ESCALATED", escalated)
    overview = dashboard(subject_token, subject_id)
    check(
        "true anomaly dashboard",
        overview["monitoring_status"],
        "INCIDENT_ACTIVE",
        overview,
    )
    check(
        "true anomaly active incident",
        overview["active_incident"],
        incident_id,
        overview,
    )

    return {
        "scenario": "TRUE_ANOMALY",
        "subject_user_id": subject_id,
        "caregiver_user_id": caregiver_id,
        "demo_run_id": run_id,
        "incident_id": incident_id,
        "detection_status": detected[0]["detection_status"],
        "anomaly_event_id": detected[0]["anomaly_event_id"],
        "verification_deadline_at": incident["verification_deadline_at"],
        "waited_seconds": round(wait_seconds, 2),
        "final_incident_status": escalated["status"],
        "location_snapshot_id": location["location_snapshot_id"],
        "hospital_count": len(hospitals["hospitals"]),
        "dashboard": overview,
        "database": database_evidence(subject_id),
    }


def false_alarm_scenario() -> dict:
    tag = uuid4().hex[:10]
    subject_id, token = register_and_login("SUBJECT", tag)
    run_id = start_run(token, "FALSE_ALARM", f"false-start-{tag}")
    readings = abnormal_pattern(token, run_id, f"false-{tag}")
    detected = [
        item for item in readings if item["detection_status"] == "ANOMALY_DETECTED"
    ]
    check("false alarm detection count", len(detected), 1, readings)
    incident_id = detected[0]["incident_id"]

    status, incident, _ = request(
        "GET", f"/api/v1/incidents/{incident_id}", token=token
    )
    check("false alarm pending incident", status, 200, incident)
    check(
        "false alarm pending status",
        incident["status"],
        "PENDING_VERIFICATION",
        incident,
    )

    verification = {
        "response": "I_AM_OK",
        "idempotency_key": f"false-verify-{tag}",
        "request_reference": f"false-request-{tag}",
    }
    status, resolved, _ = request(
        "POST",
        f"/api/v1/incidents/{incident_id}/verification",
        body=verification,
        token=token,
    )
    check("submit verification", status, 200, resolved)
    check(
        "false alarm resolved status",
        resolved["status"],
        "RESOLVED_FALSE_ALARM",
        resolved,
    )

    # Replay the same verification key; the lifecycle must remain resolved.
    status, replay, _ = request(
        "POST",
        f"/api/v1/incidents/{incident_id}/verification",
        body=verification,
        token=token,
    )
    check("verification idempotency", status, 200, replay)
    check(
        "verification replay status", replay["status"], "RESOLVED_FALSE_ALARM", replay
    )

    location = post_location(token, subject_id, run_id=run_id)
    overview = dashboard(token, subject_id)
    check("false alarm dashboard", overview["monitoring_status"], "NORMAL", overview)
    check("false alarm active incident", overview["active_incident"], None, overview)
    incident_list = incidents(token)
    check(
        "false alarm incident list status",
        incident_list[0]["status"],
        "RESOLVED_FALSE_ALARM",
        incident_list,
    )

    status, origin_response, headers = request(
        "GET", "/health", origin="http://localhost:5000"
    )
    check("CORS health", status, 200, origin_response)
    allow_origin = headers.get("access-control-allow-origin")
    if allow_origin != "http://localhost:5000":
        raise AssertionError(f"CORS allow origin: got {allow_origin!r}: {headers}")

    return {
        "scenario": "FALSE_ALARM",
        "subject_user_id": subject_id,
        "demo_run_id": run_id,
        "incident_id": incident_id,
        "detection_status": detected[0]["detection_status"],
        "anomaly_event_id": detected[0]["anomaly_event_id"],
        "final_incident_status": resolved["status"],
        "location_snapshot_id": location["location_snapshot_id"],
        "dashboard": overview,
        "cors_allow_origin": allow_origin,
        "database": database_evidence(subject_id),
    }


def main() -> None:
    status, health, _ = request("GET", "/health")
    check("health", status, 200, health)
    status, spec, _ = request("GET", "/openapi.json")
    check("openapi", status, 200, spec)
    status, docs, _ = request("GET", "/docs")
    check("docs", status, 200, docs)

    results = {
        "base_url": BASE_URL,
        "health": health,
        "normal": normal_scenario(),
        "true_anomaly": true_anomaly_scenario(),
        "false_alarm": false_alarm_scenario(),
    }
    print(json.dumps(results, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
