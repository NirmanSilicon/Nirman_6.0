"""
Admin Console REST API Views.

Endpoints for transport incident governance, user roster, multi-objective AI recommendation review,
Pre-Action Sandbox simulations, operational intervention application, and audit logging.
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
import logging

from core.admin_service import AdminService, IncidentStatus, IncidentSource
from core.api_auth_views import decode_user_token
from simulation.scenarios.incident_manager import ScenarioIncidentManager

logger = logging.getLogger(__name__)


def get_authenticated_user_context(request):
    """Extracts user information and role from Authorization header."""
    auth_header = request.headers.get("Authorization", "")
    token = auth_header.replace("Bearer ", "").strip() if "Bearer " in auth_header else auth_header.strip()
    
    if not token:
        # Fallback for dev / demo mode
        return {"user_id": None, "name": "Admin (Ops Lead)", "role": "ADMIN", "is_admin": True}

    payload = decode_user_token(token)
    if not payload:
        return {"user_id": None, "name": "Admin (Ops Lead)", "role": "ADMIN", "is_admin": True}

    role = (payload.get("role") or "OPERATOR").upper()
    is_admin = role in ["ADMIN", "ADMINISTRATOR", "OPERATOR"]
    name = payload.get("email", "Admin User").split("@")[0].title()

    return {
        "user_id": payload.get("user_id"),
        "email": payload.get("email"),
        "name": name,
        "role": role,
        "is_admin": is_admin,
    }


class AdminOverviewView(APIView):
    """GET /api/v1/admin/overview/ - Compact top-level operational statistics."""
    def get(self, request):
        stats = AdminService.get_overview_statistics()
        return Response(stats, status=status.HTTP_200_OK)


class AdminUsersView(APIView):
    """GET /api/v1/admin/users/ - User management roster."""
    def get(self, request):
        users = AdminService.get_users_roster()
        return Response({
            "users": users,
            "total_count": len(users),
            "timestamp": timezone.now().isoformat(),
        }, status=status.HTTP_200_OK)


class AdminIncidentsListView(APIView):
    """
    GET: List all incidents in approval queue / history with optional status & source filters.
    POST: Ingest new incident from SOS, User Report, or Admin Injection (Initial status: PENDING).
    """
    def get(self, request):
        status_filter = request.query_params.get("status")
        source_filter = request.query_params.get("source")
        incidents = AdminService.list_incidents(status_filter=status_filter, source_filter=source_filter)
        return Response({
            "incidents": incidents,
            "total": len(incidents),
            "pending_count": sum(1 for i in incidents if i.get("status") == IncidentStatus.PENDING),
            "timestamp": timezone.now().isoformat(),
        }, status=status.HTTP_200_OK)

    def post(self, request):
        user_ctx = get_authenticated_user_context(request)
        data = request.data
        
        reporter_name = data.get("reported_by") or user_ctx.get("name") or "Passenger User"
        reporter_id = user_ctx.get("user_id")

        incident = AdminService.create_incident(
            data=data,
            reporter_name=reporter_name,
            reporter_id=reporter_id,
        )

        return Response({
            "success": True,
            "incident": incident.to_dict(),
            "status": IncidentStatus.PENDING,
            "message": "Incident logged successfully in Admin Approval Queue with status PENDING.",
        }, status=status.HTTP_201_CREATED)


class AdminIncidentDetailView(APIView):
    """GET /api/v1/admin/incidents/<incident_id>/ - Detailed incident review data."""
    def get(self, request, incident_id):
        incident = AdminService.get_incident(incident_id)
        if not incident:
            return Response({"error": f"Incident {incident_id} not found"}, status=status.HTTP_404_NOT_FOUND)

        # Calculate projected metrics
        projected = {
            "current_crowding_pct": 78,
            "projected_crowding_pct": 108 if incident.severity >= 4 else 92,
            "expected_delay_minutes": 18.5 if incident.severity >= 4 else 12.0,
            "affected_vehicles_count": len(incident.affected_vehicles),
            "affected_routes_list": incident.affected_routes,
        }

        return Response({
            "incident": incident.to_dict(),
            "projections": projected,
        }, status=status.HTTP_200_OK)


class AdminIncidentApproveView(APIView):
    """POST /api/v1/admin/incidents/<incident_id>/approve/ - Approves incident and spawns isolated scenario."""
    def post(self, request, incident_id):
        user_ctx = get_authenticated_user_context(request)
        if not user_ctx.get("is_admin", True):
            return Response({"error": "Administrator privileges required to approve incidents."}, status=status.HTTP_403_FORBIDDEN)

        objective_profile = request.data.get("objective_profile") or request.data.get("profile") or "BALANCED"

        try:
            result = AdminService.approve_incident(
                incident_id=incident_id,
                admin_name=user_ctx.get("name", "Admin Ops"),
                objective_profile=objective_profile,
            )
            return Response(result, status=status.HTTP_200_OK)
        except ValueError as e:
            return Response({"error": str(e)}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Incident approval error: {e}", exc_info=True)
            return Response({"error": f"Approval failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AdminIncidentRejectView(APIView):
    """POST /api/v1/admin/incidents/<incident_id>/reject/ - Rejects an incident."""
    def post(self, request, incident_id):
        user_ctx = get_authenticated_user_context(request)
        if not user_ctx.get("is_admin", True):
            return Response({"error": "Administrator privileges required to reject incidents."}, status=status.HTTP_403_FORBIDDEN)

        rejection_reason = request.data.get("rejection_reason") or request.data.get("reason", "")

        try:
            result = AdminService.reject_incident(
                incident_id=incident_id,
                rejection_reason=rejection_reason,
                admin_name=user_ctx.get("name", "Admin Ops"),
            )
            return Response(result, status=status.HTTP_200_OK)
        except ValueError as e:
            return Response({"error": str(e)}, status=status.HTTP_404_NOT_FOUND)


class AdminIncidentRecommendView(APIView):
    """POST /api/v1/admin/incidents/<incident_id>/recommend/ - Multi-objective AI recommendation generation."""
    def post(self, request, incident_id):
        profile_name = request.data.get("profile") or request.data.get("objective_profile") or "BALANCED"
        result = AdminService.generate_recommendations(incident_id=incident_id, profile_name=profile_name)
        return Response(result, status=status.HTTP_200_OK)


class AdminIncidentSimulateView(APIView):
    """POST /api/v1/admin/incidents/<incident_id>/simulate/ - Pre-Action Sandbox simulation (Baseline vs Incident vs AI Action)."""
    def post(self, request, incident_id):
        candidate_id = request.data.get("candidate_id")
        profile_name = request.data.get("profile", "BALANCED")
        result = AdminService.simulate_intervention(
            incident_id=incident_id,
            candidate_id=candidate_id,
            profile_name=profile_name,
        )
        return Response(result, status=status.HTTP_200_OK)


class AdminIncidentApplyView(APIView):
    """POST /api/v1/admin/incidents/<incident_id>/apply/ - Final human approval applying intervention to live twin state."""
    def post(self, request, incident_id):
        user_ctx = get_authenticated_user_context(request)
        if not user_ctx.get("is_admin", True):
            return Response({"error": "Administrator privileges required to apply interventions."}, status=status.HTTP_403_FORBIDDEN)

        candidate_data = request.data.get("candidate") or request.data.get("intervention") or request.data
        try:
            result = AdminService.apply_intervention(
                incident_id=incident_id,
                candidate_data=candidate_data,
                admin_name=user_ctx.get("name", "Admin Ops"),
            )
            return Response(result, status=status.HTTP_200_OK)
        except ValueError as e:
            return Response({"error": str(e)}, status=status.HTTP_404_NOT_FOUND)


class AdminScenarioResetView(APIView):
    """POST /api/v1/admin/scenarios/reset/ - Resets all active scenarios."""
    def post(self, request):
        user_ctx = get_authenticated_user_context(request)
        ScenarioIncidentManager.reset_scenarios()
        AdminService._log_audit(
            operator=user_ctx.get("name", "Admin Ops"),
            action="Scenario state reset to baseline",
        )
        return Response({
            "success": True,
            "message": "Scenario state restored to pre-incident baseline.",
        }, status=status.HTTP_200_OK)


class AdminAuditLogView(APIView):
    """GET /api/v1/admin/audit-log/ - Chronological audit trail."""
    def get(self, request):
        limit = int(request.query_params.get("limit", 50))
        logs = AdminService.get_audit_trail(limit=limit)
        return Response({
            "audit_logs": logs,
            "count": len(logs),
            "timestamp": timezone.now().isoformat(),
        }, status=status.HTTP_200_OK)
