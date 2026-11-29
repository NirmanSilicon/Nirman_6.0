# UQUAL synthetic-trained prototype

**Current version:** use the enhanced [v2 model and commands](ENHANCED_MODEL_V2.md). The v1 experiment below is retained as a historical baseline, including its observed inconsistencies. The API demo default is now `artifacts/synthetic-india-v2/model.joblib`.

This is a separate, explicitly labelled ML demonstration for Indian-style statement inputs. The generated data are not real Indian borrower records. The score is not an official credit score, a validated Financial Behaviour Index, or an empirical probability of default. It cannot be used for lending or pricing decisions.

## What is simulated

The reproducible generator creates independent pseudonymous profiles across salaried, freelancer, gig-worker, student, merchant and pensioner scenarios. Each has 3, 6, 9 or 12 months of transaction history in INR. Histories include variable earned/support inflows, everyday spending, prior obligations for some profiles, own-account pass-through transfers, refunds, opening reserves and a bounded overdraft facility. Many histories have unknown categories to represent an uncategorized statement input. These choices are design assumptions, not estimated facts about India's population.

The generator then simulates six additional months of income shocks, essential spending and a hypothetical new EMI equal to 15% of its baseline monthly income. A target of 1 means three consecutive simulated missed payments. It is not an observed default. Future simulated records are saved separately for audit and never passed into the feature extractor. Persona, baseline income, future EMI, future payments and target labels do not enter the predictor matrix. The score does not model a user's specified real loan amount or actual EMI.

Real personal statements are not used as labelled training examples, and no desired score is assigned to the supplied account. No real data are mixed with the generated labels. Synthetic scores and real-source research models remain separate artifacts and endpoints.

## Generate and train

Use a new output directory for each generated dataset and training run:

```bash
cd /Users/sahin/Documents/ChatGPT/UNIQLO
source .venv/bin/activate

uqual generate-synthetic --out data/synthetic/india-v1 \
  --borrowers 20000 --seed 20261108 --chunk-borrowers 500

uqual train synthetic_india --source-dir data/synthetic/india-v1 \
  --config configs/synthetic_india.json --out artifacts/synthetic-india-v1
```

The generator writes transaction Parquet partitions, `features.parquet`, `assessments.parquet`, separate `future_simulation.parquet` and `latent_audit_DO_NOT_TRAIN.parquet` files, and a manifest with hashes and counts. All generated histories are retained; assessments that fail the existing history-quality checks are counted explicitly and excluded from fitting. There is no random downsampling. Train, validation, calibration and final test cohorts are separated chronologically and by customer. Hyperparameters and the operating point are chosen using validation data. Calibration fits its own separate cohort.

Model inputs exclude raw activity frequency, history coverage, unknown-category fractions, confirmed-income share, category entropy and counterparty concentration. This keeps an incomplete category taxonomy or a high payment count from directly defining the demonstration score. It does not prove absence of bias or transferability. Train-only clipping and imputation still apply.

For a larger user-run experiment:

```bash
uqual generate-synthetic --out data/synthetic/india-100k \
  --borrowers 100000 --seed 20261109 --chunk-borrowers 500

uqual train synthetic_india --source-dir data/synthetic/india-100k \
  --config configs/synthetic_india.json --out artifacts/synthetic-india-100k
```

More generated rows improve coverage of the programmed simulator; they do not create evidence about actual repayment. Dataset generation computes the shared cashflow features per borrower and can take substantially longer than model fitting. Progress is printed after each partition. Leave a running command open; successful completion writes `manifest.json` or the complete model card and evaluation files. A partial directory is not a complete run.

## Score statement transactions

The explicit command below uses the three-month statement previously parsed and balance-reconciled in this workspace:

```bash
uqual score-synthetic \
  --model artifacts/synthetic-india-v1/model.joblib \
  --transactions data/private/pdf_check/transactions.parquet \
  --assessment data/private/pdf_check/assessment.json \
  --out data/private/pdf_check/score_synthetic.json
```

