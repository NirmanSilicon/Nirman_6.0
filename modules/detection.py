
import sqlite3
import hashlib
from pathlib import Path

import numpy as np
import pandas as pd

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DB_PATH = BASE_DIR / "wattwise.db"
# ==================================================
# 1. DATABASE CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "wattwise.db"


# ==================================================
# 2. CREATE WASTE EVENTS TABLE
# ==================================================

def create_waste_table():

    conn = sqlite3.connect(DB_PATH)

    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS waste_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_key TEXT UNIQUE,
                timestamp TEXT,
                machine_id TEXT,
                product_type TEXT,
                waste_type TEXT,
                severity TEXT,
                waste_kwh REAL,
                waste_cost REAL,
                description TEXT,
                recommendation TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.commit()

    finally:
        conn.close()


# ==================================================
# 3. SAFE DATA ACCESS
# ==================================================

def numeric_column(df, column, default=0):

    if column not in df.columns:
        return pd.Series(default, index=df.index, dtype=float)

    return pd.to_numeric(
        df[column],
        errors="coerce"
    ).fillna(default)


def text_column(df, column, default="Unknown"):

    if column not in df.columns:
        return pd.Series(default, index=df.index)

    return (
        df[column]
        .fillna(default)
        .astype(str)
    )


# ==================================================
# 4. SEVERITY CLASSIFICATION
# ==================================================

def classify_severity(percentage):

    if percentage >= 40:
        return "Critical"

    elif percentage >= 25:
        return "High"

    elif percentage >= 10:
        return "Medium"

    return "Low"


# ==================================================
# 5. MAIN WASTE DETECTION ENGINE
# ==================================================

def detect_waste(analyzed_df):

    if analyzed_df is None or analyzed_df.empty:
        return pd.DataFrame()

    df = analyzed_df.copy()

    required = [
        "timestamp",
        "machine_id",
        "product_type",
        "energy_kwh",
        "units_produced",
        "good_units",
        "rejected_units",
        "idle_hours",
        "changeover_hours",
        "idle_kwh",
        "changeover_kwh",
        "expected_energy_kwh",
        "excess_energy_kwh",
        "electricity_rate"
    ]

    missing = [
        col for col in required
        if col not in df.columns
    ]

    if missing:
        raise ValueError(
            "Waste detection cannot run. Missing analyzed columns: "
            + ", ".join(missing)
        )

    # Prepare data

    machine = text_column(df, "machine_id")
    product = text_column(df, "product_type")
    timestamp = text_column(df, "timestamp")

    total_energy = numeric_column(df, "energy_kwh")
    idle_energy = numeric_column(df, "idle_kwh")
    changeover_energy = numeric_column(df, "changeover_kwh")

    expected_energy = numeric_column(df, "expected_energy_kwh")
    excess_energy = numeric_column(df, "excess_energy_kwh")

    units = numeric_column(df, "units_produced")
    good_units = numeric_column(df, "good_units")
    rejected_units = numeric_column(df, "rejected_units")

    idle_hours = numeric_column(df, "idle_hours")
    changeover_hours = numeric_column(df, "changeover_hours")

    electricity_rate = numeric_column(
        df, "electricity_rate", 8
    )

    # Percentages

    idle_percentage = np.where(
        total_energy > 0,
        idle_energy / total_energy * 100,
        0
    )

    changeover_percentage = np.where(
        total_energy > 0,
        changeover_energy / total_energy * 100,
        0
    )

    rejection_percentage = np.where(
        units > 0,
        rejected_units / units * 100,
        0
    )

    excess_percentage = np.where(
        expected_energy > 0,
        excess_energy / expected_energy * 100,
        0
    )

    # Actual baseline intensity from Phase 1-6 analysis

    baseline_per_unit = numeric_column(
        df, "baseline_kwh_per_unit"
    )

    energy_per_good_unit = np.where(
        good_units > 0,
        total_energy / good_units,
        0
    )

    events = []

    # ==================================================
    # EVENT CREATION
    # ==================================================

    def add_event(index, waste_type, waste_kwh,
                  percentage, description):

        if waste_kwh <= 0:
            return

        rate = electricity_rate.iloc[index]

        events.append({

            "timestamp": timestamp.iloc[index],

            "machine_id": machine.iloc[index],

            "product_type": product.iloc[index],

            "waste_type": waste_type,

            "severity": classify_severity(percentage),

            "waste_kwh": round(float(waste_kwh), 3),

            "waste_cost": round(
                float(waste_kwh * rate), 2
            ),

            "description": description

        })

    # ==================================================
    # PROCESS RECORDS
    # ==================================================

    for i in range(len(df)):

        # A. IDLE ENERGY WASTE

        if idle_hours.iloc[i] > 0 and idle_energy.iloc[i] > 0:

            add_event(
                i,
                "Idle Energy Waste",
                idle_energy.iloc[i],
                idle_percentage[i],
                f"Machine {machine.iloc[i]} consumed "
                f"{idle_energy.iloc[i]:.2f} kWh "
                f"during {idle_hours.iloc[i]:.2f} idle hours."
            )

        # B. EXCESS ENERGY CONSUMPTION

        if excess_energy.iloc[i] > 0:

            add_event(
                i,
                "Excess Energy Consumption",
                excess_energy.iloc[i],
                excess_percentage[i],
                f"Machine {machine.iloc[i]} consumed "
                f"{excess_energy.iloc[i]:.2f} kWh "
                "above its estimated production baseline."
            )

        # C. CHANGEOVER ENERGY WASTE

        if (
            changeover_hours.iloc[i] > 0
            and changeover_energy.iloc[i] > 0
        ):

            add_event(
                i,
                "Changeover Energy Waste",
                changeover_energy.iloc[i],
                changeover_percentage[i],
                f"Machine {machine.iloc[i]} consumed "
                f"{changeover_energy.iloc[i]:.2f} kWh "
                f"during {changeover_hours.iloc[i]:.2f} "
                "changeover hours."
            )

        # D. HIGH PRODUCT REJECTION

        if rejection_percentage[i] >= 10:

            events.append({

                "timestamp": timestamp.iloc[i],

                "machine_id": machine.iloc[i],

                "product_type": product.iloc[i],

                "waste_type": "High Product Rejection",

                "severity": classify_severity(
                    rejection_percentage[i]
                ),

                "waste_kwh": 0.0,

                "waste_cost": 0.0,

                "description": (
                    f"{rejected_units.iloc[i]:.0f} rejected "
                    f"units out of {units.iloc[i]:.0f} produced "
                    f"({rejection_percentage[i]:.1f}% rejection)."
                )

            })

        # E. ABNORMAL ENERGY USAGE

        if (
            baseline_per_unit.iloc[i] > 0
            and energy_per_good_unit[i]
            > baseline_per_unit.iloc[i] * 1.25
        ):

            abnormal_percentage = (
                energy_per_good_unit[i]
                / baseline_per_unit.iloc[i] - 1
            ) * 100

            events.append({

                "timestamp": timestamp.iloc[i],

                "machine_id": machine.iloc[i],

                "product_type": product.iloc[i],

                "waste_type": "Abnormal Energy Usage",

                "severity": classify_severity(
                    abnormal_percentage
                ),

                "waste_kwh": 0.0,

                "waste_cost": 0.0,

                "description": (
                    f"Machine {machine.iloc[i]} uses "
                    f"{energy_per_good_unit[i]:.3f} kWh "
                    "per good unit, above the estimated "
                    "product baseline."
                )

            })

    result = pd.DataFrame(events)

    if result.empty:
        return result

    return result.sort_values(
        "waste_cost",
        ascending=False
    ).reset_index(drop=True)


