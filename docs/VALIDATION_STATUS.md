# Validation status

Audit executed on 8 November 2026. **Not validated for Indian lending.**

The frozen statement model's complete 41-borrower holdout was reconstructed from source transactions. Predictions and linked outcomes match the saved evaluation. Its chosen operating point identifies **0 of 3** adverse outcomes, with one false alarm. That is a failed source-population operating-point result, not evidence of reliable Indian scoring. No threshold was retuned against the test outcomes.

All 16 unit/API tests passed. Duplicate-upload handling, future-transaction exclusion, customer partition separation and currency-scaling invariance passed on the held-out source accounts. The separate tabular model's full 22,500-case holdout was replayed and matched its saved predictions. These are reproducibility and technical checks; they are not independent Indian predictive validation.

There are zero Indian transaction rows in the current transaction corpus and no available cohort linking Indian statements to actual later repayment outcomes. Indian accuracy, calibration, temporal generalization and subgroup fairness therefore remain **not tested**. Relabelling Czech transactions as INR/India was used only to verify rejection of unsupported inputs; it was not presented as Indian evidence.

A targeted public-data search did not identify a verified matching cohort. [CGAP's Indian case studies](https://www.cgap.org/research/publication/leveraging-transactional-data-for-micro-and-small-enterprise-lending) show that transactional credit assessment can work in specific Indian populations, using partner-supplied loan outcomes. Their evidence does not validate UQUAL and their underlying data were not obtained here.

A further targeted search inspected five additional Indian-labelled Kaggle datasets and two Indian research catalogues. The [candidate review](INDIAN_DATASET_REVIEW.md) records synthetic-data disclosures, incompatible targets and missing provenance. None established the matched evidence needed to run Indian validation.

The required next input is an authorized, pseudonymized cohort of Indian users' transactions before a fixed assessment date, linked by user ID to actual subsequent loan repayment records, with fully observed outcome windows. Another unlabelled statement collection, a synthetic dataset or more training epochs cannot substitute for this validation data.

Reproduce the existing-data audit:

```bash
source .venv/bin/activate
python scripts/validate_existing.py
```

Machine-readable evidence: [VALIDATION_AUDIT.json](VALIDATION_AUDIT.json). Future matched data must follow [DATA_CONTRACT.md](DATA_CONTRACT.md); a new independent outcome cohort is required before claiming Indian predictive validity.
