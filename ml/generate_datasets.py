import os
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

def generate_datasets():
    output_dir = os.path.join(os.path.dirname(__file__), "datasets")
    os.makedirs(output_dir, exist_ok=True)

    np.random.seed(42)
    n_samples = 1500
    base_time = datetime.utcnow() - timedelta(hours=3)

    # 1. Healthy Baseline Dataset
    timestamps = [base_time + timedelta(seconds=i) for i in range(n_samples)]
    vib_rms_healthy = np.random.normal(0.44, 0.04, n_samples)
    vib_peak_healthy = vib_rms_healthy * np.random.uniform(1.35, 1.50, n_samples)
    crest_healthy = vib_peak_healthy / vib_rms_healthy
    dom_freq_healthy = np.random.normal(25.0, 0.6, n_samples)
    temp_healthy = np.random.normal(32.4, 1.1, n_samples)
    curr_healthy = np.random.normal(0.85, 0.03, n_samples)

    df_healthy = pd.DataFrame({
        "timestamp": timestamps,
        "machine_id": "MOTOR_01",
        "vibration_rms_g": np.round(vib_rms_healthy, 3),
        "vibration_peak_g": np.round(vib_peak_healthy, 3),
        "crest_factor": np.round(crest_healthy, 3),
        "dominant_frequency_hz": np.round(dom_freq_healthy, 1),
        "temperature_c": np.round(temp_healthy, 1),
        "motor_current_a": np.round(curr_healthy, 2),
        "state_label": "HEALTHY",
        "fault_type": "NONE"
    })
    healthy_path = os.path.join(output_dir, "baseline_healthy_telemetry.csv")
    df_healthy.to_csv(healthy_path, index=False)
    print(f"[DATASET] Wrote {len(df_healthy)} healthy samples to: {healthy_path}")

    # 2. Bearing Fault & Mechanical Looseness Dataset (CWRU Benchmark Aligned)
    vib_rms_fault = np.random.normal(1.85, 0.22, n_samples)
    vib_peak_fault = vib_rms_fault * np.random.uniform(1.65, 2.10, n_samples)
    crest_fault = vib_peak_fault / vib_rms_fault
    dom_freq_fault = np.random.normal(62.0, 4.5, n_samples)  # Shifted to high harmonic
    temp_fault = np.random.normal(38.2, 1.8, n_samples)
    curr_fault = np.random.normal(0.98, 0.06, n_samples)

    df_fault = pd.DataFrame({
        "timestamp": timestamps,
        "machine_id": "MOTOR_01",
        "vibration_rms_g": np.round(vib_rms_fault, 3),
        "vibration_peak_g": np.round(vib_peak_fault, 3),
        "crest_factor": np.round(crest_fault, 3),
        "dominant_frequency_hz": np.round(dom_freq_fault, 1),
        "temperature_c": np.round(temp_fault, 1),
        "motor_current_a": np.round(curr_fault, 2),
        "state_label": "ANOMALY",
        "fault_type": "BEARING_DEFECT_AND_UNBALANCE"
    })
    fault_path = os.path.join(output_dir, "bearing_fault_telemetry.csv")
    df_fault.to_csv(fault_path, index=False)
    print(f"[DATASET] Wrote {len(df_fault)} bearing defect samples to: {fault_path}")

    # 3. Thermal Ramp-Up Overheat Dataset
    temp_ramp = 32.0 + np.linspace(0, 36, n_samples) + np.random.normal(0, 0.4, n_samples)
    df_thermal = pd.DataFrame({
        "timestamp": timestamps,
        "machine_id": "MOTOR_01",
        "vibration_rms_g": np.round(np.random.normal(0.55, 0.05, n_samples), 3),
        "vibration_peak_g": np.round(np.random.normal(0.85, 0.08, n_samples), 3),
        "crest_factor": np.round(np.random.normal(1.55, 0.08, n_samples), 3),
        "dominant_frequency_hz": np.round(np.random.normal(25.0, 0.5, n_samples), 1),
        "temperature_c": np.round(temp_ramp, 1),
        "motor_current_a": np.round(np.random.normal(1.15, 0.08, n_samples), 2),
        "state_label": "ANOMALY",
        "fault_type": "THERMAL_OVERHEATING"
    })
    thermal_path = os.path.join(output_dir, "thermal_overheat_telemetry.csv")
    df_thermal.to_csv(thermal_path, index=False)
    print(f"[DATASET] Wrote {len(df_thermal)} thermal overheat samples to: {thermal_path}")

if __name__ == "__main__":
    generate_datasets()
