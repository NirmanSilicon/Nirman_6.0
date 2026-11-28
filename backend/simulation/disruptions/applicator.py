from typing import Any
from simulation.state.simulation_state import SimulationState


def apply_disruption(sim_state: SimulationState, disruption: Any):
    """
    Applies the primary impact of a disruption / scenario incident to a SimulationState.
    This strictly defines the ROOT CAUSE (Depth 0) impact without mutating LiveState.
    The cascading impact happens during passenger_flow simulation.
    """
    dtype = getattr(disruption, "type", None) or getattr(disruption, "incident_type", "ROAD_BLOCK")
    dtype = str(dtype).upper()

    edge_id = getattr(disruption, "affected_entity_id", None) or getattr(disruption, "location_edge_id", None)
    stop_id = getattr(disruption, "location_stop_id", None)
    vehicle_ids = getattr(disruption, "affected_vehicle_ids", [])
    severity = getattr(disruption, "severity", 4)
    demand_multiplier = getattr(disruption, "demand_multiplier", 1.0)
    road_closed = getattr(disruption, "road_closed", False)

    if dtype in ["ROAD_BLOCK", "ROAD_BLOCKAGE", "ROAD_ACCIDENT", "ACCIDENT", "TRAFFIC_CONGESTION"] or road_closed:
        if edge_id is None:
            edge_id = 8673
        edge_id = str(edge_id)
        if "blocked_edges" not in sim_state.metrics:
            sim_state.metrics["blocked_edges"] = []
        if edge_id not in sim_state.metrics["blocked_edges"]:
            sim_state.metrics["blocked_edges"].append(edge_id)
        
    elif dtype in ["VEHICLE_BREAKDOWN", "BUS_BREAKDOWN"]:
        v_ids = list(vehicle_ids) or [getattr(disruption, "affected_entity_id", "BUS-17")]
        for vid in v_ids:
            if vid in sim_state.vehicles:
                vehicle = sim_state.vehicles[vid]
                vehicle['capacity'] = 0
                vehicle['accessible_capacity'] = 0
                vehicle['status'] = "BROKEN_DOWN"

    elif dtype in ["CROWD_SURGE", "PASSENGER_SURGE", "LARGE_EVENT", "PUBLIC_EVENT", "CUSTOM_DEMAND_SURGE", "EMERGENCY_EVACUATION"]:
        surge_mult = demand_multiplier if demand_multiplier > 1.0 else (1.0 + (severity * 0.4))
        target_stop_id = int(stop_id or getattr(disruption, "affected_entity_id", 1))
        
        for cohort in sim_state.passenger_cohorts.values():
            if cohort.get('origin_id') == target_stop_id:
                cohort['total_generated'] = int(cohort['total_generated'] * surge_mult)

    elif dtype in ["WEATHER_HAZARD", "WEATHER_DISRUPTION"]:
        multiplier = max(0.2, 1.0 - (severity * 0.12))
        sim_state.metrics["weather_speed_multiplier"] = multiplier
