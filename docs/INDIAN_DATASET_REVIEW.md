# Indian validation data review

Checked 8 November 2026 in response to the request for Indian validation. Kaggle descriptions were retrieved directly through its public dataset metadata API. No substitute dataset was used to claim Indian accuracy, no model was retrained on synthetic labels, and no test threshold was changed.

| Candidate | Evidence inspected | Suitability for validating the frozen statement model |
|---|---|---|
| [India Customer Financial Profiles & Transactions](https://www.kaggle.com/datasets/kundanbedmutha/india-customer-financial-profiles-and-transactions) | Description explicitly states 20,000 fully synthetic records and algorithmic generation | Rejected: not observed Indian repayment evidence |
| [Personal Loan Default Risk & Credit Score (CIBIL)](https://www.kaggle.com/datasets/mansiaggarwal88/india-personal-loan-default-risk-cibil-2026) | Description explains a reproducible engineered generation pipeline; says it is not for actual credit decisions | Rejected: simulated applicant/outcome relationships, not real linked statements |
| [Leading Indian Bank & CIBIL Real-World Dataset](https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset) | Schema describes bureau/account summaries and Credit_Score; Approved_Flag is defined as priority levels | Rejected for this model: priority labels are not verified subsequent default outcomes; no dated statement ledger matching the cashflow feature contract is documented |
| [Vehicle Loan Database](https://www.kaggle.com/datasets/yashkmd/credit-profile-two-wheeler-loan-dataset) | Applicant-level demographics, income, credit history and Profile Score; uploader associates score with repayment data | Not qualified: no documented transaction histories, prediction index dates or mature subsequent outcome windows; underlying provenance not verified |
| [Credit Default Dataset (ICAI book)](https://www.kaggle.com/datasets/kmldas/credit-default-dataset-icai-book) | 10,040 retail-credit rows and will_default target; summary metadata inspected | Not qualified: no documented bank-statement transaction histories or verified label timeline/provenance; different feature contract |
| [IGC Household finance in India](https://www.theigc.org/data-sets/household-finance-india) | Original research listing describes proprietary loan microdata; public data.zip lists interest rates, GDP, inflation and other annual economic series | Does not supply an accessible matched statement/outcome cohort for this model |
| [Dvara Open Online Repository](https://dvararesearch.com/resources/dvara-open-online-repository/) | Repository catalogue lists household surveys, microfinance experiments and repayment studies | No matching statement-ledger cohort was established from this catalogue; not represented as an inspected complete archive |

## Result

**Indian predictive validation remains blocked by the missing matched outcome dataset.** This search does not prove that no suitable dataset exists. It records that the candidates inspected do not establish the necessary evidence. A different Indian tabular model trained on borrower summaries would be a separate experiment, not validation of the existing statement model.

Required input: authorized pseudonymized Indian transactions before an assessment date, linked to actual subsequent repayment observations for the same customers, including the outcome window and observation dates. See [DATA_CONTRACT.md](DATA_CONTRACT.md). A lender or research data partner can provide a historical cohort; collecting unlabelled statements alone does not provide its later outcomes.

Current technical checks and source-population results remain in [VALIDATION_STATUS.md](VALIDATION_STATUS.md) and [VALIDATION_AUDIT.json](VALIDATION_AUDIT.json). No successful Indian validation result is claimed.
