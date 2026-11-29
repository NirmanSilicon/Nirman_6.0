import pandas as pd

from uqual.data import prepare_homecredit


def test_homecredit_future_payments_do_not_improve_prior_repayment_features(tmp_path):
    application = pd.DataFrame({"SK_ID_CURR": [1, 2], "TARGET": [0, 1],
                                 "AMT_INCOME_TOTAL": [1000, 1000], "AMT_CREDIT": [500, 500],
                                 "AMT_ANNUITY": [100, 100], "AMT_GOODS_PRICE": [500, 500],
                                 "DAYS_EMPLOYED": [-500, 365243], "DAYS_REGISTRATION": [-100, -100],
                                 "DAYS_ID_PUBLISH": [-100, -100]})
    application.to_csv(tmp_path / "application_train.csv", index=False)
    payments = pd.DataFrame({"SK_ID_CURR": [1, 1, 2], "SK_ID_PREV": [10, 10, 20],
                            "NUM_INSTALMENT_VERSION": [1, 1, 1], "NUM_INSTALMENT_NUMBER": [1, 1, 1],
                            "DAYS_INSTALMENT": [-10, -10, -10], "AMT_INSTALMENT": [100, 100, 100],
                            "DAYS_ENTRY_PAYMENT": [-11, 10, 10], "AMT_PAYMENT": [100, 5000, 100]})
    payments.to_csv(tmp_path / "installments_payments.csv", index=False)
    frame, summary = prepare_homecredit(tmp_path)
    first, second = frame.iloc[0], frame.iloc[1]
    assert summary["installment_source_rows"] == 3
    assert first.prior_installment_count == 1
    assert first.prior_unpaid_share == 0
    assert first.prior_days_late_max == 0
    assert second.prior_unpaid_share == 1
    assert second.prior_days_late_max == 10
    assert pd.isna(second.DAYS_EMPLOYED)
