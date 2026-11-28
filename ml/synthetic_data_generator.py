import time
import math
import random
import requests
import argparse

BACKEND_URL = "http://localhost:8000/api/v1/sensors/data"
SAFETY_URL = "http://localhost:8000/api/v1/safety/update"

def generate_second_of_data(
    base_temp: float = 32.0,
    base_current: float = 0.85,
    vibration_amplitude: float = 0.45,
    frequency_hz: float = 25.0,
    sample_rate: int = 100
):
    samples = []
    for i in range(sample_rate):
        t = i / sample_rate
        # Sinusoidal motion + high-frequency noise + occasional micro-transients
        noise_x = random.gauss(0, 0.08)
        noise_y = random.gauss(0, 0.08)
        noise_z = random.gauss(0, 0.12)
        
        val_z = (vibration_amplitude * math.sin(2 * math.pi * frequency_hz * t)) + noise_z
        val_x = (vibration_amplitude * 0.4 * math.cos(2 * math.pi * frequency_hz * t)) + noise_x
        val_y = (vibration_amplitude * 0.3 * math.sin(4 * math.pi * frequency_hz * t)) + noise_y

        samples.append({"x": round(val_x, 3), "y": round(val_y, 3), "z": round(val_z, 3)})

    # Add small thermal jitter
    temp = base_temp + random.uniform(-0.1, 0.1)
    current = base_current + random.uniform(-0.03, 0.03)

    return {
        "machine_id": "MOTOR_01",
        "temperature_c": round(temp, 1),
        "motor_current_a": round(current, 2),
        "samples": samples,
        "protocol": "simulation"
    }

def run_simulation(mode: str = "normal", duration_sec: int = 60, interval_sec: float = 1.0):
    print(f"[SIMULATOR] MechGuard Industrial Simulator running in [{mode.upper()}] mode for {duration_sec}s...")
    start_time = time.time()
    
    temp = 32.0
    current = 0.85
    vib_amp = 0.45
    freq = 25.0

    while (time.time() - start_time) < duration_sec:
        elapsed = time.time() - start_time
        
        if mode == "normal":
            vib_amp = 0.45
            temp = 32.0 + (elapsed * 0.02)
            current = 0.85

        elif mode == "vibration_anomaly":
            vib_amp = 1.85  # Elevated vibration
            freq = 60.0     # Harmonic peak shift
            temp = 35.0
            current = 0.95

        elif mode == "thermal_anomaly":
            vib_amp = 0.55
            temp = min(68.0, 32.0 + (elapsed * 0.8)) # Rapid thermal rise
            current = 1.1

        elif mode == "overcurrent":
            vib_amp = 0.90
            temp = 38.0
            current = 2.45  # Severe motor jam / mechanical bind

        elif mode == "demo":
            # 5-stage automated judge demonstration sequence
            if elapsed < 15:
                # Stage 1: Healthy normal
                vib_amp = 0.45
                temp = 32.2
                current = 0.85
                if int(elapsed) == 1:
                    requests.post(SAFETY_URL, params={"persons": 1, "missing_helmet": False, "missing_vest": False, "zone_violation": False})
            elif elapsed < 35:
                # Stage 2: Mechanical vibration anomaly develops
                vib_amp = 1.95
                temp = 35.0
                current = 0.95
            elif elapsed < 55:
                # Stage 3: Worker steps into hazard zone with missing helmet! (Correlation R1 triggers)
                vib_amp = 2.1
                temp = 38.5
                current = 1.10
                if int(elapsed) == 36:
                    print("[EVENT] Triggering correlated safety violation: worker in zone without helmet!")
                    requests.post(SAFETY_URL, params={"persons": 1, "missing_helmet": True, "missing_vest": False, "zone_violation": True})
            else:
                # Stage 4: Evacuation & recovery
                vib_amp = 0.45
                temp = 33.0
                current = 0.85
                if int(elapsed) == 56:
                    print("[EVENT] Recovery: worker exited zone and motor normalized.")
                    requests.post(SAFETY_URL, params={"persons": 1, "missing_helmet": False, "missing_vest": False, "zone_violation": False})

        payload = generate_second_of_data(
            base_temp=temp,
            base_current=current,
            vibration_amplitude=vib_amp,
            frequency_hz=freq
        )

        try:
            res = requests.post(BACKEND_URL, json=payload, timeout=2.0)
            print(f"[{int(elapsed)}s] Ingested | Temp: {payload['temperature_c']}°C | Curr: {payload['motor_current_a']}A | Amp: {vib_amp}g | Res: {res.status_code}")
        except Exception as e:
            print(f"[{int(elapsed)}s] Backend unreachable at {BACKEND_URL}: {e}")

        time.sleep(interval_sec)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="MechGuard Industrial Telemetry Simulator")
    parser.add_argument("--mode", type=str, choices=["normal", "vibration_anomaly", "thermal_anomaly", "overcurrent", "demo"], default="normal")
    parser.add_argument("--duration", type=int, default=300)
    args = parser.parse_args()
    run_simulation(mode=args.mode, duration_sec=args.duration)
