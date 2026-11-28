"""
FERROSPHILE - Random Forest trainer + ESP32 model exporter

Install once:   pip install pandas numpy scikit-learn m2cgen
Run:            python train_ferrosphile_ai.py ferrosphile_dataset.csv

Input: the CSV written by log_ferrosphile.py (ESP32 columns + label + object_id).
Labels: 0 Background, 1 Steel, 2 Magnetite, 3 Non-ferrous, 4 Barren rock.

Output: ferrosphile_rf_model.c
Copy it into the ferrosphile_probe sketch folder (next to ferrosphile_probe.ino)
and upload again. The sketch finds it automatically.

Why .c and not .h: m2cgen writes C code that does not compile as C++ (.ino is C++).
Arduino compiles a .c file in the sketch folder as plain C, so it works.
"""

import sys

import numpy as np
import pandas as pd
import m2cgen as m2c
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import GroupKFold

# Must match the input order in predictMaterial() in ferrosphile_probe.ino
FEATURES = [
    "dBx_nT",
    "dBy_nT",
    "dBz_nT",
    "dB_mag_nT",
    "dfreq_Hz",
    "abs_dfreq_Hz",
    "mag_to_eddy_ratio",
]
NAMES = {0: "Background", 1: "Steel", 2: "Magnetite", 3: "Non-ferrous", 4: "Barren rock"}
CONF_THRESHOLD = 0.60
OUT_FILE = "ferrosphile_rf_model.c"


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df[df["valid"] == 1].copy()
    if "recording" in df.columns:
        df = df[df["recording"] == 1]
    df["abs_dfreq_Hz"] = df["dfreq_Hz"].abs()
    # Separates magnetic-only (magnetite) from conductive-only (copper/aluminium)
    df["mag_to_eddy_ratio"] = df["dB_mag_nT"] / (df["abs_dfreq_Hz"] + 10.0)
    return df


def make_model() -> RandomForestClassifier:
    return RandomForestClassifier(
        n_estimators=25,      # small enough for the ESP32
        max_depth=6,
        min_samples_leaf=3,
        class_weight="balanced",
        random_state=42,
    )


def train_and_export(csv_path: str) -> None:
    df = engineer_features(pd.read_csv(csv_path))
    if df.empty:
        sys.exit("No rows with valid == 1 and recording == 1. Record some data first.")

    X = df[FEATURES].values
    y = df["label"].astype(int).values
    groups = df["object_id"].astype(str).values
    classes = sorted(np.unique(y).tolist())

    print(f"Rows: {len(df)}   Objects: {len(np.unique(groups))}")
    for c in classes:
        n_obj = df.loc[df['label'] == c, 'object_id'].nunique()
        print(f"  {c} {NAMES.get(c, '?'):12s} {np.sum(y == c):5d} rows, {n_obj} objects")
    missing = [NAMES[c] for c in NAMES if c not in classes]
    if missing:
        print("  Not recorded yet:", ", ".join(missing), "(the probe will never answer these)")

    # Honest test: each object is predicted by a model that never saw it
    n_groups = len(np.unique(groups))
    if n_groups >= 2:
        gkf = GroupKFold(n_splits=min(5, n_groups))
        pred = np.zeros_like(y)
        conf = np.zeros(len(y))
        for tr, te in gkf.split(X, y, groups):
            m = make_model().fit(X[tr], y[tr])
            proba = m.predict_proba(X[te])
            pred[te] = m.classes_[proba.argmax(axis=1)]
            conf[te] = proba.max(axis=1)
        sure = conf >= CONF_THRESHOLD
        print(f"\nUnseen-object accuracy (all answers): {accuracy_score(y, pred) * 100:.1f}%")
        if sure.any():
            print(f"Accuracy when confident (>= {CONF_THRESHOLD:.2f}): "
                  f"{accuracy_score(y[sure], pred[sure]) * 100:.1f}%  "
                  f"({(~sure).mean() * 100:.0f}% of answers become 'Uncertain')")
        print(classification_report(y, pred, zero_division=0))
    else:
        print("\nOnly one object recorded: skipping the unseen-object test.")

    # Final model on all data, exported as C
    clf = make_model().fit(X, y)
    code = m2c.export_to_c(clf)
    code += "\n/* Label of each output position (written by train_ferrosphile_ai.py) */\n"
    code += "const int RF_CLASSES[] = {" + ", ".join(str(int(c)) for c in clf.classes_) + "};\n"
    code += f"const int RF_NUM_CLASSES = {len(clf.classes_)};\n"
    with open(OUT_FILE, "w") as f:
        f.write(code)
    print(f"Wrote {OUT_FILE} ({len(code) // 1024} KB). Copy it into the ferrosphile_probe sketch folder.")


if __name__ == "__main__":
    train_and_export(sys.argv[1] if len(sys.argv) > 1 else "ferrosphile_dataset.csv")
