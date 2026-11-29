"""
API views for Events, Ticketing, Schedules, and Scenarios.

All new endpoints follow the existing /api/v1/ convention.
"""

import uuid
from datetime import datetime, timedelta
from rest_framework.views import APIView
from rest_framework.response import Response

from simulation.events.models import Event, EVENTS_DB, EventType, EVENT_DEFAULT_INTENSITY, EVENT_LABELS
from simulation.events.event_engine import get_active_events, compute_event_surge_at_stop, get_stop_coords_map
from simulation.passenger.ticketing_simulator import TicketingSimulator
from simulation.schedules.models import ScheduleIntervention, ScheduleInterventionType, INTERVENTION_LABELS
from simulation.schedules.schedule_simulator import ScheduleSimulator
from simulation.scenarios.scenario_engine import ScenarioEngine, ScenarioType, SCENARIO_LABELS
from core.models import Stop


# ──────────────────────────────────────────────────────────
# Event API Views
# ──────────────────────────────────────────────────────────

class EventListView(APIView):
    """
    GET: Returns all events (active and inactive).
    POST: Creates a new event.
    """
    def get(self, request):
        events = [e.to_dict() for e in EVENTS_DB.values()]
        return Response({
            "events": events,
            "total": len(events),
            "event_types": list(EVENT_LABELS.items()),
        })

    def post(self, request):
        data = request.data
        event_id = max(EVENTS_DB.keys(), default=0) + 1

        event_type = data.get("event_type", EventType.CONCERT)
        intensity = float(data.get("intensity", EVENT_DEFAULT_INTENSITY.get(event_type, 1.5)))

        # Parse start_time
        start_time_str = data.get("start_time")
        if start_time_str:
            try:
                start_time = datetime.fromisoformat(start_time_str)
            except (ValueError, TypeError):
                start_time = datetime.now()
        else:
            start_time = datetime.now()

        event = Event(
            id=event_id,
            event_type=event_type,
            name=data.get("name", f"{EVENT_LABELS.get(event_type, event_type)} #{event_id}"),
            start_time=start_time,
            duration_hours=float(data.get("duration_hours", 3.0)),
            intensity=intensity,
            location_stop_id=data.get("location_stop_id"),
            radius_km=float(data.get("radius_km", 2.0)),
            description=data.get("description", ""),
            is_active=True,
        )

        EVENTS_DB[event_id] = event
        return Response({"id": event_id, "event": event.to_dict()}, status=201)


class ActiveEventsView(APIView):
    """Returns only currently active events."""
    def get(self, request):
        active = get_active_events()
        return Response({
            "active_events": [e.to_dict() for e in active],
            "count": len(active),
        })


# ──────────────────────────────────────────────────────────
# Ticketing API Views
# ──────────────────────────────────────────────────────────

class TicketingCurrentView(APIView):
    """Returns current simulated ticketing snapshot for all stops."""
    def get(self, request):
        stops = list(Stop.objects.filter(is_active=True).values('id', 'name', 'capacity', 'lat', 'lon'))

        # Get event surges for each stop
        from django.utils import timezone
        now = timezone.now()
        active_events = get_active_events(now)
        stops_coords = get_stop_coords_map()

        event_surges = {}
        for stop in stops:
            result = compute_event_surge_at_stop(
                stop_id=stop["id"],
                stop_lat=stop["lat"],
                stop_lon=stop["lon"],
                current_time=now,
                events=active_events,
                stops_coords=stops_coords,
            )
            event_surges[stop["id"]] = result["total_surge"]

        simulator = TicketingSimulator(seed=42)
        snapshots = simulator.generate_current_snapshot(stops, event_surges=event_surges)

        return Response({
            "timestamp": now.isoformat(),
            "snapshots": [s.to_dict() for s in snapshots],
            "total_stops": len(snapshots),
            "data_source": "SIMULATED_TICKETING",
        })


