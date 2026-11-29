import pytest
from rest_framework.test import APIClient
from core.admin_service import AdminService, IncidentStatus, IncidentSource
from django.contrib.auth.models import User
from core.models import AuditLog


@pytest.fixture
def client():
    return APIClient()


@pytest.mark.django_db
def test_admin_overview_endpoint(client):
    res = client.get("/api/v1/admin/overview/")
    assert res.status_code == 200
    data = res.json()
    assert "users_total" in data
    assert "users_active" in data
    assert "incidents_pending" in data
    assert "incidents_approved" in data
    assert "incidents_rejected" in data
    assert data["system_status"] == "ONLINE"


@pytest.mark.django_db
def test_admin_users_roster_endpoint(client):
    res = client.get("/api/v1/admin/users/")
    assert res.status_code == 200
    data = res.json()
    assert "users" in data
    assert len(data["users"]) > 0
    first_user = data["users"][0]
    assert "role" in first_user
    assert "status" in first_user
    assert "incidents_reported" in first_user


@pytest.mark.django_db
def test_admin_incident_workflow(client):
    # 1. Create a new incident via user report / SOS
    create_payload = {
        "source": "SOS",
        "incident_type": "ROAD_ACCIDENT",
        "title": "Severe Highway Crash",
        "description": "Bus route obstructed near Station Square",
        "severity": 4,
        "location_name": "Station Square Corridor",
        "location_edge_id": 8673,
        "reported_by": "Test Passenger",
    }
    create_res = client.post("/api/v1/admin/incidents/", create_payload, format="json")
    assert create_res.status_code == 201
    create_data = create_res.json()
    incident_id = create_data["incident"]["id"]
    assert create_data["incident"]["status"] == IncidentStatus.PENDING

    # 2. Verify it shows in list
    list_res = client.get("/api/v1/admin/incidents/?status=PENDING")
    assert list_res.status_code == 200
    incidents = list_res.json()["incidents"]
    assert any(i["id"] == incident_id for i in incidents)

    # 3. View detail
    detail_res = client.get(f"/api/v1/admin/incidents/{incident_id}/")
    assert detail_res.status_code == 200
    assert detail_res.json()["incident"]["id"] == incident_id

    # 4. Approve incident (spawns scenario SC-XXXX without altering baseline)
    approve_res = client.post(
        f"/api/v1/admin/incidents/{incident_id}/approve/",
        {"objective_profile": "BALANCED"},
        format="json",
    )
    assert approve_res.status_code == 200
    approve_data = approve_res.json()
    assert approve_data["status"] == IncidentStatus.APPROVED
    assert "scenario_id" in approve_data
    assert "recommendation" in approve_data
    assert "all_candidates" in approve_data

    # 5. Simulate intervention (Pre-Action Sandbox Baseline vs Incident vs AI Action)
    simulate_res = client.post(
        f"/api/v1/admin/incidents/{incident_id}/simulate/",
        {"candidate_id": "rec-disp-02", "profile": "BALANCED"},
        format="json",
    )
    assert simulate_res.status_code == 200
    sim_data = simulate_res.json()
    assert "comparison" in sim_data
    assert "baseline" in sim_data["comparison"]
    assert "incident" in sim_data["comparison"]
    assert "ai_action" in sim_data["comparison"]

    # 6. Apply intervention (Final Human Approval)
    apply_res = client.post(
        f"/api/v1/admin/incidents/{incident_id}/apply/",
        {"action_type": "DISPATCH_ADDITIONAL", "target_vehicle_id": "SPARE-BUS-99", "target_route_id": 4},
        format="json",
    )
    assert apply_res.status_code == 200
    apply_data = apply_res.json()
    assert apply_data["status"] == IncidentStatus.APPLIED

    # 7. Check audit trail
    audit_res = client.get("/api/v1/admin/audit-log/")
    assert audit_res.status_code == 200
    audit_data = audit_res.json()
    assert len(audit_data["audit_logs"]) > 0


@pytest.mark.django_db
def test_admin_incident_rejection(client):
    create_payload = {
        "source": "USER_REPORT",
        "incident_type": "TRAFFIC_CONGESTION",
        "title": "Minor traffic delay",
        "severity": 1,
    }
    create_res = client.post("/api/v1/admin/incidents/", create_payload, format="json")
    incident_id = create_res.json()["incident"]["id"]

    reject_res = client.post(
        f"/api/v1/admin/incidents/{incident_id}/reject/",
        {"rejection_reason": "False alarm; traffic flow is normal"},
        format="json",
    )
    assert reject_res.status_code == 200
    reject_data = reject_res.json()
    assert reject_data["status"] == IncidentStatus.REJECTED
    assert reject_data["incident"]["rejection_reason"] == "False alarm; traffic flow is normal"
