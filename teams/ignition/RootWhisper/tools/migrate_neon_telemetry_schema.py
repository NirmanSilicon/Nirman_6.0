"""RootWhisper Neon PostgreSQL Telemetry Schema Migration Tool.

Non-destructively migrates Neon PostgreSQL database to support:
- Plant specimen attribution (plant_id)
- NTC Leaf Thermal Response tracking (ntc_adc, ntc_baseline_adc, ntc_delta_adc, thermal_trend)
- Single physical portable node (ESP32_PORTABLE_01) and dynamic plant assignment (assigned_plant_id)

Usage:
  python tools/migrate_neon_telemetry_schema.py --target-url "postgresql://..."
  python tools/migrate_neon_telemetry_schema.py --interactive
"""

import sys
import os
import argparse
import getpass
from pathlib import Path
from sqlalchemy import create_engine, text, inspect

def normalize_pg_url(url: str) -> str:
    clean = url.strip()
    if clean.startswith("postgres://"):
        clean = clean.replace("postgres://", "postgresql+psycopg2://", 1)
    elif clean.startswith("postgresql://") and not clean.startswith("postgresql+"):
        clean = clean.replace("postgresql://", "postgresql+psycopg2://", 1)
    return clean

def run_migration(target_url: str) -> bool:
    clean_url = normalize_pg_url(target_url)
    print("=" * 70)
    print("🌿 ROOTWHISPER NEON POSTGRESQL SCHEMA MIGRATION")
    print("=" * 70)

    try:
        engine = create_engine(clean_url, pool_pre_ping=True)
        with engine.connect() as conn:
            # 1. Test connection
            version = conn.execute(text("SELECT version();")).scalar()
            print(f"[1] Connected to PostgreSQL: {version.split(',')[0]}")

            # 2. Inspect telemetry_readings table
            inspector = inspect(engine)
            existing_cols = [c["name"] for c in inspector.get_columns("telemetry_readings")]
            print(f"[2] Existing telemetry_readings columns: {len(existing_cols)} detected")

            # 3. Add missing telemetry columns
            new_telemetry_columns = [
                ("plant_id", "VARCHAR(50)"),
                ("ntc_adc", "FLOAT"),
                ("ntc_baseline_adc", "FLOAT"),
                ("ntc_delta_adc", "FLOAT"),
                ("thermal_trend", "VARCHAR(30)"),
            ]

            for col_name, col_type in new_telemetry_columns:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE telemetry_readings ADD COLUMN IF NOT EXISTS {col_name} {col_type};"))
                    conn.commit()
                    print(f"    + Added column: {col_name} ({col_type})")
                else:
                    print(f"    ✓ Column already exists: {col_name}")

            # 4. Create compound index on plant_id and timestamp
            conn.execute(text("CREATE INDEX IF NOT EXISTS idx_plant_time ON telemetry_readings(plant_id, timestamp);"))
            conn.commit()
            print("    ✓ Verified index: idx_plant_time(plant_id, timestamp)")

            # 5. Inspect devices table and add assigned_plant_id
            dev_cols = [c["name"] for c in inspector.get_columns("devices")]
            if "assigned_plant_id" not in dev_cols:
                conn.execute(text("ALTER TABLE devices ADD COLUMN IF NOT EXISTS assigned_plant_id VARCHAR(50) DEFAULT 'TULSI_01';"))
                conn.commit()
                print("    + Added column: devices.assigned_plant_id")
            else:
                print("    ✓ Column already exists: devices.assigned_plant_id")

            # 6. Seed ESP32_PORTABLE_01 into devices
            existing_dev = conn.execute(
                text("SELECT device_id FROM devices WHERE device_id = 'ESP32_PORTABLE_01';")
            ).fetchone()

            if not existing_dev:
                conn.execute(text("""
                    INSERT INTO devices (
                        device_id, plant_name, species, description,
                        soil_dry_adc, soil_wet_adc, provisional_soil_dry_threshold_pct,
                        provisional_temp_residual_threshold_c, persistence_window_size,
                        is_online, created_at, assigned_plant_id
                    ) VALUES (
                        'ESP32_PORTABLE_01', 'RootWhisper Portable Node', 'ESP32 DevKit V1',
                        'Single portable physical sensor node sequentially deployed across monitored plants.',
                        3000, 1200, 35.0, 1.5, 5, false, NOW(), 'TULSI_01'
                    );
                """))
                conn.commit()
                print("    + Seeded device: ESP32_PORTABLE_01 (default assignment: TULSI_01)")
            else:
                print("    ✓ Device already registered: ESP32_PORTABLE_01")

        print("\n" + "=" * 70)
        print("✅ NEON POSTGRESQL SCHEMA MIGRATION COMPLETED SUCCESSFULLY")
        print("=" * 70)
        return True
    except Exception as e:
        print(f"\n[Error] Migration failed: {type(e).__name__} - {e}")
        return False

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="RootWhisper Neon Telemetry Migration")
    parser.add_argument("--target-url", type=str, default="", help="Neon PostgreSQL connection string")
    parser.add_argument("--interactive", action="store_true", help="Prompt securely for Neon connection string")
    args = parser.parse_args()

    url = args.target_url or os.environ.get("NEON_DATABASE_URL", "")
    if not url and args.interactive:
        print("Enter Neon PostgreSQL connection string (input is hidden):")
        url = getpass.getpass("Neon Connection URL: ").strip()

    if not url:
        print("[Error] No Neon connection URL provided. Use --target-url, --interactive, or set NEON_DATABASE_URL.")
        sys.exit(1)

    success = run_migration(url)
    sys.exit(0 if success else 1)
