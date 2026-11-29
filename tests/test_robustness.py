import numpy as np
import pandas as pd
import pytest

from uqual.model import TrainingRangeClipper
from uqual.profile import cashflow_profile
from uqual.scoring import score_statement


def ledger():
    dates = pd.date_range("2026-08-01", "2026-10-31", freq="D")
    return pd.DataFrame({"transaction_id": [str(i) for i in range(len(dates))],
                         "account_id": "a", "customer_id": "c", "date": dates,
                         "amount": 100.0, "direction": ["credit", "debit"] * 46,
                         "balance": 1000.0, "category": "unknown", "country": "IN", "currency": "INR"})


def assessment():
    return {"assessment_id": "one", "account_id": "a", "customer_id": "c",
            "as_of": "2026-11-01", "country": "IN", "currency": "INR"}


def test_clipping_bounds_are_learned_only_from_fit_data():
    clipper = TrainingRangeClipper(0, 1).fit(pd.DataFrame({"a": [1.0, 2.0, 3.0]}))
    result = clipper.transform(pd.DataFrame({"a": [-1000.0, 1e9, np.nan]}))
    assert result.a.iloc[0] == 1
    assert result.a.iloc[1] == 3
    assert pd.isna(result.a.iloc[2])
    assert clipper.high_["a"] == 3
    with pytest.raises(ValueError, match="schema"):
        clipper.transform(pd.DataFrame({"wrong": [1.0]}))


def test_unknown_credits_remain_unidentified_in_profile():
    result = cashflow_profile(ledger(), assessment())
    assert result["confirmed_income_from_supplied_categories"] == 0
    assert result["unidentified_credits"] == result["total_credits"] == 4600
    assert result["net_cashflow"] == 0
    assert result["score"] is None


def test_research_override_cannot_force_score_for_unsupported_country():
    bundle = {"country": "CZ", "currency": "CZK", "model_name": "test"}
    result = score_statement(bundle, ledger(), assessment(), allow_out_of_domain=True)
    assert result["status"] == "out_of_domain"
    assert result["risk_probability"] is None and result["research_risk_index"] is None
    assert result["cashflow_profile"]["transaction_count"] == 92


def test_same_country_still_abstains_when_predictors_are_unsupported():
    names = ["history_days", "credit_count_share", "net_surplus_ratio"]
    bundle = {"country": "IN", "currency": "INR", "model_name": "test", "features": names,
              "feature_bounds": {name: [1000, 1001] for name in names}}
    result = score_statement(bundle, ledger(), assessment(), allow_out_of_domain=True)
    assert result["status"] == "unsupported_feature_distribution"
    assert result["risk_probability"] is None


def test_profile_excludes_future_money_and_rejects_mixed_accounts():
    tx = ledger()
    future = tx.iloc[:1].copy()
    future["transaction_id"] = "future"
    future["date"] = pd.Timestamp("2026-11-02")
    future["amount"] = 1e9
    assert cashflow_profile(tx, assessment()) == cashflow_profile(pd.concat([tx, future]), assessment())
    tx.loc[0, "account_id"] = "someone-else"
    with pytest.raises(ValueError, match="belong"):
        cashflow_profile(tx, assessment())
