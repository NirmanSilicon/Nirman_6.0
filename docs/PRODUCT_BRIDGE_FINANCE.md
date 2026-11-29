> Updated: real application/evidence/reviewer workflow is now implemented separately. See [launch assessment](LAUNCH_READINESS.md). The investment sandbox below remains virtual.

# Product Bridge Finance: first implementation

## Run

Use the existing UQUAL Python environment and account configuration. No separate database or service is required. The business tables are created lazily in the existing accounts SQLite database. Existing accounts can use both workspaces.

```
.venv/bin/python -m uvicorn uqual.api:create_app --factory --host 127.0.0.1 --port 8000
```

The existing server requires UQUAL_API_KEY, UQUAL_ACCOUNT_DIR and existing model paths. Keep existing secrets/configuration; do not generate a new account encryption key for an existing database. Run the existing deployment procedure with the updated Python package, then restart the API. This change does not deploy itself to the Oracle host.

## User flow

Start → Individual / Business & investors. Individual retains the existing personal statement/experimental-index experience. Business shares password authentication and opens Product Bridge Finance with Overview, Invoices, Explore and Portfolio. The profile page and business header allow switching spaces.

- Overview: virtual balance, submitted receivables, original-quote portfolio value.
- Invoices: enter business, reference, debtor, face value, due date and discount. Entries stay unverified and cannot attract investment.
- Explore: three explicitly fictional invoices; each has 1,000 simulated fractional units.
- Portfolio: holdings, hypothetical face-value share, virtual resale and receipts.

Each user has a separate private sandbox. Individual and institutional investors are concept audiences; there is no institutional verification/onboarding, shared exchange or actual counterparty matching in this version.

## API

All endpoints require an existing personal session bearer token, not the developer API key:

- GET /v1/business/dashboard
- POST /v1/business/invoices
- POST /v1/business/orders

Orders use `invoice_id`, integer `units`, `action` (`buy` or `sell`), unique `request_id` and `acknowledge_simulation: true`. Reusing a request ID with identical input returns the same receipt; different input returns 409. Transactions use BEGIN IMMEDIATE with integer paise, atomic balances/holdings and owner-scoped queries. Submitted invoice references are hashed, descriptive metadata and order payloads are encrypted with the existing account cipher; account deletion cascades to business tables. Operational amounts/counts remain SQLite columns, so this is not whole-database encryption.

Each account begins with ₹1,00,000 virtual funds. There are no deposits, withdrawals, real payments, returns, maturity payouts or legal ownership transfers. The resale simulator buys at the original quote and is explicitly not evidence of actual liquidity. Trading closes at the example due date. Demo examples are not automatically renewed. Quote rounding is to paise per unit; aggregate indicative proceeds equal unit quote × units.

## Engine boundaries

This is a deterministic pricing/accounting engine, not an ML credit engine. No invoice risk score is invented. Checks explicitly flag absent buyer confirmation, GST/e-invoice verification and assignment/duplicate-financing registry checks. A user-created invoice remains unverified even if acknowledged.

For a real service, the next phase requires legal structuring and appropriate regulated partners, business/investor KYC/KYB, debtor acceptance, GST/e-invoice verification, duplicate-financing checks, assignment and registry arrangements, payment/escrow and settlement/reconciliation, servicing/default/dispute operations, and an approved investor/distribution model. A fractional simulation does not establish that a retail fractional invoice market is authorised.

Regulatory sources reviewed: RBI TReDS Directions 2026 (23 June 2026), https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13526 ; RBI Digital Lending Directions 2025, https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=12848 . Applicability depends on the final role and legal structure. This implementation is not a legal compliance clearance.

## Validation

`pytest tests/test_business.py`: accounting conservation, idempotent/concurrent submissions, insufficient funds, overselling, due-date lock, invoice duplicate detection, account isolation/deletion and personal-session API authentication. Existing personal/mobile API tests are also run. Mobile typecheck, lint and Android release build are required. Native-device visual/gesture checks remain separate from compilation.
