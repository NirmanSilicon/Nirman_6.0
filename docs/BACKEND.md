# UQUAL backend v0.3

Working local backend: FastAPI, SQLite, AES-GCM private storage, a durable leased queue, isolated PDF/CSV/XLSX parsing, and the existing frozen XGBoost synthetic cashflow model. This is a functional research backend; its output is **not an Indian-validated credit score**. No model retraining or real repayment validation is performed by uploading a statement.

## Run locally

From the repository root:

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.lock.txt
.venv/bin/python -m pip install --no-deps -e .
.venv/bin/python scripts/run_mobile_backend.py
```

The checked-in workspace must retain the complete local `artifacts/berka-robust-v1` and `artifacts/synthetic-india-v2` training outputs; the loader verifies the model against `metrics.json` and requires its evaluation files. Never load uploaded pickle/joblib files. Models are mounted separately in containers.

API: http://127.0.0.1:8000/docs. Readiness: `GET /health/ready` (503 until accounts, model and worker are available). Android emulator: `http://10.0.2.2:8000`. The current Android app's synchronous CSV endpoint remains supported by the local launcher. New clients should use the asynchronous queue below. Updated v0.3 app source uses the queue and supports all three formats. The hosted APK awaits a real public endpoint; see [internet deployment](PUBLIC_DEPLOYMENT.md). The installed v0.2 APK has not been rebuilt by the backend work.

The local launcher creates `data/private/mobile_access.key`; personal users register their own accounts and never use that developer key. Data and encryption key live in `data/private/personal-accounts`. Preserve the encryption key with encrypted backups of the SQLite database. A lost key cannot be recovered. Do not copy a live SQLite database alone: stop the services or use SQLite's backup API so WAL contents are included.

## Personal API flow

1. `POST /v1/auth/register`: JSON `name`, `email`, `password` (12–128 characters), `accept_storage_policy: true`. Login: `POST /v1/auth/login` with email/password. Response includes the personal bearer `token`. Sessions expire after seven days. Email ownership verification, OTP and password reset are not connected.
2. `POST /v1/statement-jobs`: multipart `file`, `consent=true`, `date_format`, and `statement_end` (`YYYY-MM-DD`, actual coverage end including inactive days). Returns HTTP 202 and a job `id`. A supported PDF's printed coverage can supply the end date; other inputs require it.
3. `GET /v1/statement-jobs/{id}`: poll until `completed`, `failed`, or `cancelled`. Completion includes `result`, the saved statement metadata and `analysis`. Failure includes safe `error.code` and `error.message`. Queue acceptance does not mean successful parsing or a numeric score.
4. `GET /v1/statements`: saved history. `GET /v1/statements/{id}`: one saved assessment. `GET /v1/statements/{id}/transactions?offset=0&limit=100`: normalized ledger, max 500 rows/page. `GET .../normalized.csv`: spreadsheet-safe normalized CSV. `GET .../document`: original file with its MIME type. Records from before v0.3 may have no normalized ledger; that endpoint returns 409.
5. `DELETE /v1/statement-jobs/{id}` cancels queued/running work. `DELETE /v1/statements/{id}` erases a saved record. `DELETE /v1/me` with JSON `password` erases the account and revokes sessions. `POST /v1/auth/logout` revokes the current session.

Use `Authorization: Bearer <personal token>` on all personal routes after login. A developer API key cannot read personal accounts. `/v1/info` exposes capabilities without authentication. `/v1/sample` and `/v1/simulate` are authenticated demonstration tools.

Example upload, with your token in the shell variable `UQUAL_PERSONAL_TOKEN`:

```sh
curl --fail-with-body http://127.0.0.1:8000/v1/statement-jobs \
  -H "Authorization: Bearer $UQUAL_PERSONAL_TOKEN" \
  -F 'file=@mobile/demo/sample-statement.csv;type=text/csv' \
  -F 'consent=true' -F 'date_format=%Y-%m-%d' -F 'statement_end=2022-03-31'
```

## Supported inputs and score behavior

