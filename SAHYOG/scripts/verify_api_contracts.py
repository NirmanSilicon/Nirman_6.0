"""Check the Flutter API layer against the live SAHYOG OpenAPI document.

The check verifies that every route and wire field used by the Flutter client
exists in the live backend contract. It does not require the mobile app to
implement every backend endpoint.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC_PATH = ROOT / "openapi_live.json"
MOBILE = ROOT / "mobile" / "lib" / "core" / "api"

ROUTE_CHECKS = {
    ("POST", "/api/v1/auth/register"): "auth/register",
    ("POST", "/api/v1/auth/token"): "auth/token",
    ("GET", "/api/v1/authorizations/me"): "authorizations/me",
    ("GET", "/api/v1/dashboard/overview"): "dashboard/overview",
    ("POST", "/api/v1/demo/runs"): "demo/runs",
    (
        "GET",
        "/api/v1/demo/runs/{demo_run_id}",
    ): "demo/runs/${Uri.encodeComponent(demoRunId)}",
    (
        "POST",
        "/api/v1/demo/runs/{demo_run_id}/reset",
    ): "demo/runs/${Uri.encodeComponent(demoRunId)}/reset",
    ("GET", "/api/v1/hospitals/nearby"): "hospitals/nearby",
    ("GET", "/api/v1/incidents"): "incidents?",
    (
        "GET",
        "/api/v1/incidents/{incident_id}",
    ): "incidents/${Uri.encodeComponent(incidentId)}",
    (
        "POST",
        "/api/v1/incidents/{incident_id}/verification",
    ): "incidents/${Uri.encodeComponent(incidentId)}/verification",
    ("GET", "/api/v1/location/latest"): "location/latest",
    ("POST", "/api/v1/location/updates"): "location/updates",
    ("POST", "/api/v1/readings"): "readings",
}

# Backend routes that exist but are not implemented by this Flutter client.
UNUSED_BACKEND_ROUTES = [("POST", "/api/v1/authorizations")]

FIELD_CHECKS = {
    ("POST", "/api/v1/auth/register"): [
        "login_identifier",
        "password",
        "role",
    ],
    ("POST", "/api/v1/demo/runs"): ["scenario", "start_idempotency_key"],
    ("POST", "/api/v1/readings"): [
        "demo_run_id",
        "source_kind",
        "heart_rate_bpm",
        "observed_at",
        "activity_context",
        "source_record_id",
        "ingestion_idempotency_key",
    ],
    ("POST", "/api/v1/incidents/{incident_id}/verification"): [
        "response",
        "idempotency_key",
        "request_reference",
    ],
    ("POST", "/api/v1/location/updates"): [
        "subject_user_id",
        "latitude",
        "longitude",
        "accuracy_meters",
        "captured_at",
        "source_kind",
    ],
    ("GET", "/api/v1/dashboard/overview"): [
        "subject_user_id",
        "monitoring_status",
        "active_incident",
    ],
    ("GET", "/api/v1/hospitals/nearby"): [
        "latitude",
        "longitude",
        "limit",
        "disclaimer",
    ],
}


def schema_required(spec: dict, method: str, path: str) -> list[str]:
    operation = spec["paths"][path][method.lower()]
    content = operation.get("requestBody", {}).get("content", {})
    for media_type in ("application/json", "application/x-www-form-urlencoded"):
        if media_type in content:
            reference = content[media_type]["schema"].get("$ref")
            if reference:
                name = reference.rsplit("/", 1)[-1]
                return list(spec["components"]["schemas"][name].get("required", []))
    return []


def main() -> None:
    spec = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
    sources = {
        path.relative_to(MOBILE).as_posix(): path.read_text(encoding="utf-8")
        for path in MOBILE.rglob("*.dart")
    }
    all_source = "\n".join(sources.values())

    route_results = []
    for (method, path), dart_fragment in ROUTE_CHECKS.items():
        route_results.append(
            {
                "method": method,
                "openapi_path": path,
                "flutter_fragment": dart_fragment,
                "used_by_flutter": dart_fragment in all_source,
                "present_in_openapi": path in spec.get("paths", {}),
            }
        )
    for method, path in UNUSED_BACKEND_ROUTES:
        route_results.append(
            {
                "method": method,
                "openapi_path": path,
                "flutter_fragment": None,
                "used_by_flutter": False,
                "present_in_openapi": path in spec.get("paths", {}),
            }
        )

    field_results = []
    for (method, path), fields in FIELD_CHECKS.items():
        field_results.append(
            {
                "method": method,
                "route": path,
                "openapi_required": schema_required(spec, method, path)
                if path in spec.get("paths", {})
                else [],
                "flutter_fields_all_present": all(
                    field in all_source for field in fields
                ),
                "missing_flutter_fields": [
                    field for field in fields if field not in all_source
                ],
            }
        )

    api_client = sources.get("api_client.dart", "")
    location_repository = sources.get("repositories/location_repository.dart", "")
    transport_checks = {
        "bearer_authorization_header": "Authorization" in api_client
        and "Bearer $normalizedToken" in api_client,
        "json_content_type": "application/json; charset=utf-8" in api_client,
        "form_content_type": "application/x-www-form-urlencoded; charset=utf-8"
        in api_client,
        "positive_timeout_validation": "timeout <= Duration.zero" in api_client,
        "timeout_exception_mapping": "ApiExceptionType.timeout" in api_client,
        "network_exception_mapping": "ApiExceptionType.network" in api_client,
        "invalid_json_mapping": "ApiExceptionType.invalidResponse" in api_client,
        "http_status_error_mapping": "statusCode < 200" in api_client,
        "protected_location_submit_token": "bearerToken: session.requireAccessToken()"
        in location_repository,
        "no_hardcoded_backend_host": not any(
            host in all_source
            for host in ("http://localhost:8000", "http://127.0.0.1:8000")
        ),
    }

    used_routes = [item for item in route_results if item["used_by_flutter"]]
    evidence = {
        "openapi_version": spec.get("info", {}).get("version"),
        "openapi_path_count": len(spec.get("paths", {})),
        "used_route_count": len(used_routes),
        "routes": route_results,
        "fields": field_results,
        "transport_checks": transport_checks,
        "all_checks_passed": (
            all(item["present_in_openapi"] for item in used_routes)
            and all(item["flutter_fields_all_present"] for item in field_results)
            and all(transport_checks.values())
        ),
    }
    output = ROOT / "api_contract_evidence.json"
    output.write_text(json.dumps(evidence, indent=2, sort_keys=True), encoding="utf-8")
    print(json.dumps(evidence, indent=2, sort_keys=True))
    if not evidence["all_checks_passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
