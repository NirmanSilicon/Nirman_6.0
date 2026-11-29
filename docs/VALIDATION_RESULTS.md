# Executed UQUAL validation results

Measured locally on 8 November 2026, Apple Silicon, 16 GB RAM, Python 3.11.6. These are UQUAL's executed results, not copied research-paper metrics. Exact results live in the local artifacts, including model checksums and environment versions.

| Dataset | Selected model | Train / validation / calibration / test | Test ROC-AUC | Bootstrap AUC 95% interval | Test PR-AUC | Recall | Precision |
|---|---|---|---|---|---|---|---|---|
| berka | logistic-1 | 99 / 33 / 33 / 41 | 0.7807 | 0.5750–1.0000 | 0.2828 | 0.0000 | 0.0000 |
| gmsc | xgboost-2 | 82,500 / 22,500 / 22,500 / 22,500 | 0.8714 | 0.8617–0.8808 | 0.4127 | 0.6576 | 0.3077 |

## Statement-based experiment: Berka

All 1,056,320 source transaction rows were downloaded and prepared. There are 4,500 source accounts and 682 loans. Only 234 loans have completed A/B outcomes, of which 31 are bad. The 448 running C/D loans were not relabelled as final outcomes. Twenty-eight completed-loan assessments fail minimum-history criteria, leaving 206 eligible labelled borrowers (22 adverse outcomes). Of the raw transactions, only the relevant borrower's transactions strictly before the loan date and within the 365-day lookback become predictors. No unrelated account history is used as that borrower's history.

The initial four-way chronological design failed because calibration had no adverse outcomes. The executed design preserves a chronological final 20% holdout and uses stratified, customer-disjoint training/validation/calibration partitions inside the earlier development sample. This is not a four-way out-of-time test. There are only 3 bad outcomes in the final 41-case holdout. Thirty-eight nonconstant predictors were retained using training records only. Twelve model candidates were compared on validation ROC-AUC.

The validation-selected F2 operating threshold is approximately 0.3144. It detects **0 of 3 bad outcomes** on the final holdout, with 1 false positive. AUC 0.7807 describes ranking, not a successful lending operating point. The confidence interval is very wide. No threshold was adjusted using test labels. This experiment is not qualified for lending. The high validation AUC came from only four positive validation cases and should not be promoted as generalizable accuracy.

Berka's target is unpaid debt at the end of a completed loan, with variable original terms. It is not a uniform one-year PD endpoint. Finished-loan selection, historical Czech population, limited outcomes, unknown credit origins and absent Indian UPI patterns restrict interpretation. No fairness certification or official score equivalence was evaluated.

## Larger tabular benchmark: Give Me Some Credit

All 150,000 labelled rows were retained, including 10,026 serious-delinquency outcomes. The full corpus was partitioned, not downsampled. The predictor fits 82,500 rows; separate 22,500-row validation, calibration and test samples protect evaluation. Ten original borrower-summary predictors were used, not fabricated cashflow features. Twelve candidates were compared. Random stratified applicant splits were used because this source has no assessment-date series; there is no out-of-time generalization claim.

At the validation-selected calibrated threshold (approximately 0.1138), the 22,500-case holdout has 989 true positives, 515 false negatives, 2,225 false positives and 18,771 true negatives. Recall is approximately 65.8%, precision 30.8%, Brier 0.0485 and log loss 0.1752. The test default rate is approximately 6.68%, which provides context for PR-AUC 0.4127. These results show a working tabular risk model, not that a bank-statement upload can achieve the same result or that individual probabilities are accurate in India.

## Verification

- Sixteen unit/API tests passed, covering cutoff leakage, conflicting duplicates, customer separation, currency-scale invariance, custom outcome-column exclusion, insufficient history, India abstention, local authentication, future Home Credit payments and stress arithmetic.
- Ruff source/test checks passed.
- A real held-out account was exported and scored using the saved artifact. Authenticated ASGI inference was checked against its stored holdout prediction.
- Full 150,000-row tabular batch inference was exercised separately; that is an integration check, not a new performance evaluation.
- Source-data and model hashes, split memberships and per-candidate parameters are saved for inspection.
- Home Credit ingestion was tested with a leakage-focused fixture, but the full competition corpus was not obtained or trained here. The user-run procedure is in README.md. Custom Indian training needs authorized matched transaction/outcome data and has not been run.

## What these results justify

The project implements and executes real training, inference and evaluation. It does not establish an Indian financial identity score, replacement for CIBIL, general cashflow accuracy, production readiness or causal improvement recommendations. The next empirical requirement is a larger, suitably permissioned Indian borrower cohort with transactions before an index date and mature subsequent repayment outcomes, plus independent temporal and subgroup validation.
