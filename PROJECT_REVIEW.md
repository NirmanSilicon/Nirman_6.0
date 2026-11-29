# Panini and ECR-Engine source review

Reviewed 8 November 2026. Panini commit: `f138302bf05e5a5dca08b205a37fed74fb75a198`. ECR commit: `6fe5cf4be989f558b5f41504b69e8e0b9a6d1ebe`.

## Recommendation

For an explainable Indian credit-risk product, use Panini as a candidate extraction and normalization dependency, and ECR as a workflow reference. Neither repository is a complete production lending platform. Panini is the stronger candidate for the financial-data layer; ECR is closer to a lending application prototype. This assessment is based on source inspection, not an executed accuracy benchmark or production deployment test.

## Backend and datasets

| Area | Panini | ECR-Engine |
|---|---|---|
| Purpose | Financial document extraction, narration normalization, insights and evidence | Loan application workflow, credit predictions, explanations and counterfactuals |
| Backend availability | Server-usable libraries plus optional HTTP parsing adapter; host application supplies persistence and lending workflow | Actual FastAPI routes, Supabase client code, model loading and frontend API calls |
| Database | No application database by design | Supabase integration; complete table/RLS creation migration not found in reviewed checkout; SQL file found configures retention jobs |
| Dataset | Parsing rules, dictionaries and expected-output corpora; not a verified borrower-default training dataset | Synthetic transaction datasets, borrower feature data, saved training reference and model artifacts |
| Production readiness | Validate supported formats and accuracy against your own documents | Substantial correctness, authentication, persistence and model-validation work required |

ECR `models/training_data.csv` contains 7,892 records and eight input features plus a default label; approximately 30.01% of those labels are defaults. Its synthetic transaction files contain 10,000 and 12,485 rows respectively. These counts describe different files, not independent real borrowers. The README's 5,000-profile description does not establish the provenance of every committed artifact. No verified real borrower repayment/outcome dataset was established by this review.

## ECR issues to fix before adopting

1. `main.py`: `/apply` catches Supabase connection failures and continues without persistence, returning a generated application ID. Require explicit demo mode and fail closed when production persistence is unavailable.
2. `main.py`: no route authentication or ownership verification is implemented for loan applications or consent operations. Derive identity from verified authentication rather than accepting a client-selected user ID.
3. `services/credit_service.py`: one shared service stores `confidence_penalty`; transaction requests mutate it and feature-only requests do not reset it. Results can depend on a previous applicant. Compute this adjustment per request.
4. `training/train_model.py`: the final model trains on the train plus calibration records, then calibrates against that same calibration subset. Keep calibration records separate from final model fitting.
5. `services/credit_service.py`: monthly income is estimated from total transaction amounts without separating income credits, outgoing payments, and own-account transfers. Several other inputs are heuristics, including inferred bill lateness without actual due dates. Define evidence-backed features with missing-data handling and consistent training/inference semantics.
6. `services/credit_service.py`: DiCE optimizes the raw model, whereas application decisions use calibration, a confidence adjustment and policy overrides. Re-evaluate every suggested path through the actual decision pipeline before presenting it as a path to approval.
7. `utils/shadow_ledger.py`: bank confirmation is simulated and marked successful. This is not a live bank integration.
8. `services/credit_service.py`: APR is approximated as annual interest rate plus two percentage points. Replace this with a cash-flow calculation incorporating fees and payment timing.
9. `main.py`: broad exception handlers convert intended request errors into HTTP 500 responses and expose exception text. Preserve expected HTTP errors and return generic internal errors.
10. Database bootstrap and automated backend tests need to be supplied. The README's database security descriptions do not prove that a deployed database has those protections.

## Suggested implementation

Build an authenticated API with versioned migrations, PostgreSQL persistence, consent enforcement, document storage controls and auditable application state changes. Use Panini behind a document-processing boundary to derive normalized transactions and retain parsing evidence. Define and version credit features before training models. Start with an explicit demo policy or clearly marked synthetic model; evaluate a lending model on suitably permissioned, observed repayment outcomes with borrower-disjoint and time-based holdouts. Keep calibration separate. Bank integrations must use authenticated, idempotent confirmations rather than simulated success.

Panini includes an Apache-2.0 license. No top-level ECR license file was found in the reviewed checkout; clarify reuse terms before incorporating its code.

## Workspace status and validation limits

The supplied UNIQLO workspace contained only `.git`, with no configured remote or application source. No application code or datasets were replaced. This report is the only workspace change. Both reference repositories were cloned into temporary review directories. Dataset records were counted using CSV parsing. Dependencies were not installed, serialized model files were not loaded, and test suites or live integrations were not run. Deployment status and advertised performance/compliance claims are unverified.

## Sources

- [Panini operating model](https://github.com/peopleofproduct/Panini/blob/f138302bf05e5a5dca08b205a37fed74fb75a198/docs/operating-panini.md)
- [Panini HTTP adapter](https://github.com/peopleofproduct/Panini/blob/f138302bf05e5a5dca08b205a37fed74fb75a198/packages/core/src/adapters/httpAdapter.ts)
- [ECR API](https://github.com/AayushBeura/ECR-Engine/blob/6fe5cf4be989f558b5f41504b69e8e0b9a6d1ebe/main.py)
- [ECR scoring service](https://github.com/AayushBeura/ECR-Engine/blob/6fe5cf4be989f558b5f41504b69e8e0b9a6d1ebe/services/credit_service.py)
- [ECR training pipeline](https://github.com/AayushBeura/ECR-Engine/blob/6fe5cf4be989f558b5f41504b69e8e0b9a6d1ebe/training/train_model.py)
- [ECR synthetic data generator](https://github.com/AayushBeura/ECR-Engine/blob/6fe5cf4be989f558b5f41504b69e8e0b9a6d1ebe/data/generate_synthetic.py)
- [ECR simulated disbursement](https://github.com/AayushBeura/ECR-Engine/blob/6fe5cf4be989f558b5f41504b69e8e0b9a6d1ebe/utils/shadow_ledger.py)
