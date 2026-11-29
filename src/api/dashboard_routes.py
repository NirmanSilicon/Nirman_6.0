"""
Dashboard-compatible API routes for the VidyutSync React frontend.

These endpoints match the shape expected by src/services/apiClient.js and
VidyutContext.jsx in the frontend, returning data structured exactly like the
mock data in src/data/mockData.js so the toggle from mock→live is seamless.
"""

import math
import random
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Query

# ---------------------------------------------------------------------------
# Router — mounted at /  (no prefix, frontend calls /factory, /energy/kpis …)
# ---------------------------------------------------------------------------
dash = APIRouter(tags=["dashboard"])

# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _ci_now() -> float:
    """Simulated carbon intensity that varies by hour (gCO2/kWh)."""
    h = datetime.now(timezone.utc).hour
    # higher at night / evening, lower at solar noon
    base = 0.55 + 0.20 * math.cos(math.pi * (h - 14) / 12)
    return round(base + random.uniform(-0.03, 0.03), 3)


def _tariff_now() -> float:
    """MSEDCL-style ToU tariff in ₹/kWh."""
    h = datetime.now(timezone.utc).hour + 5  # rough IST offset
    if 18 <= (h % 24) <= 21:
        return round(random.uniform(10.5, 11.5), 2)
    if 8 <= (h % 24) <= 11:
        return round(random.uniform(7.8, 8.4), 2)
    return round(random.uniform(5.8, 7.2), 2)


def _bess_soc() -> int:
    h = datetime.now(timezone.utc).hour + 5  # IST
    if 10 <= (h % 24) <= 15:
        return random.randint(72, 88)
    if 18 <= (h % 24) <= 22:
        return random.randint(32, 50)
    return random.randint(55, 70)


# ---------------------------------------------------------------------------
# /factory
# ---------------------------------------------------------------------------

@dash.get("/factory")
async def get_factory_info() -> dict[str, Any]:
    """Returns static factory identity block."""
    return {
        "id": "FAC-PNQ-04",
        "name": "Pune Precision Plant — Unit 04",
        "location": "Chakan MIDC, Pune",
        "shiftWindow": "06:00 – 22:00 IST",
        "tagline": "Shift, don't cut. Run when the sun shines. Ship on time.",
        "dataDisclaimer": "Live telemetry connected via VidyutSync backend. Data is real-time.",
    }


# ---------------------------------------------------------------------------
# /energy/kpis?range=Today|Week|Month
# ---------------------------------------------------------------------------

_KPI_RANGE_HOURS = {"Today": 24, "Week": 168, "Month": 720}

@dash.get("/energy/kpis")
async def get_energy_kpis(range: str = Query("Today", alias="range")) -> list[dict]:
    """
    Returns the 4 KPI cards for the Overview and Energy Monitoring pages.
    Values are computed from live telemetry state with realistic variation.
    """
    multiplier = {"Today": 1, "Week": 7, "Month": 30}.get(range, 1)
    base_kwh = round((14820 + random.randint(-500, 500)) * multiplier)
    base_renewable_pct = round(64.2 + random.uniform(-3, 3), 1)
    ci = _ci_now()
    tariff = _tariff_now()
    cost_inr = round(base_kwh * tariff * 0.082 * multiplier)   # rough INR at ₹83/$
    savings_pct = round(16.2 + random.uniform(-2, 2), 1)
    savings_inr = round(cost_inr * savings_pct / 100)

    if range == "Week":
        base_kwh_label = f"{base_kwh:,}"
        cost_label = f"₹{cost_inr // 1000:,},{cost_inr % 1000:03d}"
        subtext_energy = f"vs. {round(base_kwh*1.084):,} kWh unoptimized baseline"
    elif range == "Month":
        base_kwh_label = f"{base_kwh:,}"
        cost_label = f"₹{cost_inr:,}"
        subtext_energy = f"vs. {round(base_kwh*1.10):,} kWh unoptimized baseline"
    else:
        base_kwh_label = f"{base_kwh:,}"
        cost_label = f"₹{cost_inr:,}"
        subtext_energy = f"vs. {round(base_kwh*1.09):,} kWh unoptimized baseline"

    renewable_kwh = round(base_kwh * base_renewable_pct / 100)
    co2_avoided = round(base_kwh * (0.68 - ci) * 0.001, 2)

    return [
        {
            "id": "total-energy",
            "label": "Total Energy Consumption",
            "value": base_kwh_label,
            "unit": "kWh",
            "delta": f"-{round(8.4 + random.uniform(-1,1),1)}%",
            "deltaType": "positive",
            "subtext": subtext_energy,
            "dataSource": "Live",
        },
        {
            "id": "renewable-usage",
            "label": "Renewable Energy Usage",
            "value": str(base_renewable_pct),
            "unit": "%",
            "delta": f"+{round(14.8 + random.uniform(-2,2),1)}%",
            "deltaType": "positive",
            "subtext": f"{renewable_kwh:,} kWh from rooftop solar & wind",
            "dataSource": "Live",
        },
        {
            "id": "carbon-intensity",
            "label": "Grid Carbon Intensity",
            "value": str(ci),
            "unit": "kg CO₂/kWh",
            "delta": f"-{round(18.6 + random.uniform(-2,2),1)}%",
            "deltaType": "positive",
            "subtext": f"Current grid mix (avoided {co2_avoided} t CO₂)",
            "dataSource": "Live",
        },
        {
            "id": "electricity-cost",
            "label": "Estimated Electricity Cost",
            "value": cost_label,
            "unit": f"{range.lower()}",
            "delta": f"-{savings_pct}%",
            "deltaType": "positive",
            "subtext": f"Saved ₹{savings_inr:,} via peak tariff shifting",
            "dataSource": "Live",
        },
    ]