- UTF-8 canonical CSV, or bank CSV with explicit date, debit, credit and running balance columns. Repeated page headers are supported. Dates: `%Y-%m-%d`, `%d/%m/%Y`, `%d-%m-%Y`.
- `.xlsx`, one visible transaction worksheet, no formulas, macros or external links. Legacy `.xls` is unsupported; export XLSX/CSV.
- Text PDFs with the implemented Union Bank Dr/Cr layout, or an extractable transaction grid with explicit debit/credit and balance columns. Not all banks/layouts are supported. Locked, scanned, incomplete or ambiguous PDFs fail rather than receive guessed transactions. OCR is not implemented.
- 10 MiB upload, 50,000 transactions, 100 PDF pages. XLSX expansion capped at 80 MiB/2,000 ZIP entries. Parsing runs in a subprocess with a 45-second wall timeout; CPU capped at 30 seconds, Linux address space at 2 GiB. This is resource isolation, not an OS security sandbox.
- Running balances reconcile across the full parsed ledger to a one-paisa tolerance; an explicit opening balance is checked when available. This detects inconsistencies, not forged statements or omitted transactions. Text fragments without a reliably assigned transaction are counted and are not guessed into categories.
- Only one customer/account and INR/India are accepted. Unknown credits are not silently labeled salary. The model may abstain for insufficient history (90 days, 20 transactions, two complete months) or unsupported feature ranges. A completed analysis can therefore contain no numeric score.
- A numeric result is `synthetic_risk_index` on 0–100, with `approved_for_lending=false`. It is based on simulated repayment stress; it is not CIBIL, a lending approval, or demonstrated real repayment probability.

## Worker and deployment

The default local server includes a single worker. For separate processes, use the same account directory/key and set `UQUAL_WORKER_ENABLED=false` on the API:

```sh
.venv/bin/python -m uqual.worker \
  --accounts-dir data/private/personal-accounts \
  --model artifacts/synthetic-india-v2/model.joblib
```

Queued files/options are encrypted. Leases recover interrupted work after 120 seconds; at most three attempts are allowed. Completion and statement storage commit atomically, guarded by the current lease token. Cancellation/deletion prevents a stale worker from storing a result. Source bytes are cleared from terminal job rows. Same-owner identical uploads/options reuse pending/completed jobs; failed or cancelled jobs may be retried. Job metadata remains until account erasure; only the latest 100 jobs are listed.

Limits: three active jobs per user, 100 globally, 100 saved statements and 100 MiB per vault including normalized ledgers/pending source files. SQLite is intended for one host with a local disk, not multi-host shared network storage. Backpressure returns 429/413. Authentication has request throttling and bounded expensive password hashing; no external abuse protection service is connected.

Optional Docker Compose (Docker daemon required):

```sh
export UQUAL_API_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
docker compose up --build -d
```

Compose runs separate non-root API/worker services with persistent `vault` volume and read-only model mounts. It disables synchronous uploads; use the queue. The port binds localhost. Add a configured HTTPS reverse proxy, domain, appropriate CORS origins, monitoring, backups and verified account recovery before public deployment. `docker compose down` preserves the vault; `down -v` destroys it. Docker configuration was statically validated; image build/runtime were not tested because the local daemon was unavailable.

Environment: `UQUAL_API_KEY` (required, ≥32 characters), `UQUAL_ACCOUNT_DIR`, `UQUAL_MODEL_PATH`, `UQUAL_SYNTHETIC_MODEL_PATH`, `UQUAL_WORKER_ENABLED` (default true), `UQUAL_SYNC_UPLOADS` (default true), `UQUAL_CORS_ORIGINS` (comma-separated allowed origins).

## Verification

```sh
.venv/bin/pytest -q
.venv/bin/ruff check src tests
```

Tests exercise malformed ledger rejection, PDF layouts/scans, XLSX formulas, isolated parser timeouts, encrypted queue restart, lease recovery, cancellation/account erasure, ownership, authenticated upload through the real frozen model, ledger pagination and downloads. These are software checks, not credit-model validation.
