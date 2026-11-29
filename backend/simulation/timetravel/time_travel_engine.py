"""
Time-Travel Digital Twin State Engine for TransitTwin.

Provides deterministic simulation state for any requested timestamp,
allowing operators to scrub through time, observe disruption build-ups,
and replay operational interventions.
"""

from datetime import datetime, timedelta
import math
import hashlib
from typing import Dict, List, Any, Optional

from core.models import Stop, Edge, Vehicle
from simulation.scenarios.incident_manager import ScenarioIncidentManager


def _deterministic_sin(seed_str: str, time_val: float) -> float:
    """Generates a consistent smooth deterministic float in [-1.0, 1.0]."""
    h = int(hashlib.md5(seed_str.encode()).hexdigest()[:8], 16)
    phase = (h % 360) * (math.pi / 180.0)
    return math.sin(time_val + phase)


class TimeTravelEngine:
    """Computes deterministic Digital Twin state at any given timestamp."""

    @classmethod
    def get_state_at_time(cls, timestamp_str: Optional[str] = None, base_time: Optional[datetime] = None) -> dict:
        if timestamp_str:
            try:
                if len(timestamp_str) <= 5 and ":" in timestamp_str:
                    # e.g. "10:30"
                    now = datetime.now()
                    parts = timestamp_str.split(":")
                    target_time = now.replace(hour=int(parts[0]), minute=int(parts[1]), second=0, microsecond=0)
                else:
                    target_time = datetime.fromisoformat(timestamp_str.replace("Z", "+00:00"))
            except Exception:
                target_time = datetime.now()
        elif base_time:
            target_time = base_time
        else:
            target_time = datetime.now()

        # Time progress factor in minutes of day (0 to 1440)
        minute_of_day = target_time.hour * 60 + target_time.minute
        hour_fraction = target_time.hour + target_time.minute / 60.0

        # Diurnal Demand Curve (Peaks at 09:00-10:30 and 17:30-19:30)
        morning_peak = math.exp(-((hour_fraction - 9.5) ** 2) / 2.0)
        evening_peak = math.exp(-((hour_fraction - 18.0) ** 2) / 2.5)
        base_demand_factor = max(0.25, min(1.0, 0.35 + (0.65 * morning_peak) + (0.55 * evening_peak)))

        # Fetch stops & active incidents
        stops = list(Stop.objects.filter(is_active=True).values('id', 'name', 'lat', 'lon', 'capacity', 'is_accessible'))
        incidents = ScenarioIncidentManager.list_incidents()
        tt_naive = target_time.replace(tzinfo=None) if target_time.tzinfo else target_time
        active_incidents = [
            inc for inc in incidents 
            if (inc.start_time.replace(tzinfo=None) if inc.start_time.tzinfo else inc.start_time)
            <= tt_naive <=
            (inc.end_time.replace(tzinfo=None) if inc.end_time.tzinfo else inc.end_time)
        ]

        # -------------------------------------------------------------
        # 1. Compute Station Queues & Demand Metrics
        # -------------------------------------------------------------
        stops_state = {}
        heatmap_points = []
        total_waiting_passengers = 0

        for stop in stops:
            s_id = stop['id']
            capacity = stop.get('capacity') or 150
            
            # Deterministic variation by stop
            var = _deterministic_sin(f"stop-{s_id}", hour_fraction * 2.0) * 0.2
            multiplier = 1.0

            # Check if an incident hits this stop
            is_incident_stop = any(inc.location_stop_id == s_id for inc in active_incidents)
            if is_incident_stop:
                multiplier = max([inc.demand_multiplier for inc in active_incidents if inc.location_stop_id == s_id], default=1.8)

            effective_demand = max(5, int(capacity * (base_demand_factor + var) * multiplier))
            queue_count = int(effective_demand * 0.45)
            crowding_ratio = min(1.0, round(queue_count / max(1, capacity), 2))
            predicted_crowding_ratio = min(1.0, round(crowding_ratio * (1.15 if hour_fraction < 10.0 else 0.95), 2))

            total_waiting_passengers += queue_count

            stop_data = {
                "id": s_id,
                "name": stop['name'],
                "lat": stop['lat'],
                "lon": stop['lon'],
                "queue_count": queue_count,
                "capacity": capacity,
                "crowding_ratio": crowding_ratio,
                "predicted_crowding_ratio": predicted_crowding_ratio,
                "current_demand": effective_demand,
                "predicted_demand": int(effective_demand * 1.2),
                "is_incident_affected": is_incident_stop,
            }
            stops_state[f"STOP-{s_id}"] = stop_data

            # Point for Heatmap GeoJSON
            heatmap_points.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [stop['lon'], stop['lat']]},
                "properties": {
                    "stop_id": s_id,
                    "name": stop['name'],
                    "current_demand": effective_demand,
                    "predicted_demand": int(effective_demand * 1.2),
                    "crowding_ratio": crowding_ratio,
                    "predicted_crowding_ratio": predicted_crowding_ratio,
                    "intensity": crowding_ratio,
                }
            })

        # -------------------------------------------------------------
        # 2. Compute Deterministic Vehicle Positions along Routes
        # -------------------------------------------------------------
        vehicles = list(Vehicle.objects.all().values('id', 'identifier', 'vehicle_type', 'capacity', 'route_id'))
        vehicles_state = {}
        active_buses = 0
        delayed_buses = 0

        # Center reference coords around Bhubaneswar (85.83, 20.29)
        base_lon, base_lat = 85.83, 20.29

        for idx, v in enumerate(vehicles):
            v_id = v['identifier']
            capacity = v.get('capacity') or 45
            
            # Progress loop by time (completes loop every 40 minutes)
            speed_mult = 1.0
            is_delayed = False
            
            # Check if incident hits this bus
            if any(v_id in (getattr(inc, 'affected_vehicle_ids', None) or []) for inc in active_incidents):
                is_delayed = True
                speed_mult = 0.25

            progress = ((minute_of_day * 1.5 + idx * 7.5) * speed_mult) % 360.0
            rad = progress * (math.pi / 180.0)
            
            # Circular/elliptical orbital movement simulating route topology
            r_lon = 0.035 + (idx % 4) * 0.012
            r_lat = 0.025 + (idx % 3) * 0.008
            
            v_lon = base_lon + r_lon * math.cos(rad) + _deterministic_sin(f"v-lon-{v_id}", rad) * 0.004
            v_lat = base_lat + r_lat * math.sin(rad) + _deterministic_sin(f"v-lat-{v_id}", rad) * 0.004
            heading = (int(progress + 90)) % 360

            occupancy = min(capacity, int(capacity * base_demand_factor * (0.8 + (idx % 5) * 0.1)))
            status = "DELAYED" if is_delayed or (hour_fraction > 9.0 and idx % 6 == 0) else "ACTIVE"

            if status == "ACTIVE":
                active_buses += 1
            else:
                delayed_buses += 1

            vehicles_state[v_id] = {
                "identifier": v_id,
                "vehicle_type": v.get('vehicle_type', 'STANDARD_BUS'),
                "route_id": v.get('route_id') or (idx % 5 + 1),
                "lat": round(v_lat, 6),
                "lon": round(v_lon, 6),
                "heading": heading,
                "occupancy": occupancy,
                "capacity": capacity,
                "status": status,
                "speed_kmh": round(15.0 * speed_mult + (idx % 10), 1),
            }

        # Heatmap GeoJSON Collection
        heatmap_geojson = {
            "type": "FeatureCollection",
            "features": heatmap_points,
        }

        return {
            "timestamp": target_time.isoformat(),
            "formatted_time": target_time.strftime("%H:%M"),
            "minute_of_day": minute_of_day,
            "base_demand_factor": round(base_demand_factor, 2),
            "kpi": {
                "active_buses": active_buses,
                "delayed_buses": delayed_buses,
                "total_passengers_waiting": total_waiting_passengers,
                "avg_wait_time": f"{round(3.5 + base_demand_factor * 3.0, 1)} min",
                "max_crowding": round(max([s['crowding_ratio'] for s in stops_state.values()], default=0.65), 2),
            },
            "stops": stops_state,
            "vehicles": vehicles_state,
            "active_incidents": [inc.to_dict() for inc in active_incidents],
            "heatmap_geojson": heatmap_geojson,
            "data_source": "TIME_TRAVEL_ENGINE",
        }