For a new CSV, use `uqual import-csv` as documented in the main README, then supply the corresponding assessment JSON. This command expects normalized transactions; it is not a universal PDF-upload interface.

Output includes `status: synthetic_demo_only`, `data_origin: synthetic`, `synthetic_risk_index` on a 0–100 scale and `simulated_stress_probability`. Normal credit-risk fields remain null and `approved_for_lending` remains false. The index is 100 × (1 − model probability of the simulator-defined stress event). SHAP explains the fitted model's associations with simulated labels, not causal improvement actions. The system can still abstain for insufficient history or a badly unsupported feature distribution. It does not force a number for every file.

The real-source `/score` endpoint is unchanged in purpose. The separate `/score-synthetic` endpoint requires the same bearer authentication and normalized JSON body. Startup loads the demo artifact from `UQUAL_SYNTHETIC_MODEL_PATH` (default `artifacts/synthetic-india-v2/model.joblib`) when present. Restart the API after training. Never set the main `UQUAL_MODEL_PATH` to the synthetic artifact; startup explicitly rejects that configuration.

## How to interpret evaluation

Synthetic holdout ROC-AUC, recall and calibration measure prediction of the generator's own assumptions. Even an excellent result is not proof of real-world financial soundness. Demographic/occupation scenarios and future shocks are also generated, so subgroup tables, if added, would measure simulation behavior rather than actual fairness. Real validation still requires authorized Indian transaction histories linked to actual subsequent outcomes.

## Explore which statements produce a score near 80

```bash
python scripts/explore_scores.py --out artifacts/score-exploration-new --candidates 500 --seed 20261112
```

This generates controlled comparison statements plus new random profiles using a seed different from training. It never retrains the model. The completed run is in `artifacts/score-exploration-v2/REPORT.md`, with a near-80 summary CSV and individual statement CSVs, assessment JSON and scores. Three of 500 new candidates scored in the 79.5–80.5 band. These were selected after scoring and are not an accuracy benchmark.

The comparisons also expose a non-monotonic response: increasing controlled spending from 101% to 103% of inflow raised the frozen model's score from 42.57 to 54.73. This inconsistency must remain visible; near-80 examples do not demonstrate real-world validity or financial health.


## Executed prototype results — 8 November 2026

Generated **20,000 synthetic profiles** and **11,083,461 transaction rows** (40 Parquet partitions). All 11,083,461 running-balance equations were checked; maximum floating-point residual was below 0.000001 INR. All 44 dataset hashes were verified and all 20,000 labels were independently reconstructed from the separate future-payment sequences. There were 2,953 simulated stress events across the generated population. Quality filtering excluded 319 histories, leaving 19,681 assessments. No random downsampling was applied.

| Partition | Profiles | Simulated stress outcomes |
|---|---:|---:|
| train | 10,584 | 1,574 |
| validation | 2,949 | 440 |
| calibration | 3,016 | 420 |
| test | 3,132 | 468 |

Twelve candidate models were fitted across logistic regression, Random Forest, LightGBM and XGBoost. Validation selected **xgboost-1**, using 26 predictors. On the 3,132-profile simulated holdout: ROC-AUC **0.9187**, PR-AUC **0.6111**, Brier **0.0803**, recall **94.0%**, precision **42.3%** at the validation-selected threshold. These statistics describe simulator-label prediction only. They are not actual Indian lending accuracy.

The previously provided, parsed three-month statement returned **66.66/100** in explicit synthetic-demo mode with no selected feature outside the generated training min/max ranges. This range check does not establish real-world reliability. All normal credit-risk probability/index fields remain null. See the private result at `data/private/pdf_check/score_synthetic.json`. The result is a hypothetical simulation-based index, not a validated assessment of that person's repayment ability.

Verification: 25 tests passed and Ruff checks passed. All 3,132 synthetic holdout predictions replayed from the saved feature table. Authenticated API inference matched the CLI result, an unauthenticated request was rejected, and the normal real-source endpoint continued to abstain for the Indian statement. Future data, latent audit fields and user-supplied statements were not used as predictor training rows or desired-score labels.