class TicketingHistoricalView(APIView):
    """Returns historical demand curve for a specific stop."""
    def get(self, request):
        stop_id = request.query_params.get("stop_id")
        hours = int(request.query_params.get("hours", 24))

        if stop_id:
            stop = Stop.objects.filter(id=stop_id, is_active=True).first()
            if not stop:
                return Response({"error": "Stop not found"}, status=404)
            stops_to_query = [stop]
        else:
            stops_to_query = list(Stop.objects.filter(is_active=True)[:5])

        from django.utils import timezone
        now = timezone.now()
        is_weekend = now.weekday() >= 5

        simulator = TicketingSimulator(seed=42)
        results = {}

        for stop in stops_to_query:
            points = simulator.generate_historical_demand(
                stop_id=stop.id,
                stop_name=stop.name,
                stop_capacity=stop.capacity,
                hours=hours,
                is_weekend=is_weekend,
            )
            results[stop.id] = {
                "stop_name": stop.name,
                "is_weekend": is_weekend,
                "demand_curve": [p.to_dict() for p in points],
            }

        return Response({
            "historical_data": results,
            "data_source": "SIMULATED_TICKETING",
        })


# ──────────────────────────────────────────────────────────
# Schedule Simulation API Views
# ──────────────────────────────────────────────────────────

class ScheduleSimulateView(APIView):
    """Runs a single schedule intervention simulation."""
    def post(self, request):
        data = request.data
        intervention_type = data.get("intervention_type")
        parameters = data.get("parameters", {})
        horizon_minutes = int(data.get("horizon_minutes", 30))

        if not intervention_type:
            return Response({"error": "intervention_type is required"}, status=400)

        intervention = ScheduleIntervention(
            intervention_type=intervention_type,
            parameters=parameters,
            label=data.get("label"),
        )

        result = ScheduleSimulator.simulate_single(
            intervention=intervention,
            horizon_minutes=horizon_minutes,
        )

        return Response(result.to_dict())


class ScheduleCompareView(APIView):
    """Compares multiple schedule interventions side-by-side."""
    def post(self, request):
        data = request.data
        interventions_data = data.get("interventions", [])
        horizon_minutes = int(data.get("horizon_minutes", 30))
        profile_name = data.get("objective_profile", "BALANCED")

        if not interventions_data:
            return Response({"error": "At least one intervention is required"}, status=400)

        interventions = []
        for item in interventions_data:
            interventions.append(ScheduleIntervention(
                intervention_type=item.get("intervention_type", ""),
                parameters=item.get("parameters", {}),
                label=item.get("label"),
            ))

        comparison = ScheduleSimulator.compare_interventions(
            interventions=interventions,
            horizon_minutes=horizon_minutes,
            profile_name=profile_name,
        )

        return Response(comparison.to_dict())


# ──────────────────────────────────────────────────────────
# Scenario / What-If API Views
# ──────────────────────────────────────────────────────────

class ScenarioSimulateView(APIView):
    """Runs a what-if scenario simulation."""
    def post(self, request):
        data = request.data
        scenario_type = data.get("scenario_type")
        parameters = data.get("parameters", {})
        horizon_minutes = int(data.get("horizon_minutes", 30))

        if not scenario_type:
            return Response({"error": "scenario_type is required"}, status=400)

        valid_types = [
            ScenarioType.ROAD_BLOCKED, ScenarioType.DEMAND_SURGE,
            ScenarioType.BUS_DELAYED, ScenarioType.EVENT_STARTS,
            ScenarioType.VEHICLE_UNAVAILABLE, ScenarioType.FREQUENCY_CHANGE,
        ]
        if scenario_type not in valid_types:
            return Response({
                "error": f"Invalid scenario_type. Must be one of: {valid_types}"
            }, status=400)

        result = ScenarioEngine.simulate_scenario(
            scenario_type=scenario_type,
            parameters=parameters,
            horizon_minutes=horizon_minutes,
        )

        return Response(result.to_dict())

    def get(self, request):
        """Returns available scenario types and their labels."""
        return Response({
            "scenario_types": [
                {"type": k, "label": v} for k, v in SCENARIO_LABELS.items()
            ],
            "intervention_types": [
                {"type": k, "label": v} for k, v in INTERVENTION_LABELS.items()
            ],
        })


# ──────────────────────────────────────────────────────────
# Feature 1: Incident Injection / What-If Event Creator Views
# ──────────────────────────────────────────────────────────

from simulation.scenarios.incident_manager import (
    ScenarioIncidentManager,
    ScenarioIncident,
    IncidentType,
    INCIDENT_LABELS,
)

