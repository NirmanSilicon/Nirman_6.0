"""Non-destructive migration script for RootWhisper telemetry database."""

import sqlite3
import os

db_path = "data/rootwhisper.db"
if not os.path.exists(db_path):
    print("Database not found:", db_path)
    exit(1)

conn = sqlite3.connect(db_path)
cur = conn.cursor()

# Get existing columns
cur.execute("PRAGMA table_info(telemetry_readings);")
columns = [row[1] for row in cur.fetchall()]
print("Current columns:", columns)

new_columns = [
    ("plant_id", "VARCHAR(50)"),
    ("ntc_adc", "FLOAT"),
    ("ntc_baseline_adc", "FLOAT"),
    ("ntc_delta_adc", "FLOAT"),
    ("thermal_trend", "VARCHAR(30)"),
]

for col_name, col_type in new_columns:
    if col_name not in columns:
        cur.execute(f"ALTER TABLE telemetry_readings ADD COLUMN {col_name} {col_type};")
        print(f"Added column {col_name} ({col_type})")
    else:
        print(f"Column {col_name} already exists")

# Create index on plant_id
cur.execute("CREATE INDEX IF NOT EXISTS idx_plant_time ON telemetry_readings(plant_id, timestamp);")

# Seed ESP32_PORTABLE_01 into devices
cur.execute("SELECT device_id FROM devices WHERE device_id = 'ESP32_PORTABLE_01';")
if not cur.fetchone():
    cur.execute("""
        INSERT INTO devices (
            device_id, plant_name, species, description,
            soil_dry_adc, soil_wet_adc, provisional_soil_dry_threshold_pct,
            provisional_temp_residual_threshold_c, persistence_window_size,
            is_online, created_at
        ) VALUES (
            'ESP32_PORTABLE_01', 'RootWhisper Portable Node', 'ESP32 DevKit V1',
            'Single portable physical sensor node sequentially deployed across monitored plants.',
            3000, 1200, 35.0, 1.5, 5, 0, datetime('now')
        );
    """)
    print("Seeded ESP32_PORTABLE_01 into devices table.")
else:
    print("ESP32_PORTABLE_01 already exists in devices table.")

# Check columns in devices
cur.execute("PRAGMA table_info(devices);")
dev_cols = [row[1] for row in cur.fetchall()]
if "assigned_plant_id" not in dev_cols:
    cur.execute("ALTER TABLE devices ADD COLUMN assigned_plant_id VARCHAR(50);")
    print("Added assigned_plant_id column to devices table.")
else:
    print("assigned_plant_id column already exists in devices table.")

conn.commit()
conn.close()
print("Migration completed successfully.")
