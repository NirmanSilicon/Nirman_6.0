import os
import numpy as np
import joblib
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

def generate_training_data(n_samples=1500):
    """
    Generates synthetic baseline telemetry reflecting normal motor operation:
    - Vibration RMS: ~0.35 to 0.55 g
    - Vibration Peak: ~0.50 to 0.85 g
    - Crest Factor: ~1.3 to 1.6
    - Dominant Freq: ~24.0 to 26.0 Hz
    - Temperature: ~30.0 to 36.0 °C
    - Motor Current: ~0.75 to 0.95 A
    """
    np.random.seed(42)
    vib_rms = np.random.normal(0.45, 0.05, n_samples)
    vib_peak = vib_rms * np.random.uniform(1.35, 1.55, n_samples)
    crest_factor = vib_peak / vib_rms
    dom_freq = np.random.normal(25.0, 0.8, n_samples)
    temp = np.random.normal(32.5, 1.5, n_samples)
    current = np.random.normal(0.85, 0.04, n_samples)

    # Add 4% mild anomalous drift to help boundary fitting
    n_anom = int(n_samples * 0.04)
    vib_rms[-n_anom:] += np.random.uniform(0.6, 1.5, n_anom)
    temp[-n_anom:] += np.random.uniform(10.0, 25.0, n_anom)

    X = np.column_stack([vib_rms, vib_peak, crest_factor, dom_freq, temp, current])
    return X

def train_and_save():
    save_dir = os.path.join(os.path.dirname(__file__), "models")
    os.makedirs(save_dir, exist_ok=True)
    model_path = os.path.join(save_dir, "isolation_forest.joblib")

    print("[ML] Training MechGuard Isolation Forest Anomaly Detection Model...")
    X = generate_training_data()

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    model = IsolationForest(
        n_estimators=100,
        contamination=0.05,
        random_state=42
    )
    model.fit(X_scaled)

    artifact = {
        "model": model,
        "scaler": scaler,
        "feature_names": ["vib_rms", "vib_peak", "crest_factor", "dom_freq", "temp", "current"],
        "version": "1.0.0"
    }

    joblib.dump(artifact, model_path)
    print(f"[SUCCESS] Trained model successfully saved to: {model_path}")

if __name__ == "__main__":
    train_and_save()