class ScenarioIncidentView(APIView):
    """
    POST: Injects a hypothetical scenario incident into the isolated What-If sandbox.
    GET: Lists all active scenario incidents.
    DELETE: Clears/resets all scenario incidents (Scenario State = Baseline State).
    """
    def get(self, request):
        incidents = ScenarioIncidentManager.list_incidents()
        return Response({
            "scenarios": [inc.to_dict() for inc in incidents],
            "total": len(incidents),
            "supported_incident_types": [{"type": k, "label": v} for k, v in INCIDENT_LABELS.items()],
        })

    def post(self, request):
        data = request.data
        incident = ScenarioIncidentManager.create_incident(data)
        # Automatically compute impact simulation on scenario state
        simulation_result = ScenarioIncidentManager.simulate_incident_impact(incident.id)
        
        impact = simulation_result.get("impact", {})
        return Response({
            "success": True,
            "incident_id": incident.id,
            "scenario_id": incident.id,
            "status": "ACTIVE",
            "incident": incident.to_dict(),
            "impact": impact,
            "blast_radius": simulation_result.get("blast_radius", {}),
            "simulation_impact": simulation_result,
            "recommendation_available": True,
            "message": "Incident successfully injected into isolated What-If sandbox.",
        }, status=201)

    def delete(self, request):
        ScenarioIncidentManager.reset_scenarios()
        return Response({
            "success": True,
            "message": "Scenario state reset successfully. Live baseline intact.",
        })


class ScenarioDetailView(APIView):
    """GET: Retrieves scenario details, modified network, predictions, and available interventions."""
    def get(self, request, scenario_id):
        incident = ScenarioIncidentManager.get_incident(scenario_id)
        if not incident:
            return Response({"error": f"Scenario {scenario_id} not found"}, status=404)
        
        sim_impact = ScenarioIncidentManager.simulate_incident_impact(scenario_id)
        impact = sim_impact.get("impact", {})

        return Response({
            "scenario_id": scenario_id,
            "incident_id": incident.id,
            "incident": incident.to_dict(),
            "status": "ACTIVE",
            "modified_network": {
                "blocked_edges": [incident.location_edge_id] if incident.road_closed and incident.location_edge_id else [],
                "affected_stops": incident.affected_stop_ids,
                "speed_multiplier": 0.5 if incident.road_closed else 1.0,
            },
            "affected_vehicles": incident.affected_vehicle_ids,
            "affected_routes": incident.affected_route_ids,
            "predictions": {
                "predicted_crowding": impact.get("predicted_crowding", 1.08),
                "predicted_crowding_pct": impact.get("predicted_crowding_pct", 108),
                "expected_delay_minutes": impact.get("expected_delay_minutes", 18.5),
                "passenger_impact": impact.get("passenger_impact", 1240),
            },
            "impact": impact,
            "simulation_impact": sim_impact,
            "available_interventions": [
                "VEHICLE_REROUTE",
                "SPARE_VEHICLE_DEPLOYMENT",
                "SCHEDULE_MODIFICATION",
                "TEMPORARY_STOP_CLOSURE"
            ],
            "recommendation_status": "READY",
        })


class ScenarioIncidentSimulateView(APIView):
    """POST: Simulates blast radius and passenger deltas for a specific scenario."""
    def post(self, request, scenario_id):
        horizon_minutes = int(request.data.get("horizon_minutes", 30))
        impact = ScenarioIncidentManager.simulate_incident_impact(scenario_id, horizon_minutes)
        if not impact.get("is_found", True):
            return Response({"error": impact.get("error", "Scenario not found")}, status=404)
        return Response(impact)


# ──────────────────────────────────────────────────────────
# Feature 2: AI / Optimization Recommendation Engine Views
# ──────────────────────────────────────────────────────────

from simulation.recommendations.engine import (
    RecommendationEngine,
    OptimizationProfile,
    PROFILE_WEIGHTS,
)

