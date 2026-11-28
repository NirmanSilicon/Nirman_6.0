"""
Scenario presets and baseline train configurations for DemoSimulationProvider.
"""
from typing import Any


def resolve_overtake_config(
    corridor_id: str,
    scenario_mode: bool,
    scenario_name: str,
) -> tuple[bool, float, str, float]:
    """Return (hold_until_overtaken, target_km, target_code, min_hold_secs)."""
    if not scenario_mode:
        return False, 143.0, "BBS", 0.0

    is_src = scenario_name in ("SANTRAGACHI_CASCADE", "SRC_CASCADE")
    is_kolkata = not is_src and (
        scenario_name in ("KOLKATA_CASCADE", "KGP_CASCADE", "SER_CASCADE")
        or (
            corridor_id == "SER_HWH_KGP"
            and scenario_name not in ("KHURDA_CASCADE", "KUR_CASCADE", "DHAULI_CASCADE")
        )
    )
    is_khurda = scenario_name in ("KHURDA_CASCADE", "KUR_CASCADE")
    is_dhauli = scenario_name == "DHAULI_CASCADE"

    if is_src:
        return True, 7.0, "SRC", 720.0
    if is_kolkata:
        return True, 58.0, "MCA", 720.0
    if is_khurda:
        return True, 162.0, "KUR", 720.0
    if is_dhauli:
        return True, 128.0, "BRAG", 960.0
    return True, 143.0, "BBS", 0.0


