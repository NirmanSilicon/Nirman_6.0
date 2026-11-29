Live trial backend: https://uqual.80-225-245-31.sslip.io/docs. Connected Android v0.3 APK: `artifacts/mobile-v0.3/UQUAL-0.3.0-cloud-arm64-preview.apk`. See [hosting status and trial shutdown](docs/PUBLIC_DEPLOYMENT.md). The ML score remains a synthetic demo.

# UQUAL: transaction-based ML research implementation

The redesigned Android personal app is in [mobile/](mobile/README.md), with email/password accounts, an encrypted statement vault, saved assessment history, live model integration and CreditTwin. See [Android phases](docs/ANDROID_PHASES.md) for delivered features, verification and remaining production work. The installed preview APK is v0.2; v0.3 source adds queued uploads and a configurable HTTPS backend. Its score remains a synthetic demonstration.

For the judge-facing architecture, data flow, technology map and implementation boundaries, see [UQUAL system architecture](docs/ARCHITECTURE.md).

The v0.3 [backend](docs/BACKEND.md) adds encrypted personal accounts, durable processing jobs, CSV/XLSX and supported text-PDF ingestion, ledger reconciliation, original downloads and normalized transaction APIs. Run `.venv/bin/python scripts/run_mobile_backend.py`, then open http://127.0.0.1:8000/docs. The installed APK remains v0.2. Updated v0.3 app source uses processing jobs; see [internet deployment](docs/PUBLIC_DEPLOYMENT.md) for the prepared Oracle/HTTPS deployment and connected APK build. The public trial backend is deployed; see the current hosting status above.

The enhanced synthetic **v2** model is trained and available at `artifacts/synthetic-india-v2/model.joblib`. It uses 10 direction-constrained cashflow features, reconciles ledgers, and fixes the tested expense/reserve reversals and matched-transfer sensitivity. The API demo endpoint defaults to v2. See [v2 results and commands](docs/ENHANCED_MODEL_V2.md), including a fresh 3,000-profile synthetic evaluation and the remaining limitations.

For the separately labelled synthetic-trained prototype, generation/training/scoring commands and limitations are in [SYNTHETIC_PROTOTYPE.md](docs/SYNTHETIC_PROTOTYPE.md). It supports a demonstration score on compatible INR statements without claiming real-world validation.