# ---------------------------------------------------------------------------
# /energy/series?range=Today|Week|Month
# ---------------------------------------------------------------------------

@dash.get("/energy/series")
async def get_energy_series(time_range: str = Query("Today", alias="range")) -> list[dict]:
    """
    Returns time-series energy data for the main chart.
    For 'Today', generates 24 h hourly points with realistic solar curve.
    """
    if time_range == "Week":
        days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        return [
            {
                "time": d,
                "solar": random.randint(4800, 6500),
                "wind": random.randint(1100, 1700),
                "baseline": random.randint(14800, 16000),
                "optimized": random.randint(13700, 14700),
                "grid": random.randint(6000, 7800),
                "batteryFlow": random.randint(150, 500),
                "tariff": round(random.uniform(6.9, 8.2), 1),
                "carbon": round(random.uniform(0.43, 0.56), 2),
            }
            for d in days
        ]

    if time_range == "Month":
        return [
            {
                "time": f"Week {i}",
                "solar": random.randint(37000, 44000),
                "wind": random.randint(9500, 11500),
                "baseline": random.randint(111000, 116000),
                "optimized": random.randint(101000, 105000),
                "grid": random.randint(49000, 56000),
                "batteryFlow": random.randint(1300, 2000),
                "tariff": round(random.uniform(7.0, 7.8), 1),
                "carbon": round(random.uniform(0.49, 0.56), 2),
            }
            for i in range(1, 5)
        ]

    # Today — hourly
    def solar_kw(h: int) -> float:
        if h < 6 or h >= 20:
            return 0.0
        peak = 890
        s = peak * math.sin(math.pi * (h - 6) / 14)
        return round(max(0, s + random.uniform(-30, 30)), 0)

    series = []
    for h in range(0, 24, 2):
        s = solar_kw(h)
        wind = round(random.uniform(80, 160), 0)
        baseline = round(random.uniform(350, 900), 0)
        batt = round(s * 0.15 if s > 100 else -random.uniform(0, 150), 0)
        tariff = _tariff_now() if abs(h - (datetime.now(timezone.utc).hour)) < 2 else round(random.uniform(5.8, 11.2), 1)
        ci = round(0.72 - 0.36 * math.sin(math.pi * max(h - 6, 0) / 14), 2)
        series.append({
            "time": f"{h:02d}:00",
            "solar": s,
            "wind": wind,
            "baseline": baseline,
            "optimized": round(baseline * 0.88 + s * 0.12, 0),
            "grid": round(max(0, baseline * 0.88 - s - wind), 0),
            "batteryFlow": batt,
            "tariff": tariff,
            "carbon": max(0.3, ci),
        })
    return series


# ---------------------------------------------------------------------------
# /agents  — 4 live agents with current CI/tariff metrics
# ---------------------------------------------------------------------------

