# Cashflow model robustness revision

Implemented and executed on 8 November 2026 following an extreme prediction on a user-supplied Indian statement. The statement was used to diagnose input-distribution mismatch, not as a labelled training example. No outcome was invented, no sample weight was assigned to this account and no desired personal score was used as a target.

## Cause

The original logistic model extrapolated linearly on transaction-frequency features far outside its historical Czech training population. Its biggest positive raw-model attributions on the supplied statement were credit-activity rates. That behavior does not establish that frequent UPI use makes a borrower risky. The old research override allowed an unsupported extreme probability to become a 0.01/100 risk index.

## Changes

- Added a serializable scikit-learn transformer that learns per-feature 1st/99th percentile clipping bounds exclusively on training records. Missing values remain missing until train-fitted imputation. Validation, calibration, test and user records cannot update the bounds.
- The revised configuration removes absolute/frequency activity, history-coverage, unknown-category coverage and counterparty-concentration predictors. These features were judged unsuitable for this transfer experiment; this is domain-motivated model development, not evidence of Indian accuracy.
- Retrained all four model families using the full existing source-data preparation and unchanged customer partitions. The supplied Indian statement was not included as a supervised example. Model selection and operating threshold use validation records, not test outcomes.
- Scoring now withholds probability and risk index for a country/currency mismatch, including when the former research override is supplied. Cashflow facts remain available.
- For a matching population, scoring also abstains if at least three and more than 20% of selected predictors exceed observed training ranges. This is a heuristic applicability policy; it is not a calibrated uncertainty guarantee.
- Added a standalone profile command. It reports observable credits, debits, net cashflow, balances and unidentified credits without claiming a learned score. Unknown income and repayment timeliness remain unknown.
- API default now references the robustness artifact; an explicitly exported UQUAL_MODEL_PATH still takes precedence.

## Measured development comparison

| Metric | Original | Robustness experiment |
|---|---:|---:|
| Test borrowers | 41 | 41 |
| Adverse outcomes | 3 | 3 |
| Selected model | Logistic regression | LightGBM |
| ROC-AUC | 0.7807 | 0.8772 |
| PR-AUC | 0.2828 | 0.2889 |
| Brier (lower is better) | 0.06369 | 0.07387 |
| Bad outcomes detected | 0/3 | 3/3 |
| False positives | 1 | 9 |

The new Brier score is worse and more borrowers are falsely flagged. Do not present this as an unconditional improvement. The operating thresholds differ because each was selected on validation data. The source holdout was already inspected before this revision, so this table is a development comparison on reused data, not a new independent evaluation. With only three adverse cases, it cannot justify a production recall claim. A new independent cohort is required.

New artifacts: `artifacts/berka-robust-v1/`, including metrics, parameters, selected features, clipping transformer, model card, split assignments and predictions. Previous artifacts and historical output were preserved for audit. The private statement's new result is saved under `data/private/pdf_check/score_robust.json`; the earlier 0.01 result remains only as a historical record, not an accepted assessment.

## What remains incomplete

The model has **not been fitted or validated on Indian repayment outcomes**. Private statement processing does not change the source training population. Country validation, Indian calibration, subgroup assessment and a validated Financial Behaviour Index remain unestablished. The code improvements address extrapolation and misleading output; they cannot supply the missing target data.

The revised implementation passed 21 unit/API tests, including training-only clipping, rejection of unsupported inputs despite override, same-population distribution rejection, cashflow arithmetic, cutoff exclusion, unknown-credit handling, ownership checks and the earlier regression tests. The real statement was rerun with the revised artifact and no numerical risk score was emitted.