A working local ML project, independently implemented using the financial-feature workflow and model families of [Fairer Credit Cashflow](https://github.com/elliekwang/DSC180A_B01_2). It trains actual predictors on observed outcomes, saves artifacts, evaluates untouched holdouts, explains predictions and exposes a local authenticated scoring API.

This is the ML foundation of UQUAL, not the complete Personal/Institutional application. It is **not approved for real lending and has no validated Indian UPI credit score**. The statement-based model has only a small number of labelled loan outcomes; the original experiment failed to detect defaults at its selected threshold. A later robustness experiment improves detection on that reused test set but adds false positives and does not establish Indian validity. The larger tabular benchmark also does not validate bank-statement scoring. Read [validation results](docs/VALIDATION_RESULTS.md) and the robustness revision below before interpreting a score.

The latest [validation audit](docs/VALIDATION_STATUS.md) replays the full existing holdouts and records exactly which checks pass and which Indian validation evidence is missing. Run `python scripts/validate_existing.py` to reproduce it without retraining or changing thresholds.

The [robustness revision](docs/MODEL_ROBUSTNESS.md) adds training-only clipping, removes high-frequency and data-coverage predictors from the revised experiment, and prevents unsupported-population scores even with a research override. The revised local artifact is `artifacts/berka-robust-v1/model.joblib`. Its reused source-holdout comparison does not establish Indian validity.

## What is implemented

- Full public dataset downloads, archive validation and SHA-256 provenance manifests.
- Berka: all 1,056,320 transaction rows, normalized ledger, account-owner linkage, completed-loan outcome labels and pre-assessment cashflow features. No random downsampling.
- Give Me Some Credit: all 150,000 labelled borrower records in a separate tabular benchmark. No fabricated transaction histories or false joins to Berka customers.
- Separate synthetic Indian-style transaction generator and explicit `score-synthetic` demonstration mode; simulation labels never enter the real-source experiments.
- Optional full Home Credit application and chunked installment-history ingestion.
- One shared feature implementation for training and statement inference, approximately 50 cashflow/activity/balance features before train-only removal of constants.
- Logistic regression, Random Forest, LightGBM and XGBoost, with configurable model search.
- Separate train, validation, calibration and test records. No predictor refit on calibration/test records.
- Probability calibration, validation-selected operating point, ROC-AUC, PR-AUC, KS, Gini, Brier, log loss, confusion matrices, calibration bins, bootstrap intervals and descriptive prediction PSI.
- Saved model + calibrator + feature schema, exact split assignments, model card, raw/calibrated holdout predictions and SHAP examples.
- Strict statement CSV normalization, individual statement scoring and separate tabular batch scoring.
- Abstention for insufficient statement history; explicit research override for a different country/currency.
- CreditTwin EMI and income/expense stress arithmetic. This does not fabricate future credit-score increases.
- Developer bearer-authenticated transient `/score` and `/simulate`, plus separate user-authenticated encrypted statement storage and processing jobs under `/v1` (explicit upload consent required).
- Leakage, identity, input validation, insufficient-history, auth, split and arithmetic tests.

Supported text PDF parsing and reconciled XLSX/CSV ingestion are implemented in backend v0.3; see its format limits. Scanned-PDF OCR, a learned Indian narration classifier, a validated Financial Behaviour Index, PWA, institutional consent-sharing accounts and live Account Aggregator/bank integrations remain unimplemented. A category classifier requires a labelled narration corpus.

## Install

Use Python 3.11 (tested here with 3.11.6). From this repository:

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.lock.txt
python -m pip install -e . --no-deps
```

If your macOS pyenv shim cannot find Python despite it being installed, use:

```bash
~/.pyenv/versions/3.11.6/bin/python3.11 -m venv .venv
```

For a fresh compatible install instead of the tested full lock:

```bash
python -m pip install -e '.[dev]'
```

On macOS, LightGBM may require `brew install libomp` if its native import reports a missing OpenMP library. All training is CPU-based; no GPU is required. The tested machine is Apple Silicon with 16 GB RAM.

## Reproduce actual training

The Berka/GMSC commands below use their full source datasets without synthetic labels or random downsampling. The separate synthetic workflow is documented above. Holdouts remain separated, so “all data used” does not mean fitting on test labels.

```bash
source .venv/bin/activate
uqual download berka
uqual train berka --config configs/standard.json --out artifacts/berka-reproduction

uqual download gmsc
uqual train gmsc --config configs/standard.json --out artifacts/gmsc-reproduction
```

Each output directory must be new, protecting previous runs from accidental overwrite. Downloads are public Kaggle archives; no credentials were needed for the two executed downloads. Network failures must be resolved before training. Existing archives are reused; remove a corrupt archive before retrying.

Standard search: 3 candidates per family × 4 families, 400 trees per tree candidate, 500 test bootstrap resamples. Extended search: 12 candidates per family, 1,000 trees and 2,000 bootstrap resamples. More search does not create more outcome labels or fix a population mismatch. After the first experiment, hold the final test set fixed and do not tune settings to improve its score; use a fresh final holdout for a genuine new model-selection study.

```bash
uqual train gmsc --config configs/extended.json --out artifacts/gmsc-extended
```

Run manifests include dependency versions, parameters, dataset fingerprints and wall time. `requirements.lock.txt` captures the installed dependency set used here. It is a version lock, not a package hash lock.

## Score a real held-out source account

The completed runs in this workspace are `artifacts/berka-final` and `artifacts/gmsc-final`. Data and binaries are gitignored; source checkout users must reproduce training first.

```bash
uqual example --run artifacts/berka-final --out artifacts/example
uqual score \
  --model artifacts/berka-final/model.joblib \
  --transactions artifacts/example/transactions.csv \
  --assessment artifacts/example/assessment.json \
  --out artifacts/example/score.json
```

The example command exports one real held-out account from the downloaded dataset; it does not create synthetic training data. It includes only transactions before the assessment date.

The output includes estimated source-target probability, `research_risk_index = 100 × (1 − probability)`, raw-model SHAP contributions and data-quality warnings. This index is **not** the final UQUAL Financial Behaviour Index, a calibrated official score, or an approval recommendation. A model can rank cases reasonably while having a poor operating threshold; review both AUC and actual missed defaults.

## Import your statement CSV

Default columns: `Date,Description,Debit,Credit,Balance`. Optional: `TransactionID,Category`. Empty debit/credit is zero; every row must contain exactly one positive debit or credit. Balances must be present. Dates use an explicit format, not ambiguous automatic day/month guessing.

```bash
uqual import-csv /absolute/path/statement.csv \
  --out data/private/transactions.parquet \
  --account-id account-1 --customer-id user-1 \
  --country IN --currency INR --date-format '%d/%m/%Y'
```

For different headers, pass `--mapping /absolute/path/column_mapping.json`:

```json
{
  "date": "Transaction Date",
  "description": "Narration",
  "debit": "Withdrawal Amount",
  "credit": "Deposit Amount",
  "balance": "Closing Balance"
}
```

Create an assessment JSON with `assessment_id`, `customer_id`, `account_id`, `as_of` (date only), `country`, and `currency`. Use a date immediately after the last statement day to include that day's transactions.

```json
{
  "assessment_id": "user-1-2026-11",
  "customer_id": "user-1",
  "account_id": "account-1",
  "as_of": "2026-11-01",
  "country": "IN",
  "currency": "INR"
}
```

```bash
uqual score --model artifacts/berka-final/model.joblib \
  --transactions data/private/transactions.parquet \
  --assessment /absolute/path/assessment.json
```

An Indian account returns `out_of_domain` with no probability. `--allow-out-of-domain-research` now provides diagnostics only and cannot bypass that abstention. A compatible population also abstains when at least three and more than 20% of predictors exceed the observed training ranges; that cutoff is a conservative engineering policy, not a proven accuracy boundary. Insufficient history still abstains. The current feature contract requires at least 90 observed days, 20 transactions and both credits and debits. Missing bank months must not be presented as a complete history; source coverage verification remains an ingestion responsibility.

Observable statement analysis is available independently of the repayment model:

```bash
uqual profile --transactions data/private/transactions.parquet \
  --assessment /absolute/path/assessment.json --out data/private/cashflow_profile.json
```

This returns monthly credits/debits, net cashflow, observed balances, and unidentified credits. It does not manufacture a numerical financial-behaviour index or call unknown credits salary. Retrain the robustness experiment with `uqual train berka --config configs/robust_cashflow.json --out artifacts/berka-robust-reproduction`.

Categories are supplied explicitly and unknown credits remain unknown. Do not count refunds, borrowing or own-account transfers as income. A debit to a loan does not prove that the payment was on time without due-date evidence. Source currency scaling is normalized in many features, but this does not remove differences between banking populations.

## Larger Home Credit experiment

This path uses the full original tables; it does not reduce them to a small sample. Obtain access and permitted use under the [competition's terms](https://www.kaggle.com/competitions/home-credit-default-risk/rules). Download requires your own Kaggle login/API setup and any required rules acceptance. This was **not** downloaded or trained in this session.

```bash
python -m pip install -e '.[kaggle]'
kaggle competitions download -c home-credit-default-risk -p data/raw/homecredit
python -m zipfile -e data/raw/homecredit/home-credit-default-risk.zip data/raw/homecredit

uqual train homecredit \
  --source-dir data/raw/homecredit \
  --accept-data-terms \
  --config configs/extended.json \
  --out artifacts/homecredit-full
```

Required files: `application_train.csv` and `installments_payments.csv`. The installment file is read in 500,000-row chunks, then installment and borrower aggregates are computed. The complete application table is kept. Historical payments after application day are excluded. Do not interpret this as general bank-statement validation: it uses a historical loan population and loan-repayment attributes. It has no calendar application dates for a true out-of-time evaluation here; splits are stratified by applicant.

It may take longer and use substantially more memory than Berka/GMSC. If it runs out of memory, reduce **chunk size / jobs**, use a machine with more RAM, or implement disk-backed aggregation; do not shrink the labelled dataset to claim a full-data result. You can share the generated metrics and logs for review after the run. Errors exit nonzero; a half-created run directory is not a successful artifact.

Tabular artifacts accept only their own feature schema:

```bash
uqual score-tabular --model artifacts/gmsc-final/model.joblib \
  --data data/raw/gmsc/cs-training.csv --out artifacts/gmsc-final/batch_predictions.csv
```

This command demonstrates inference on the source file; it is not a fresh evaluation, since that file contains development rows. Use `test_predictions.csv` for holdout performance.

## Train on genuinely linked Indian outcomes

Use authorized transaction history and actual subsequent repayment labels belonging to the same users. Never randomly link a loan dataset to an unrelated UPI dataset. See [data contract](docs/DATA_CONTRACT.md).

```bash
uqual train custom \
  --transactions /absolute/path/normalized_transactions.parquet \
  --assessments /absolute/path/observed_outcomes.parquet \
  --target-definition '90+ days past due within 365 days after assessment' \
  --accept-data-terms --config configs/extended.json \
  --out artifacts/india-research-v1
```

The custom path uses four chronological partitions. It fails rather than silently switching to random splits if partitions lack adequate outcomes. It requires one index assessment per customer, mature label windows, and a single documented country/currency per model. Repeated monthly assessments need a separately designed grouped, purged temporal validation scheme; they must not leak the same borrower across partitions. Independent Indian validation remains unestablished even after an initial internal run.

## Local API and CreditTwin

```bash
export UQUAL_API_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
export UQUAL_MODEL_PATH=artifacts/berka-robust-v1/model.joblib
uvicorn uqual.api:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/docs`. `/score` accepts `{ "assessment": {...}, "transactions": [...] }` in the normalized schema. `/score` and `/simulate` require `Authorization: Bearer <UQUAL_API_KEY>`. Only local trusted artifacts are loaded at startup; uploads cannot select a model file. Scoring rejects mixed customer/account ownership. This single shared key is for local integration, not institutional identity, consent, roles or public internet hosting. No database or access-consent claims are made.

```bash
uqual simulate --amount 100000 --annual-rate 15 --months 12 \
  --monthly-income 25000 --monthly-expenses 15000 --existing-emi 2000

pytest -q
ruff check src tests
```

## Audit outputs

Every completed training run has `MODEL_CARD.md`, `metrics.json`, `candidate_results.json`, `split_assignments.csv`, `test_predictions.csv`, `explanations.json`, and `model.joblib`. Read all relevant outputs before comparing models. Model artifacts use joblib/pickle; load only artifacts you trained or otherwise trust. Input data, local binary artifacts and private files are excluded from Git.

[Research provenance](docs/RESEARCH_PROVENANCE.md) explains the relationship to the reference project, dataset definitions, limitations and source terms. [Data contract](docs/DATA_CONTRACT.md) specifies inference and future training inputs.
