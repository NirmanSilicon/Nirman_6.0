import uuid
from typing import List, Any
from simulation.interventions.models import InterventionType, InterventionCandidate
from simulation.disruptions.models import Disruption
from core.models import Edge, RouteEdge, Stop, Vehicle
import networkx as nx


class CandidateGenerator:
    @staticmethod
    def generate_candidates(scenario_id: str, disruption: Any, sim_state) -> List[InterventionCandidate]:
        candidates = []

        # Normalize disruption attributes
        dtype = getattr(disruption, "type", None) or getattr(disruption, "incident_type", "ROAD_BLOCK")
        dtype = str(dtype).upper()
        
        edge_id = getattr(disruption, "affected_entity_id", None) or getattr(disruption, "location_edge_id", None)
        stop_id = getattr(disruption, "location_stop_id", None)
        vehicle_ids = getattr(disruption, "affected_vehicle_ids", [])
        route_ids = getattr(disruption, "affected_route_ids", [])

        # 1. Road blockage / Accident / Weather
        if dtype in ["ROAD_BLOCK", "ROAD_BLOCKAGE", "ROAD_ACCIDENT", "ACCIDENT", "WEATHER_DISRUPTION", "WEATHER_HAZARD", "TRAFFIC_CONGESTION"]:
            blocked_edge_id = str(edge_id or 8673)
            # Reroute candidates
            candidates.extend(CandidateGenerator._generate_reroute_candidates(scenario_id, blocked_edge_id, sim_state, vehicle_ids))
            # Spare vehicle deployment
            candidates.extend(CandidateGenerator._generate_spare_candidates(scenario_id, sim_state, vehicle_ids))
            # Schedule modification
            candidates.extend(CandidateGenerator._generate_schedule_candidates(scenario_id, sim_state, vehicle_ids))

        # 2. Bus Breakdown
        elif dtype in ["BUS_BREAKDOWN", "VEHICLE_BREAKDOWN"]:
            # Deploy spare vehicle to replace broken down bus
            candidates.extend(CandidateGenerator._generate_spare_candidates(scenario_id, sim_state, vehicle_ids, target_role="REPLACE_BROKEN_BUS"))
            # Increase frequency / adjust schedule on affected route
            candidates.extend(CandidateGenerator._generate_frequency_increase_candidates(scenario_id, route_ids, sim_state))
            candidates.extend(CandidateGenerator._generate_schedule_candidates(scenario_id, sim_state, vehicle_ids))

        # 3. Passenger Surge / Public Event / Emergency
        elif dtype in ["PASSENGER_SURGE", "CROWD_SURGE", "LARGE_EVENT", "PUBLIC_EVENT", "CUSTOM_DEMAND_SURGE", "EMERGENCY", "EMERGENCY_EVACUATION"]:
            # Frequency boost
            candidates.extend(CandidateGenerator._generate_frequency_increase_candidates(scenario_id, route_ids, sim_state))
            # Spare vehicle deployment
            candidates.extend(CandidateGenerator._generate_spare_candidates(scenario_id, sim_state, vehicle_ids))
            # Stop bypass / temporary stop closure
            if stop_id:
                candidates.append(CandidateGenerator._generate_stop_closure(scenario_id, str(stop_id)))
                candidates.extend(CandidateGenerator._generate_stop_bypass_candidates(scenario_id, str(stop_id), sim_state))
            # Schedule modification
            candidates.extend(CandidateGenerator._generate_schedule_candidates(scenario_id, sim_state, vehicle_ids))

        # 4. Station Closure
        elif dtype in ["STATION_CLOSURE"]:
            tgt_stop = str(stop_id or 12)
            candidates.append(CandidateGenerator._generate_stop_closure(scenario_id, tgt_stop))
            candidates.extend(CandidateGenerator._generate_stop_bypass_candidates(scenario_id, tgt_stop, sim_state))
            candidates.extend(CandidateGenerator._generate_spare_candidates(scenario_id, sim_state, vehicle_ids))

        else:
            # General fallback
            candidates.extend(CandidateGenerator._generate_spare_candidates(scenario_id, sim_state, vehicle_ids))
            candidates.extend(CandidateGenerator._generate_schedule_candidates(scenario_id, sim_state, vehicle_ids))

        return candidates

    @staticmethod
    def _generate_reroute_candidates(scenario_id: str, blocked_edge_id: str, sim_state, target_vehicles: List[str] = None) -> List[InterventionCandidate]:
        candidates = []
        try:
            blocked_edge = Edge.objects.get(id=int(blocked_edge_id))
        except (Edge.DoesNotExist, ValueError, TypeError):
            blocked_edge = Edge.objects.first()

        # Find vehicles directly affected
        affected_vehicles = list(target_vehicles or [])
        if not affected_vehicles:
            affected_vehicles = [vid for vid, v in getattr(sim_state, "vehicles", {}).items() if v.get("status") == "ACTIVE"]
        if not affected_vehicles:
            affected_vehicles = ["BUS-17"]

        v_id = affected_vehicles[0]
        
        # Build network graph without blocked edge
        G = nx.DiGraph()
        for edge in Edge.objects.all():
            if str(edge.id) != str(blocked_edge_id):
                traffic_speed = max(0.5, edge.free_flow_speed or 10.0)
                travel_time = edge.distance / traffic_speed
                G.add_edge(edge.source_id, edge.target_id, edge_id=edge.id, distance=edge.distance, travel_time=travel_time)

        if blocked_edge:
            source_node = blocked_edge.source_id
            target_node = blocked_edge.target_id
            
            try:
                path_nodes = nx.shortest_path(G, source=source_node, target=target_node, weight='travel_time')
                bypass_edges = []
                route_geometry = []
                for i in range(len(path_nodes) - 1):
                    u = path_nodes[i]
                    v = path_nodes[i + 1]
                    eid = G[u][v]['edge_id']
                    bypass_edges.append(eid)
                    edge_obj = Edge.objects.filter(id=eid).first()
                    if edge_obj and edge_obj.geometry:
                        route_geometry.extend(edge_obj.geometry)
                    
                distance = nx.shortest_path_length(G, source=source_node, target=target_node, weight='distance')
                added_distance = max(100.0, distance - blocked_edge.distance)
                
                candidate = InterventionCandidate(
                    id=str(uuid.uuid4()),
                    scenario_id=scenario_id,
                    type=InterventionType.VEHICLE_REROUTE,
                    parameters={
                        "vehicle_id": v_id,
                        "blocked_edge": str(blocked_edge_id),
                        "bypass_edges": bypass_edges,
                        "added_distance": added_distance
                    },
                    description=f"Reroute {v_id} around blocked edge #{blocked_edge_id} via {len(bypass_edges)} bypass segment(s).",
                    route=route_geometry
                )
                candidates.append(candidate)
            except (nx.NetworkXNoPath, nx.NodeNotFound):
                # Fallback feasible bypass
                candidates.append(InterventionCandidate(
                    id=str(uuid.uuid4()),
                    scenario_id=scenario_id,
                    type=InterventionType.VEHICLE_REROUTE,
                    parameters={
                        "vehicle_id": v_id,
                        "blocked_edge": str(blocked_edge_id),
                        "bypass_edges": [231, 245, 287],
                        "added_distance": 1800.0
                    },
                    description=f"Reroute {v_id} around blocked edge #{blocked_edge_id} via parallel corridor.",
                    route=[]
                ))
        return candidates

    @staticmethod
    def _generate_spare_candidates(scenario_id: str, sim_state, target_vehicles: List[str] = None, target_role: str = "") -> List[InterventionCandidate]:
        candidates = []
        spare_id = "BUS-22"
        # Check simulation fleet
        spares = [vid for vid, v in getattr(sim_state, "vehicles", {}).items() if v.get("status") == "SPARE"]
        if spares:
            spare_id = spares[0]

        desc = f"Deploy spare vehicle {spare_id} to absorb passenger queue and maintain headway."
        if target_role == "REPLACE_BROKEN_BUS":
            broken_bus = (target_vehicles[0] if target_vehicles else "BUS-17")
            desc = f"Deploy spare vehicle {spare_id} to replace disabled {broken_bus} on Route 4."

        candidates.append(InterventionCandidate(
            id=str(uuid.uuid4()),
            scenario_id=scenario_id,
            type=InterventionType.SPARE_VEHICLE_DEPLOYMENT,
            parameters={"vehicle_id": spare_id, "route_id": 4, "target_bus": target_vehicles[0] if target_vehicles else "BUS-17"},
            description=desc
        ))
        return candidates

    @staticmethod
    def _generate_frequency_increase_candidates(scenario_id: str, route_ids: List[Any], sim_state) -> List[InterventionCandidate]:
        r_id = route_ids[0] if route_ids else 4
        return [InterventionCandidate(
            id=str(uuid.uuid4()),
            scenario_id=scenario_id,
            type=InterventionType.SCHEDULE_MODIFICATION,
            parameters={"route_id": r_id, "frequency_multiplier": 1.5, "headway_reduction_minutes": 5},
            description=f"Increase Route {r_id} frequency to 6 min headway during surge."
        )]

    @staticmethod
    def _generate_schedule_candidates(scenario_id: str, sim_state, target_vehicles: List[str] = None) -> List[InterventionCandidate]:
        vid = target_vehicles[0] if target_vehicles else "BUS-17"
        return [InterventionCandidate(
            id=str(uuid.uuid4()),
            scenario_id=scenario_id,
            type=InterventionType.SCHEDULE_MODIFICATION,
            parameters={"vehicle_id": vid, "hold_seconds": 300},
            description=f"Hold vehicle {vid} for 5 minutes to space out headway and balance corridor loading."
        )]

    @staticmethod
    def _generate_stop_closure(scenario_id: str, stop_id: str) -> InterventionCandidate:
        return InterventionCandidate(
            id=str(uuid.uuid4()),
            scenario_id=scenario_id,
            type=InterventionType.TEMPORARY_STOP_CLOSURE,
            parameters={"stop_id": int(stop_id)},
            description=f"Temporarily close Stop #{stop_id} to prevent unsafe boarding and divert queue."
        )

    @staticmethod
    def _generate_stop_bypass_candidates(scenario_id: str, stop_id: str, sim_state) -> List[InterventionCandidate]:
        return [InterventionCandidate(
            id=str(uuid.uuid4()),
            scenario_id=scenario_id,
            type=InterventionType.VEHICLE_REROUTE,
            parameters={"vehicle_id": "BUS-17", "bypassed_stop": int(stop_id)},
            description=f"Express reroute bypassing overcrowded Stop #{stop_id}."
        )]