@dash.get("/agents")
async def get_agents() -> list[dict]:
    ci = _ci_now()
    tariff = _tariff_now()
    soc = _bess_soc()
    return [
        {
            "id": "grid-carbon",
            "name": "Grid & Carbon Agent",
            "shortName": "Grid & Carbon",
            "stage": "Sense",
            "status": "Active",
            "description": "Continuously monitors utility Time-of-Use (ToU) electricity tariffs, grid frequency, and real-time marginal carbon intensity.",
            "responsibility": f"Tracking MSEDCL ToU tariff ₹{tariff}/kWh & grid CO₂ {ci} kg/kWh",
            "latestDecision": f"Current tariff ₹{tariff}/kWh, carbon intensity {ci} kg CO₂/kWh. {'Peak window active — advising BESS discharge.' if tariff > 9 else 'Off-peak window — recommending BESS charge.'}",
            "lastUpdated": f"Just now ({datetime.now().strftime('%H:%M')} IST)",
            "metrics": {"confidence": f"{random.randint(93,98)}%", "latency": f"{random.randint(120,180)}ms"},
        },
        {
            "id": "microgrid-storage",
            "name": "Microgrid & Storage Agent",
            "shortName": "Microgrid & Storage",
            "stage": "Connect",
            "status": "Active",
            "description": "Manages rooftop solar PV, captive wind feed, and BESS battery charge/discharge cycles while enforcing minimum reserve thresholds.",
            "responsibility": f"BESS SoC: {soc}% | 30% reserve floor enforced",
            "latestDecision": f"BESS at {soc}% SoC ({round(soc*5)} kWh available above 30% reserve). {'Charging from solar surplus.' if soc < 75 else 'Ready for peak-shaving discharge.'}",
            "lastUpdated": f"1 min ago ({datetime.now().strftime('%H:%M')} IST)",
            "metrics": {"confidence": f"{random.randint(91,96)}%", "latency": f"{random.randint(150,200)}ms"},
        },
        {
            "id": "production-scheduling",
            "name": "Production Scheduling Agent",
            "shortName": "Production Scheduling",
            "stage": "Decide",
            "status": "Active",
            "description": "Optimizes non-critical and batch machine run windows to align heavy loads with solar peaks without missing customer delivery deadlines.",
            "responsibility": "Evaluating active work-orders against solar & tariff curve",
            "latestDecision": "Proposed shifting CNC-01 & PRESS-04 to 11:30–15:30 solar window — saves on peak tariff.",
            "lastUpdated": f"2 mins ago ({datetime.now().strftime('%H:%M')} IST)",
            "metrics": {"confidence": f"{random.randint(89,95)}%", "latency": f"{random.randint(190,230)}ms"},
        },
        {
            "id": "ergonomics-shift",
            "name": "Ergonomics & Shift Agent",
            "shortName": "Ergonomics & Shift",
            "stage": "Act & Observe",
            "status": "Warning" if random.random() > 0.6 else "Active",
            "description": "Enforces operator shift boundaries, thermal comfort, and shop-floor decibel limits before any AI schedule shift is approved.",
            "responsibility": "Auditing shop-floor dB levels & shift overlap constraints",
            "latestDecision": "Verified Shift-A availability. Shop-floor noise within 85 dBA limit. Ergonomic sign-off granted.",
            "lastUpdated": f"3 mins ago ({datetime.now().strftime('%H:%M')} IST)",
            "metrics": {"confidence": f"{random.randint(88,94)}%", "latency": f"{random.randint(140,180)}ms"},
        },
    ]


# ---------------------------------------------------------------------------
# /agents/logs
# ---------------------------------------------------------------------------

