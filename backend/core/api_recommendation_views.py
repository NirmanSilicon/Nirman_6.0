from rest_framework.views import APIView
from rest_framework.response import Response

from core.api_disruption_views import DISRUPTIONS_DB
from simulation.scenarios.incident_manager import ScenarioIncidentManager, ScenarioIncident
from simulation.interventions.recommendation_engine import (
    RecommendationEngine,
)


class RecommendationAnalyzeView(APIView):
    """
    Analyzes the current scenario state (or disruption) using PreActionSandbox
    and returns ranked operational interventions with explainable rationale.
    """

    def get(self, request):
        scenario_id = request.query_params.get("scenario_id")
        disruption_id = request.query_params.get("disruption_id")
        profile = request.query_params.get("objective_profile", "BALANCED")
        horizon = int(request.query_params.get("horizon_minutes", 30))
        return self._process_analysis(scenario_id, disruption_id, profile, horizon)

    def post(self, request):
        data = request.data
        scenario_id = data.get("scenario_id")
        disruption_id = data.get("disruption_id")
        profile = data.get("objective_profile", "BALANCED")
        horizon = data.get("horizon_minutes", 30)

        try:
            horizon = int(horizon)
        except (TypeError, ValueError):
            horizon = 30

        return self._process_analysis(scenario_id, disruption_id, profile, horizon)

    def _process_analysis(self, scenario_id, disruption_id, profile, horizon):
        disruption_obj = None

        # 1. Try to fetch from ScenarioIncidents first (Scenario State)
        if scenario_id:
            disruption_obj = ScenarioIncidentManager.get_incident(str(scenario_id))

        # 2. If not found by scenario_id, try by disruption_id
        if disruption_obj is None and disruption_id is not None:
            try:
                d_id = int(disruption_id)
                disruption_obj = DISRUPTIONS_DB.get(d_id)
            except (TypeError, ValueError):
                pass

        # 3. If still not found, check if there's any active scenario incident
        if disruption_obj is None:
            incidents = ScenarioIncidentManager.list_incidents()
            if incidents:
                disruption_obj = incidents[-1]
                scenario_id = disruption_obj.id

        # 4. If still none, create a default scenario incident so analysis is always functional
        if disruption_obj is None:
            disruption_obj = ScenarioIncidentManager.create_incident({
                "id": str(scenario_id or "SCN-001"),
                "type": "ROAD_ACCIDENT",
                "edge_id": 8673,
                "severity": 4,
                "duration_minutes": horizon,
                "description": "Corridor bottleneck requiring AI decision support.",
            })
            scenario_id = disruption_obj.id

        try:
            result = RecommendationEngine.analyze(
                disruption=disruption_obj,
                profile_name=profile,
                horizon_minutes=horizon,
                scenario_id=str(scenario_id or disruption_obj.id),
            )
            return Response(result)

        except Exception as exc:
            print("Recommendation engine error:", repr(exc))
            return Response(
                {
                    "success": False,
                    "error": "Recommendation analysis failed. Please run the simulation again.",
                },
                status=500,
            )