def build_scenario_config(
    corridor_id: str,
    scenario_mode: bool,
    scenario_name: str,
) -> dict[str, Any]:
    """Build initial trains, freight zones, and weather for a corridor scenario or baseline."""
    if scenario_mode and scenario_name in ("SANTRAGACHI_CASCADE", "SRC_CASCADE"):
        return {
            "trains": {
                "12821": {
                    "name": "Steel Express",
                    "direction": "DN",
                    "priority_rank": 2,
                    "chainage_km": 7.0,
                    "speed_kmph": 0.0,
                    "delay_mins": 25.0,
                    "status": "AT_STATION_HALT",
                    "current_station": "SRC",
                    "next_station": "ULB",
                },
                "22895": {
                    "name": "Howrah–Ranchi Vande Bharat Express",
                    "direction": "DN",
                    "priority_rank": 1,
                    "chainage_km": 0.0,
                    "speed_kmph": 90.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_HIGH_SPEED",
                    "current_station": None,
                    "next_station": "SRC",
                },
                "12822": {
                    "name": "Steel Express",
                    "direction": "UP",
                    "priority_rank": 2,
                    "chainage_km": 58.0,
                    "speed_kmph": 110.0,
                    "delay_mins": 3.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "BZN",
                },
                "68001": {
                    "name": "Howrah–Kharagpur MEMU",
                    "direction": "DN",
                    "priority_rank": 4,
                    "chainage_km": 24.0,
                    "speed_kmph": 70.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "ULB",
                },
            },
            "injected_freights": {"DN_SRC_ULB": 20.0},
            "rain_mm_hr": 0.0,
            "weather_condition": "CLEAR",
        }

    if scenario_mode and (
        scenario_name in ("KOLKATA_CASCADE", "KGP_CASCADE", "SER_CASCADE")
        or (
            corridor_id == "SER_HWH_KGP"
            and scenario_name not in ("KHURDA_CASCADE", "KUR_CASCADE", "DHAULI_CASCADE")
        )
    ):
        return {
            "trains": {
                "12821": {
                    "name": "Steel Express",
                    "direction": "DN",
                    "priority_rank": 2,
                    "chainage_km": 58.0,
                    "speed_kmph": 0.0,
                    "delay_mins": 24.0,
                    "status": "AT_STATION_HALT",
                    "current_station": "MCA",
                    "next_station": "PKU",
                },
                "22895": {
                    "name": "Howrah–Ranchi Vande Bharat Express",
                    "direction": "DN",
                    "priority_rank": 1,
                    "chainage_km": 32.0,
                    "speed_kmph": 160.0,
                    "delay_mins": 2.0,
                    "status": "RUNNING_HIGH_SPEED",
                    "current_station": None,
                    "next_station": "MCA",
                },
                "12822": {
                    "name": "Steel Express",
                    "direction": "UP",
                    "priority_rank": 2,
                    "chainage_km": 91.0,
                    "speed_kmph": 95.0,
                    "delay_mins": 4.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "PKU",
                },
                "68001": {
                    "name": "Howrah–Kharagpur MEMU",
                    "direction": "DN",
                    "priority_rank": 4,
                    "chainage_km": 68.0,
                    "speed_kmph": 70.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "PKU",
                },
            },
            "injected_freights": {"DN_MCA_PKU": 20.0},
            "rain_mm_hr": 0.0,
            "weather_condition": "CLEAR",
        }

    if scenario_mode and scenario_name in ("KHURDA_CASCADE", "KUR_CASCADE"):
        return {
            "trains": {
                "12821": {
                    "name": "Dhauli Express",
                    "direction": "DN",
                    "priority_rank": 2,
                    "chainage_km": 162.0,
                    "speed_kmph": 0.0,
                    "delay_mins": 26.0,
                    "status": "AT_STATION_HALT",
                    "current_station": "KUR",
                    "next_station": "PURI",
                },
                "22895": {
                    "name": "Howrah-Puri Vande Bharat Express",
                    "direction": "DN",
                    "priority_rank": 1,
                    "chainage_km": 143.0,
                    "speed_kmph": 160.0,
                    "delay_mins": 2.0,
                    "status": "RUNNING_HIGH_SPEED",
                    "current_station": None,
                    "next_station": "KUR",
                },
                "18410": {
                    "name": "Sri Jagannath Express",
                    "direction": "UP",
                    "priority_rank": 3,
                    "chainage_km": 180.0,
                    "speed_kmph": 90.0,
                    "delay_mins": 5.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "KUR",
                },
                "58001": {
                    "name": "Bhadrak-Puri Passenger",
                    "direction": "DN",
                    "priority_rank": 4,
                    "chainage_km": 170.0,
                    "speed_kmph": 70.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "PURI",
                },
            },
            "injected_freights": {"DN_KUR_PURI": 20.0},
            "rain_mm_hr": 0.0,
            "weather_condition": "CLEAR",
        }

    if scenario_mode:
        return {
            "trains": {
                "12821": {
                    "name": "Dhauli Express",
                    "direction": "DN",
                    "priority_rank": 2,
                    "chainage_km": 115.0,
                    "speed_kmph": 29.0,
                    "delay_mins": 28.0,
                    "status": "CRAWLING_FREIGHT_DRAG",
                    "current_station": None,
                    "next_station": "BRAG",
                },
                "22895": {
                    "name": "Howrah-Puri Vande Bharat Express",
                    "direction": "DN",
                    "priority_rank": 1,
                    "chainage_km": 46.0,
                    "speed_kmph": 160.0,
                    "delay_mins": 2.0,
                    "status": "RUNNING_HIGH_SPEED",
                    "current_station": None,
                    "next_station": "BBS",
                },
                "18410": {
                    "name": "Sri Jagannath Express",
                    "direction": "UP",
                    "priority_rank": 3,
                    "chainage_km": 155.0,
                    "speed_kmph": 90.0,
                    "delay_mins": 5.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "BBS",
                },
                "58001": {
                    "name": "Bhadrak-Puri Passenger",
                    "direction": "DN",
                    "priority_rank": 4,
                    "chainage_km": 132.0,
                    "speed_kmph": 70.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "BBS",
                },
            },
            "injected_freights": {"DN_CTC_BRAG": 20.0},
            "rain_mm_hr": 2.0,
            "weather_condition": "OVERCAST",
        }

    if corridor_id == "SER_HWH_KGP":
        return {
            "trains": {
                "12821": {
                    "name": "Steel Express",
                    "direction": "DN",
                    "priority_rank": 2,
                    "chainage_km": 58.0,
                    "speed_kmph": 95.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "PKU",
                },
                "22895": {
                    "name": "Howrah–Ranchi Vande Bharat Express",
                    "direction": "DN",
                    "priority_rank": 1,
                    "chainage_km": 5.0,
                    "speed_kmph": 160.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_HIGH_SPEED",
                    "current_station": None,
                    "next_station": "SRC",
                },
                "12822": {
                    "name": "Steel Express",
                    "direction": "UP",
                    "priority_rank": 2,
                    "chainage_km": 95.0,
                    "speed_kmph": 95.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "BCK",
                },
                "68001": {
                    "name": "Howrah–Kharagpur MEMU",
                    "direction": "DN",
                    "priority_rank": 4,
                    "chainage_km": 68.0,
                    "speed_kmph": 70.0,
                    "delay_mins": 0.0,
                    "status": "RUNNING_NORMAL",
                    "current_station": None,
                    "next_station": "PKU",
                },
            },
            "injected_freights": {},
            "rain_mm_hr": 0.0,
            "weather_condition": "CLEAR",
        }

    return {
        "trains": {
            "12821": {
                "name": "Dhauli Express",
                "direction": "DN",
                "priority_rank": 2,
                "chainage_km": 115.0,
                "speed_kmph": 95.0,
                "delay_mins": 0.0,
                "status": "RUNNING_NORMAL",
                "current_station": None,
                "next_station": "BRAG",
            },
            "22895": {
                "name": "Howrah-Puri Vande Bharat Express",
                "direction": "DN",
                "priority_rank": 1,
                "chainage_km": 60.0,
                "speed_kmph": 160.0,
                "delay_mins": 0.0,
                "status": "RUNNING_HIGH_SPEED",
                "current_station": None,
                "next_station": "BBS",
            },
            "18410": {
                "name": "Sri Jagannath Express",
                "direction": "UP",
                "priority_rank": 3,
                "chainage_km": 155.0,
                "speed_kmph": 90.0,
                "delay_mins": 0.0,
                "status": "RUNNING_NORMAL",
                "current_station": None,
                "next_station": "BBS",
            },
            "58001": {
                "name": "Bhadrak-Puri Passenger",
                "direction": "DN",
                "priority_rank": 4,
                "chainage_km": 122.0,
                "speed_kmph": 70.0,
                "delay_mins": 0.0,
                "status": "RUNNING_NORMAL",
                "current_station": None,
                "next_station": "BRAG",
            },
        },
        "injected_freights": {},
        "rain_mm_hr": 0.0,
        "weather_condition": "CLEAR",
    }