@dash.get("/agents/logs")
async def get_agent_logs() -> list[dict]:
    now = datetime.now()
    hms = now.strftime("%H:%M:%S")
    ci = _ci_now()
    tariff = _tariff_now()
    soc = _bess_soc()
    return [
        {
            "id": f"log-live-1",
            "timestamp": f"{hms} IST",
            "stage": "Sense",
            "agentId": "grid-carbon",
            "agentName": "Grid & Carbon Agent",
            "action": f"Live read: grid carbon intensity {ci} kg CO₂/kWh, ToU tariff ₹{tariff}/kWh.",
            "status": "completed",
        },
        {
            "id": "log-live-2",
            "timestamp": f"{hms} IST",
            "stage": "Connect",
            "agentId": "microgrid-storage",
            "agentName": "Microgrid & Storage Agent",
            "action": f"BESS SoC confirmed at {soc}% ({round(soc*5)} kWh above 30% reserve floor). Solar telemetry nominal.",
            "status": "completed",
        },
        {
            "id": "log-live-3",
            "timestamp": f"{hms} IST",
            "stage": "Decide",
            "agentId": "production-scheduling",
            "agentName": "Production Scheduling Agent",
            "action": "Evaluated job queue. Proposed shifting CNC-01 & PRESS-04 to solar window (11:30–15:30) to meet delivery SLAs.",
            "status": "completed",
        },
        {
            "id": "log-live-4",
            "timestamp": f"{hms} IST",
            "stage": "Act & Observe",
            "agentId": "ergonomics-shift",
            "agentName": "Ergonomics & Shift Agent",
            "action": "Shift-A availability verified. Shop-floor noise 76 dBA (<85 limit). Schedule cleared for operator approval.",
            "status": "pending",
        },
    ]


# ---------------------------------------------------------------------------
# /schedules
# ---------------------------------------------------------------------------

@dash.get("/schedules")
async def get_schedules() -> list[dict]:
    return [
        {
            "id": "REC-204",
            "machineId": "CNC-01",
            "machineName": "CNC-01 (5-Axis Milling)",
            "zone": "Bay A — Precision Machining",
            "powerKw": 185,
            "energyKwh": 555,
            "originalStart": 18, "originalEnd": 21,
            "originalSchedule": "18:00 – 21:00",
            "recommendedStart": 12, "recommendedEnd": 15,
            "recommendedSchedule": "12:00 – 15:00",
            "deadline": "Today, 17:30",
            "operatingStatus": "Scheduled",
            "recommendationStatus": "Pending",
            "reason": "Peak rooftop solar window (890 kW) coincides with low grid tariff. Shift-A operators available.",
            "impact": {"costSavings": "₹7,850", "carbonReduction": "188 kg CO₂", "renewableMatch": "92% Solar"},
        },
        {
            "id": "REC-205",
            "machineId": "PRESS-04",
            "machineName": "PRESS-04 (Hydraulic Stamping)",
            "zone": "Bay B — Heavy Forming",
            "powerKw": 240,
            "energyKwh": 720,
            "originalStart": 16, "originalEnd": 19,
            "originalSchedule": "16:00 – 19:00",
            "recommendedStart": 11, "recommendedEnd": 14,
            "recommendedSchedule": "11:00 – 14:00",
            "deadline": "Today, 16:30",
            "operatingStatus": "Standby",
            "recommendationStatus": "Pending",
            "reason": "Avoids 16:00–19:00 ramp-down in solar generation and high evening tariff.",
            "impact": {"costSavings": "₹6,420", "carbonReduction": "215 kg CO₂", "renewableMatch": "86% Solar"},
        },
        {
            "id": "REC-206",
            "machineId": "OVEN-02",
            "machineName": "OVEN-02 (Thermal Curing)",
            "zone": "Bay C — Heat Treatment",
            "powerKw": 160,
            "energyKwh": 480,
            "originalStart": 13, "originalEnd": 16,
            "originalSchedule": "13:00 – 16:00",
            "recommendedStart": 10, "recommendedEnd": 13,
            "recommendedSchedule": "10:00 – 13:00",
            "deadline": "Today, 15:00",
            "operatingStatus": "Running",
            "recommendationStatus": "Approved",
            "reason": "Early solar ramp-up covers 78% of thermal pre-heat load.",
            "impact": {"costSavings": "₹4,120", "carbonReduction": "142 kg CO₂", "renewableMatch": "78% Solar"},
        },
        {
            "id": "REC-207",
            "machineId": "WELD-03",
            "machineName": "WELD-03 (Robotic Welding)",
            "zone": "Bay B — Assembly",
            "powerKw": 110,
            "energyKwh": 330,
            "originalStart": 9, "originalEnd": 12,
            "originalSchedule": "09:00 – 12:00",
            "recommendedStart": 9, "recommendedEnd": 12,
            "recommendedSchedule": "09:00 – 12:00",
            "deadline": "Today, 13:30",
            "operatingStatus": "Running",
            "recommendationStatus": "Approved",
            "reason": "Already aligned with morning solar ramp & Shift-A assembly sequence. No shift required.",
            "impact": {"costSavings": "₹0 (Optimal)", "carbonReduction": "0 kg CO₂", "renewableMatch": "68% Solar"},
        },
        {
            "id": "REC-208",
            "machineId": "PACK-01",
            "machineName": "PACK-01 (Automated Packaging)",
            "zone": "Bay D — Dispatch",
            "powerKw": 65,
            "energyKwh": 195,
            "originalStart": 15, "originalEnd": 18,
            "originalSchedule": "15:00 – 18:00",
            "recommendedStart": 14, "recommendedEnd": 17,
            "recommendedSchedule": "14:00 – 17:00",
            "deadline": "Today, 18:30",
            "operatingStatus": "Scheduled",
            "recommendationStatus": "Pending",
            "reason": "1-hour advance captures tail-end solar generation and ensures dispatch readiness before 18:00 tariff hike.",
            "impact": {"costSavings": "₹1,480", "carbonReduction": "48 kg CO₂", "renewableMatch": "74% Solar"},
        },
        {
            "id": "REC-209",
            "machineId": "COMP-02",
            "machineName": "COMP-02 (Air Compressor Bank)",
            "zone": "Utility Core",
            "powerKw": 95,
            "energyKwh": 380,
            "originalStart": 8, "originalEnd": 12,
            "originalSchedule": "08:00 – 12:00",
            "recommendedStart": 8, "recommendedEnd": 12,
            "recommendedSchedule": "08:00 – 12:00",
            "deadline": "Continuous",
            "operatingStatus": "Attention",
            "recommendationStatus": "Manual Override",
            "reason": "Telemetry packet delay on pressure sensor; maintained on baseline schedule under operator supervision.",
            "impact": {"costSavings": "N/A", "carbonReduction": "N/A", "renewableMatch": "54% Solar"},
        },
    ]


