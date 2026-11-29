# UQUAL cashflow data contract v1

Canonical transactions are CSV or Parquet with these columns:

| Column | Meaning |
|---|---|
| transaction_id | Stable bank/source reference, unique within customer and account |
| customer_id | Pseudonymous owner identifier |
| account_id | Stable account identifier, one owner in this contract |
| date | Date only, YYYY-MM-DD |
| amount | Unsigned finite transaction amount |
| direction | credit or debit |
| balance | Finite balance after that transaction |
| category | Explicit semantic tag or unknown |
| country | Two-letter source country, e.g. IN |
| currency | Three-letter currency, e.g. INR |
| description | Optional source narration |
| counterparty | Optional consistent pseudonymous counterparty reference |

Within a day, keep the bank's chronological ledger order, since the final row determines the daily closing balance. Reconcile debit, credit and closing balances before ingestion. This implementation does not prove statement authenticity or infer missing statement periods. Multiple accounts are assessed separately in v1; never concatenate their running balances as though they were one account.

Categories recognized as confirmed income: salary, pension, freelance_income, business_income. Categories excluded from income-like credits: own_transfer, refund, loan_disbursement, reversal. Unknown credits are never automatically called income. Obligation categories: loan_payment, rent, insurance, utility, household. penalty and bank_fee have separate features. Other user-supplied categories remain available for spending entropy. No category implies an on-time repayment label without due dates.

All features use transactions strictly **before** `as_of`, within at most the preceding 365 days. Rolling windows are 30, 90, 180 and 365 days. Complete calendar months are used for stability statistics; zero-activity months within declared continuous history are included. More source data is retained in preparation; windows deliberately restrict predictors to information available at assessment. Missing values remain missing for train-only median imputation. Features are mostly ratios and normalized activity measures rather than raw currency amounts, but cross-country transferability is not established.

Assessment fields for inference: assessment_id, customer_id, account_id, as_of, country, currency. All IDs must match transaction ownership. CSV identity columns are read as strings to preserve leading zeros. Exact duplicate transaction rows are idempotent, conflicting duplicate references fail.

For custom supervised training, also provide:

- target: observed binary outcome, 1 = adverse outcome, 0 = non-adverse outcome.
- outcome_window_end: end date of the fixed performance window after assessment.
- label_observed_at: date through which outcomes are actually observed. Must be at least outcome_window_end.
- `--target-definition`: a precise documented event and horizon, e.g. 90+ days past due within 365 days.

Unmatured, missing or ongoing outcomes cannot be coded as zero. Use one index assessment per customer. Extra assessment columns are not used as predictors; repayment events, outcome dates, future income and labels cannot enter the feature matrix. Custom models require one country/currency. Store the provenance and permitted use of labels outside private raw statements; obtain the relevant authorization before training.

Berka has its own documented historical endpoint (completed-loan A/B status with variable term) rather than pretending to satisfy a fixed one-year horizon. GMSC and Home Credit use different feature contracts and cannot be substituted for this transaction schema.