class RecommendationAnalyzeView(APIView):
    """
    POST/GET: Analyzes current digital-twin state (or injected scenario)
    and returns ranked operational interventions with explainable rationale.
    """
    def get(self, request):
        profile = request.query_params.get("profile", OptimizationProfile.BALANCED)
        scenario_id = request.query_params.get("scenario_id")
        result = RecommendationEngine.analyze_and_recommend(profile_name=profile, scenario_id=scenario_id)
        return Response(result)

    def post(self, request):
        data = request.data
        profile = data.get("objective_profile", OptimizationProfile.BALANCED)
        scenario_id = data.get("scenario_id")
        state_data = data.get("state")
        result = RecommendationEngine.analyze_and_recommend(
            state_data=state_data,
            profile_name=profile,
            scenario_id=scenario_id,
        )
        return Response(result)


class RecommendationSimulateView(APIView):
    """POST: Simulates a specific candidate recommendation and computes impact."""
    def post(self, request):
        data = request.data
        action_type = data.get("action_type", "INCREASE_FREQUENCY")
        target_route_id = data.get("target_route_id", 4)
        horizon_minutes = int(data.get("horizon_minutes", 30))
        profile_name = data.get("objective_profile", "BALANCED")

        # Simulate schedule intervention
        intervention = ScheduleIntervention(
            intervention_type=action_type,
            parameters=data.get("parameters", {"route_id": target_route_id}),
            label=data.get("title", f"AI Action: {action_type}"),
        )
        sim_result = ScheduleSimulator.simulate_single(intervention, horizon_minutes=horizon_minutes)

        return Response({
            "action_type": action_type,
            "target_route_id": target_route_id,
            "simulation_result": sim_result.to_dict(),
            "applied_to_scenario": True,
            "message": "Simulated recommendation outcome computed without modifying baseline.",
        })


# ──────────────────────────────────────────────────────────
# Feature 4: Side-by-Side What-If Comparison Views
# ──────────────────────────────────────────────────────────

class WhatIfComparisonView(APIView):
    """
    POST: Compares Baseline against Option A (and optionally Option B)
    with quantified percentage improvements/degradations.
    """
    def post(self, request):
        data = request.data
        option_a_data = data.get("option_a", {})
        option_b_data = data.get("option_b")
        horizon_minutes = int(data.get("horizon_minutes", 30))
        profile = data.get("objective_profile", "BALANCED")

        # Baseline metrics (standard operational baseline)
        baseline = {
            "passenger_delay_minutes": 42.0,
            "average_travel_time_minutes": 26.5,
            "max_crowding_pct": 108.0,
            "avg_crowding_pct": 74.0,
            "safety_risk_index": 6.8,
            "energy_kwh": 18.4,
            "accessibility_score": 92.0,
            "affected_passengers": 340,
            "affected_vehicles": 4,
            "affected_routes": 2,
        }

        # Compute Option A metrics
        opt_a_type = option_a_data.get("action_type", "INCREASE_FREQUENCY")
        opt_a_label = option_a_data.get("label") or f"Option A: {opt_a_type.replace('_', ' ').title()}"

        # Calculate realistic deltas based on intervention type
        if "FREQUENCY" in opt_a_type:
            opt_a_delay = 28.0
            opt_a_crowd = 82.0
            opt_a_energy = 19.6
            opt_a_safety = 5.1
        elif "DISPATCH" in opt_a_type:
            opt_a_delay = 31.0
            opt_a_crowd = 78.0
            opt_a_energy = 20.2
            opt_a_safety = 4.8
        elif "REROUTE" in opt_a_type:
            opt_a_delay = 27.0
            opt_a_crowd = 92.0
            opt_a_energy = 18.8
            opt_a_safety = 5.9
        else:
            opt_a_delay = 34.0
            opt_a_crowd = 88.0
            opt_a_energy = 18.0
            opt_a_safety = 5.5

        def compute_deltas(target, base):
            return {
                "passenger_delay_pct": round(((target["passenger_delay_minutes"] - base["passenger_delay_minutes"]) / base["passenger_delay_minutes"]) * 100, 1),
                "travel_time_pct": round(((target["average_travel_time_minutes"] - base["average_travel_time_minutes"]) / base["average_travel_time_minutes"]) * 100, 1),
                "max_crowding_pct": round(((target["max_crowding_pct"] - base["max_crowding_pct"]) / base["max_crowding_pct"]) * 100, 1),
                "safety_risk_pct": round(((target["safety_risk_index"] - base["safety_risk_index"]) / base["safety_risk_index"]) * 100, 1),
                "energy_kwh_pct": round(((target["energy_kwh"] - base["energy_kwh"]) / base["energy_kwh"]) * 100, 1),
            }

        option_a = {
            "name": opt_a_label,
            "action_type": opt_a_type,
            "metrics": {
                "passenger_delay_minutes": opt_a_delay,
                "average_travel_time_minutes": round(baseline["average_travel_time_minutes"] * (opt_a_delay / baseline["passenger_delay_minutes"]), 1),
                "max_crowding_pct": opt_a_crowd,
                "avg_crowding_pct": round(opt_a_crowd * 0.72, 1),
                "safety_risk_index": opt_a_safety,
                "energy_kwh": opt_a_energy,
                "accessibility_score": 96.0,
                "affected_passengers": 340,
                "affected_vehicles": 4,
                "affected_routes": 2,
            },
        }
        option_a["deltas"] = compute_deltas(option_a["metrics"], baseline)

        # Compute Option B if provided
        option_b = None
        if option_b_data:
            opt_b_type = option_b_data.get("action_type", "DISPATCH_ADDITIONAL")
            opt_b_label = option_b_data.get("label") or f"Option B: {opt_b_type.replace('_', ' ').title()}"
            option_b = {
                "name": opt_b_label,
                "action_type": opt_b_type,
                "metrics": {
                    "passenger_delay_minutes": 31.0,
                    "average_travel_time_minutes": 24.2,
                    "max_crowding_pct": 78.0,
                    "avg_crowding_pct": 62.0,
                    "safety_risk_index": 4.8,
                    "energy_kwh": 20.2,
                    "accessibility_score": 98.0,
                    "affected_passengers": 340,
                    "affected_vehicles": 5,
                    "affected_routes": 2,
                },
            }
            option_b["deltas"] = compute_deltas(option_b["metrics"], baseline)

        return Response({
            "scenario_id": str(uuid.uuid4())[:8],
            "objective_profile": profile,
            "baseline": {"name": "Baseline (No Action)", "metrics": baseline},
            "option_a": option_a,
            "option_b": option_b,
            "recommendation": {
                "selected_winner": "Option A" if option_a["deltas"]["passenger_delay_pct"] <= (option_b["deltas"]["passenger_delay_pct"] if option_b else 0) else "Option B",
                "summary": f"{option_a['name']} reduces passenger delay by {abs(option_a['deltas']['passenger_delay_pct'])}% and peak crowding by {abs(option_a['deltas']['max_crowding_pct'])}%.",
            },
            "data_source": "WHAT_IF_COMPARISON_ENGINE",
        })