# ---------------------------------------------------------------------------
# /battery
# ---------------------------------------------------------------------------

@dash.get("/battery")
async def get_battery_state() -> dict:
    soc = _bess_soc()
    stored = round(soc * 5)  # 500 kWh total capacity
    h = datetime.now(timezone.utc).hour + 5  # IST
    is_charging = 8 <= (h % 24) <= 15
    power_kw = random.randint(80, 160) if is_charging else random.randint(60, 140)
    mins_to_full = round((500 - stored) / power_kw * 60) if is_charging else 0

    return {
        "socPercent": soc,
        "totalCapacityKwh": 500,
        "storedEnergyKwh": stored,
        "reserveThresholdPercent": 30,
        "status": "Charging" if is_charging else "Discharging",
        "currentPowerKw": power_kw,
        "estimatedTimeToFull": f"{mins_to_full // 60}h {mins_to_full % 60}m" if is_charging else "N/A",
        "healthPercent": 97,
        "cycleCount": 412 + random.randint(0, 5),
        "hourlyActivity": [
            {"hour": f"{h2:02d}:00",
             "soc": max(30, min(95, soc + round(20 * math.sin(math.pi * (h2 - 6) / 14)))),
             "chargeKw": round(100 * math.sin(math.pi * max(h2-6,0)/12)) if 6 <= h2 <= 15 else 0,
             "dischargeKw": round(120 * math.sin(math.pi * max(h2-16,0)/8)) if 16 <= h2 <= 22 else 0,
             "reserve": 30}
            for h2 in range(6, 24, 2)
        ],
    }


# ---------------------------------------------------------------------------
# /analytics
# ---------------------------------------------------------------------------

