"""Replay frozen holdouts and audit invariants; does not refit or certify Indian accuracy."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from uqual.features import build_features
from uqual.model import calibrated, clean_json, metrics, write_json
from uqual.scoring import _read_artifact, load_bundle, score_statement


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=Path("data"))
    parser.add_argument("--artifacts", type=Path, default=Path("artifacts"))
    parser.add_argument("--out", type=Path, default=Path("docs/VALIDATION_AUDIT.json"))
    args = parser.parse_args()
    run = args.artifacts / "berka-final"
    bundle = load_bundle(run / "model.joblib")
    saved = pd.read_csv(run / "test_predictions.csv", dtype={"customer_id": str})
    assignments = pd.read_csv(run / "split_assignments.csv", dtype=str)
    assessments = pd.read_parquet(args.data / "processed/berka_assessments.parquet")
    assessments = assessments[assessments.assessment_id.isin(saved.assessment_id)].copy()
    transactions = pd.read_parquet(args.data / "processed/berka_transactions.parquet")
    source_rows = len(transactions)
    indian_rows = int(transactions.country.eq("IN").sum())
    # All held-out accounts and labels are audited. No training rows are substituted.
    history = transactions[transactions.account_id.isin(assessments.account_id)].copy()
    frame = build_features(history, assessments).set_index("assessment_id").loc[saved.assessment_id]
    predictions = calibrated(bundle, frame)
    parity_error = float(np.max(np.abs(predictions - saved.calibrated_probability.to_numpy())))
    assert parity_error < 1e-10, "Saved predictions cannot be reproduced from source transactions"
    assert np.array_equal(frame.target.to_numpy(), saved.target.to_numpy()), "Outcome linkage differs"
    assert assignments.groupby("customer_id").partition.nunique().max() == 1

    duplicated = build_features(pd.concat([history, history]), assessments).set_index("assessment_id").loc[saved.assessment_id]
    duplicate_error = float(np.max(np.abs(calibrated(bundle, duplicated) - predictions)))
    scaled = history.copy()
    scaled[["amount", "balance"]] *= 100
    scaled = build_features(scaled, assessments).set_index("assessment_id").loc[saved.assessment_id]
    scale_error = float(np.max(np.abs(calibrated(bundle, scaled) - predictions)))
    added = []
    for i, assessment in enumerate(assessments.to_dict("records")):
        row = history[history.account_id.eq(assessment["account_id"])].iloc[0].copy()
        row["transaction_id"] = f"audit-future-{i}"
        row["date"] = pd.Timestamp(assessment["as_of"]) + pd.Timedelta(days=1)
        row["amount"], row["balance"] = 1e9, 1e9
        added.append(row)
    future = build_features(pd.concat([history, pd.DataFrame(added)]), assessments)
    future = future.set_index("assessment_id").loc[saved.assessment_id]
    future_error = float(np.max(np.abs(calibrated(bundle, future) - predictions)))
    assert max(duplicate_error, scale_error, future_error) < 1e-10, "Robustness invariant failed"

    first = assessments.iloc[0].to_dict()
    one = history[history.account_id.eq(first["account_id"])].copy()
    # Relabelling tests the rejection guard only. It is NOT Indian validation data.
    one["country"], one["currency"] = "IN", "INR"
    first.update(country="IN", currency="INR")
    guard = score_statement(bundle, one, first)
    assert guard["status"] == "out_of_domain" and guard["risk_probability"] is None
    recomputed = metrics(frame.target, predictions, bundle["threshold"])

    benchmark = _read_artifact(args.artifacts / "gmsc-final/model.joblib")
    raw = pd.read_csv(args.data / "raw/gmsc/cs-training.csv")
    benchmark_saved = pd.read_csv(args.artifacts / "gmsc-final/test_predictions.csv")
    # Source IDs were assigned by original row position during preparation.
    positions = benchmark_saved.assessment_id.str.removeprefix("gmsc-").astype(int)
    benchmark_frame = raw.iloc[positions].copy()
    benchmark_predictions = calibrated(benchmark, benchmark_frame)
    benchmark_error = float(np.max(np.abs(benchmark_predictions - benchmark_saved.calibrated_probability)))
    assert benchmark_error < 1e-10
    assert np.array_equal(benchmark_frame.SeriousDlqin2yrs, benchmark_saved.target)

    result = {
        "checked_at_utc": pd.Timestamp.now(tz="UTC").isoformat(),
        "audit_type": "Frozen existing holdout replay and robustness audit; no new independent outcome cohort",
        "verdict": "NOT_VALIDATED_FOR_INDIAN_LENDING",
        "source_transaction_rows": source_rows,
        "indian_transaction_rows_available": indian_rows,
        "indian_statement_linked_repayment_cohort_available": False,
        "statement_holdout": recomputed,
        "checks": {
            "source_to_prediction_max_error": parity_error,
            "duplicate_upload_prediction_max_error": duplicate_error,
            "currency_scaling_prediction_max_error": scale_error,
            "future_transaction_prediction_max_error": future_error,
            "customer_partition_separation": "PASS",
            "india_default_rejection_guard": "PASS (relabeled test fixture, not real Indian data)",
            "gmsc_holdout_source_to_prediction_max_error": benchmark_error,
            "gmsc_holdout_rows_replayed": len(benchmark_predictions),
        },
        "indian_lending_evidence": {
            "population_validation": "BLOCKED: no linked Indian transaction/repayment cohort",
            "temporal_indian_validation": "NOT_RUN",
            "indian_probability_calibration": "NOT_RUN",
            "indian_subgroup_fairness": "NOT_RUN",
            "existing_statement_operating_point": "FAIL: zero bad outcomes detected on source holdout",
        },
        "model_selection_changed": False,
        "test_threshold_retuned": False,
        "next_required_input": "Authorized pseudonymized Indian transactions before assessment, linked to mature subsequent repayment outcomes and dates",
        "dataset_search": {
            "result": "No verified matching public Indian cohort found in this search; not a claim that none exists",
            "primary_research": "https://www.cgap.org/research/publication/leveraging-transactional-data-for-micro-and-small-enterprise-lending",
            "note": "Published Indian research supports the approach in its own cohorts, not validation of this model; no underlying dataset was obtained",
        },
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    write_json(args.out, result)
    print(json.dumps(clean_json(result), indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
