from simulation.interventions.models import InterventionType, InterventionCandidate
from simulation.state.simulation_state import SimulationState
from core.models import Edge, RouteEdge, Stop


def apply_intervention_to_state(sim_state: SimulationState, candidate: InterventionCandidate):
    """
    Applies the proposed intervention physically to the isolated SimulationState
    before it gets run through the PassengerFlowSimulator.
    """
    if candidate.type == InterventionType.VEHICLE_REROUTE:
        v_id = candidate.parameters.get("vehicle_id", "BUS-17")
        bypass_edge_ids = candidate.parameters.get("bypass_edges", [])
        if "route_overrides" not in sim_state.metrics:
            sim_state.metrics["route_overrides"] = {}
        sim_state.metrics["route_overrides"][v_id] = bypass_edge_ids
        
    elif candidate.type == InterventionType.SPARE_VEHICLE_DEPLOYMENT:
        v_id = candidate.parameters.get("vehicle_id", "BUS-22")
        if v_id in sim_state.vehicles:
            sim_state.vehicles[v_id]["status"] = "ACTIVE"
            sim_state.vehicles[v_id]["capacity"] = 50
            sim_state.vehicles[v_id]["occupancy"] = 0
            if "route_overrides" not in sim_state.metrics:
                sim_state.metrics["route_overrides"] = {}
            sim_state.metrics["route_overrides"][v_id] = [8674]
            
    elif candidate.type == InterventionType.SCHEDULE_MODIFICATION:
        v_id = candidate.parameters.get("vehicle_id")
        hold_seconds = candidate.parameters.get("hold_seconds", 300)
        if v_id:
            if "holds" not in sim_state.metrics:
                sim_state.metrics["holds"] = {}
            sim_state.metrics["holds"][v_id] = hold_seconds
        r_id = candidate.parameters.get("route_id")
        if r_id:
            if "frequency_boosts" not in sim_state.metrics:
                sim_state.metrics["frequency_boosts"] = {}
            sim_state.metrics["frequency_boosts"][r_id] = candidate.parameters.get("frequency_multiplier", 1.5)
            
    elif candidate.type == InterventionType.TEMPORARY_STOP_CLOSURE:
        stop_id = candidate.parameters.get("stop_id", 1)
        if "closed_stops" not in sim_state.metrics:
            sim_state.metrics["closed_stops"] = set()
        sim_state.metrics["closed_stops"].add(int(stop_id))