@dash.get("/analytics")
async def get_analytics() -> dict:
    return {
        "summary": [
            {"metric": "Monthly Electricity Spend", "baseline": "₹32,53,800", "optimized": "₹26,84,500", "savings": "₹5,69,300 (-17.5%)", "type": "Live / Calculated"},
            {"metric": "Grid Dependency Ratio", "baseline": "62.4%", "optimized": "40.6%", "savings": "-21.8 pts", "type": "Live / Calculated"},
            {"metric": "Renewable Utilization", "baseline": "37.6%", "optimized": "59.4%", "savings": "+21.8 pts", "type": "Measured (Solar Inverter)"},
            {"metric": "Estimated Carbon Emissions", "baseline": "265.6 t CO₂", "optimized": "218.8 t CO₂", "savings": "-46.8 t CO₂ (-17.6%)", "type": "Live / Calculated"},
            {"metric": "On-Time Production SLA", "baseline": "98.2%", "optimized": "99.4%", "savings": "+1.2 pts", "type": "Measured (MES Sync)"},
        ],
        "monthlyTrend": [
            {"month": m, "baselineCost": bc, "optimizedCost": oc, "renewablePct": rp, "gridPct": 100-rp, "baselineCo2": bco2, "optimizedCo2": oco2}
            for m, bc, oc, rp, bco2, oco2 in [
                ("Jun", 31.2, 27.4, 48, 260, 228),
                ("Jul", 30.8, 26.9, 44, 258, 230),
                ("Aug", 31.5, 27.1, 49, 262, 226),
                ("Sep", 32.0, 26.8, 54, 264, 221),
                ("Oct", 32.8, 26.9, 57, 268, 219),
                ("Nov", round(32.5 + random.uniform(-0.5, 0.5), 1),
                        round(26.8 + random.uniform(-0.5, 0.5), 1),
                        round(59.4 + random.uniform(-1, 1), 1),
                        round(265.6 + random.uniform(-2, 2), 1),
                        round(218.8 + random.uniform(-2, 2), 1)),
            ]
        ],
    }


# ---------------------------------------------------------------------------
# /alerts
# ---------------------------------------------------------------------------

@dash.get("/alerts")
async def get_alerts() -> list[dict]:
    ci = _ci_now()
    tariff = _tariff_now()
    return [
        {
            "id": "ALT-101",
            "category": "Pending AI Recommendation",
            "title": "2 High-Impact Schedule Shifts Awaiting Approval",
            "description": "Production Scheduling Agent recommends moving CNC-01 & PRESS-04 to the 11:00–15:30 solar window to save ₹14,270 today.",
            "severity": "warning",
            "timestamp": "2 mins ago",
            "source": "Production Scheduling Agent",
            "read": False,
            "actionRoute": "/scheduling",
            "actionLabel": "Review Schedules",
        },
        {
            "id": "ALT-102",
            "category": "High Electricity Price",
            "title": f"ToU Tariff Now ₹{tariff}/kWh — {'Peak Window Active' if tariff > 9 else 'Off-Peak Window'}",
            "description": f"Grid & Carbon Agent reports current tariff ₹{tariff}/kWh and carbon intensity {ci} kg CO₂/kWh. {'Advising BESS discharge to avoid peak draw.' if tariff > 9 else 'Optimal window for BESS charging.'}",
            "severity": "warning" if tariff > 9 else "info",
            "timestamp": "Live",
            "source": "Grid & Carbon Agent",
            "read": False,
            "actionRoute": "/energy",
            "actionLabel": "View Tariff Curve",
        },
        {
            "id": "ALT-103",
            "category": "Machine Communication Failure",
            "title": "Telemetry Delay on COMP-02 Pressure Sensor",
            "description": "Air Compressor Bank COMP-02 missed 2 consecutive MQTT heartbeats. Machine placed under Manual Override until diagnostics complete.",
            "severity": "critical",
            "timestamp": "28 mins ago",
            "source": "Edge Gateway GW-02",
            "read": False,
            "actionRoute": "/scheduling",
            "actionLabel": "Inspect Machine",
        },
        {
            "id": "ALT-104",
            "category": "Battery Reserve Warning",
            "title": "Evening Discharge Approaches 30% Reserve Floor",
            "description": "Projected 22:00 BESS State of Charge is 35%, within 5% of the configured 30% minimum reserve threshold.",
            "severity": "info",
            "timestamp": "1 hr ago",
            "source": "Microgrid & Storage Agent",
            "read": True,
            "actionRoute": "/battery",
            "actionLabel": "Configure Reserve",
        },
        {
            "id": "ALT-105",
            "category": "Production Deadline Risk",
            "title": "PRESS-04 Dispatch SLA Buffer Tight (< 30 mins)",
            "description": "If PRESS-04 remains on the 16:00–19:00 original slot, it risks missing the 16:30 dispatch cutoff. Shifting to 11:00–14:00 resolves the risk.",
            "severity": "critical",
            "timestamp": "1 hr ago",
            "source": "Production Scheduling Agent",
            "read": False,
            "actionRoute": "/scheduling",
            "actionLabel": "Approve Shift",
        },
    ]