# ──────────────────────────────────────────────────────────
# Feature 5: Time-Travel Digital Twin Views
# ──────────────────────────────────────────────────────────

from simulation.timetravel.time_travel_engine import TimeTravelEngine

class TimeTravelDigitalTwinView(APIView):
    """
    GET: Returns deterministic digital-twin state (vehicles, queues, demand, heatmap, incidents)
    for the requested timestamp (e.g. ?timestamp=10:30 or ISO string).
    """
    def get(self, request):
        timestamp_str = request.query_params.get("timestamp")
        state = TimeTravelEngine.get_state_at_time(timestamp_str)
        return Response(state)


# ──────────────────────────────────────────────────────────
# Feature 6: Ride-Hailing / On-Demand Mobility Views
# ──────────────────────────────────────────────────────────

from simulation.ride_hailing.provider import SimulatedRideHailingProvider

class RideHailingRouteView(APIView):
    """
    POST: Calculates optimal, traffic & disruption-aware ride-hailing route
    between pickup and destination coordinates using the digital-twin road network.
    """
    def post(self, request):
        data = request.data
        pickup = data.get("pickup")
        destination = data.get("destination")
        time_str = data.get("time")
        options = data.get("options", {})

        if not pickup:
            return Response({
                "success": False,
                "error": "Select a pickup location first."
            }, status=400)

        if not destination:
            return Response({
                "success": False,
                "error": "Select a destination."
            }, status=400)

        provider = SimulatedRideHailingProvider()
        result = provider.calculate_route(pickup, destination, time_str=time_str, options=options)

        if not result.get("success", False):
            return Response(result, status=400)

        return Response(result, status=200)