# ==================================================
# 6. SAVE WASTE EVENTS
# ==================================================

def save_waste_events(events_df):

    if events_df is None or events_df.empty:
        return 0

    create_waste_table()

    conn = sqlite3.connect(DB_PATH)

    saved = 0

    try:

        for _, row in events_df.iterrows():

            raw_key = "|".join([
                str(row.get("timestamp", "")),
                str(row.get("machine_id", "")),
                str(row.get("product_type", "")),
                str(row.get("waste_type", "")),
                str(row.get("description", ""))
            ])

            event_key = hashlib.sha256(
                raw_key.encode("utf-8")
            ).hexdigest()

            cursor = conn.execute("""
                INSERT OR IGNORE INTO waste_events (
                    event_key,
                    timestamp,
                    machine_id,
                    product_type,
                    waste_type,
                    severity,
                    waste_kwh,
                    waste_cost,
                    description,
                    recommendation
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                event_key,
                str(row.get("timestamp", "")),
                str(row.get("machine_id", "")),
                str(row.get("product_type", "")),
                str(row.get("waste_type", "")),
                str(row.get("severity", "")),
                float(row.get("waste_kwh", 0)),
                float(row.get("waste_cost", 0)),
                str(row.get("description", "")),
                str(row.get("recommendation", ""))
            ))

            saved += max(cursor.rowcount, 0)

        conn.commit()

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()

    return saved


# ==================================================
# 7. GET SAVED WASTE EVENTS
# ==================================================

def get_waste_events():

    create_waste_table()

    conn = sqlite3.connect(DB_PATH)

    try:

        df = pd.read_sql_query("""
            SELECT *
            FROM waste_events
            ORDER BY id DESC
        """, conn)

    finally:
        conn.close()

    return df