# UQUAL / Product Bridge Finance: launch assessment

Assessment date: 25 November 2026. **Public financial launch: blocked.** A promotion budget is not a capacity measurement or evidence of regulatory approval.

## Implemented and tested in source

- Individual statement/experimental-index flow remains separate from business.
- Private virtual invoice sandbox remains explicitly fictional; it cannot fund real invoice applications.
- Real invoice application intake with issued/due dates, seller and debtor details, integer rupee amounts, optional GSTIN syntax check and explicit storage/review consent.
- Draft revisions use optimistic version checks. Submitted/rejected/completed reviews cannot be silently edited.
- Owner-scoped PDF evidence uploads: encrypted contents/filenames, 10 MB per file, five files per application, shared owner storage quota, duplicate attachment checks. The MIME/header check is NOT malware validation.
- Submit/resubmit workflow requires invoice and delivery/performance evidence. Draft → submitted → needs_information / rejected / partner_required.
- Dedicated reviewer role granted only through a local trusted-host operator command; no public role-grant API. Authenticated reviewer queue, owner isolation, no self-review, stale-review rejection.
- Five documented manual review checks: business identity, invoice authenticity, debtor acceptance, duplicate financing and assignment eligibility. A reviewed check is an internal record, not evidence of an integrated government/bank verification.
- Encrypted application/event payloads and an audit of creation, evidence, submission, revision, decisions and evidence downloads. This is an application audit trail, not immutable external storage. Reviewer actor IDs are not returned to applicants.
- Shared personal-login throttling stored in SQLite survives restart and multiple API worker instances on the same database. Peer addresses are HMAC digests. It is a basic IP limit, not complete bot/fraud protection.
- API response security headers and separate `/health/launch` report which never claims live-finance readiness.

## What still blocks a paid public launch

| Priority | Gap | Evidence / next action |
|---|---|---|
| P0 | No legal/regulated partner structure | Founder confirmed no partner. Engage counsel and qualified financing/settlement partners; define instrument, eligible investors, assignment, servicing and distribution before real transactions. |
| P0 | No live KYB, GST, debtor acceptance, registry checks | Only uploaded evidence and manual review records exist. Choose vendors, obtain credentials/contracts, implement and independently validate integrations. |
| P0 | No escrow, settlement, reconciliation, repayment/default operations | No money-movement adapter exists. Do not replace virtual balances with real balances or add payment links. |
| P0 | Public backend is not updated | Business routes on existing server returned 404; SSH timed out. Restore controlled access and deploy the prepared source/config/model archive. Do not claim the new features are online. |
| P0 | Login ownership/recovery | Email verification, password recovery and staff MFA are absent. Connect a transactional mail service and build tested ownership/recovery/MFA before broad access to financial records. |
| P0 | Evidence malware scanning | PDF evidence is unscanned and served only as attachment/octet-stream. Add isolated scanning/quarantine and controlled document inspection before external submissions at scale. |
| P0 | Individual ML lacks Indian repayment validation | Current synthetic index remains a demonstration; no bureau replacement, loan decision or real-world default probability claims. |
| P0 | Security/privacy sign-off | Independent penetration test, access review, data-retention/deletion policy, incident handling and legal review are outstanding. Role grants and retention need controlled operational procedures. |
| P0 | Deployment durability/capacity | Single SQLite host and trial VM are not a proven campaign platform. No load envelope, HA, recovery objective or restore drill has been signed off. Trial shutdown remains scheduled for 7 December 2026 in existing deployment notes. |
| P1 | Enterprise platform | Plan PostgreSQL migrations, durable object storage/KMS, isolated scanning/processing workers, durable queues/outbox, monitoring, rate limits, backup retention and tested disaster recovery after expected traffic/availability targets are specified. |
| P1 | Device and end-to-end acceptance | Compilation is not device testing. Test both roles, password flow, picker, keyboard, network interruption, accessibility and reviewer workflow on real devices. |

## Operating the review workflow locally

Start the existing backend with its original account directory/key and model configuration. Existing accounts can use applications immediately after backend update. Use a distinct staff account; do not grant the applicant account reviewer rights for its own submission.

```
.venv/bin/python scripts/manage_reviewer.py --accounts-dir /path/to/existing/vault --email reviewer@your-domain.example --action grant
.venv/bin/python scripts/manage_reviewer.py --accounts-dir /path/to/existing/vault --email reviewer@your-domain.example --action revoke
```

Do not run these commands for an unapproved identity. No role grants were executed while preparing this implementation.

Applicant: Business dashboard → Real invoice applications & evidence. Staff screen: `/review` (or app route `uqual://review`), protected by backend role checks. Until managed document scanning/viewing is available, authorised reviewers must use the authenticated download endpoint in a controlled environment; the app does not open untrusted PDFs automatically. Do not put credentials, private investigator notes or third-party secrets in applicant-visible review notes/references.

HTTP routes:

- GET `/v1/business/applications`
- POST `/v1/business/applications`
- POST `/v1/business/applications/{id}/revise` with expected_version + application
- POST `/v1/business/applications/{id}/documents` multipart file + kind
- POST `/v1/business/applications/{id}/submit`
- GET `/v1/business/review-queue`
- POST `/v1/business/applications/{id}/review` expected_version, decision, notes, evidence_references and all five check statuses
- GET `/v1/business/applications/{id}/documents/{document}` authenticated attachment download
- GET `/v1/business/capabilities` and `/health/launch` expose implemented limitations, not licensing claims.

Application bodies/documents/events cascade on account deletion. A future regulated retention obligation will require a reviewed retention design rather than silently retaining records behind the current delete-account promise.

## Validation

Full Python suite: 86 passed, one dependency deprecation warning (before any subsequent documented changes). Includes new workflow, permissions, stale revisions/reviews, limits, duplicate evidence, deletion, persistent throttling, personal analysis and sandbox trading tests. Mobile typecheck/lint and Android release build are recorded with the packaged artifact. No external penetration test, large-load test, legal clearance or device acceptance is implied.


## Encrypted snapshots and restore drills

`src/uqual/backup.py` and `scripts/backup_vault.py` implement SQLite online snapshots encrypted with AES-256-GCM. The account encryption key is inside the authenticated encrypted backup; the separate backup key must be stored outside the vault and deployment archive. Restoration verifies authentication before parsing the archive, accepts only the database/key entries, checks the restored cipher fingerprint and SQLite integrity, and requires a new destination. Tests cover private record recovery, wrong key, tampering and accidental overwrite protection. This is a local tooling/restore test, not proof of offsite retention or production disaster recovery.

Create a dedicated random 32-byte backup-key file with mode 600 using your secret-management procedure. Do not reuse the account encryption key, commit keys or put backup keys beside backup files.

```
.venv/bin/python scripts/backup_vault.py create --key-file /secure/separate/backup.key --source /path/to/existing/vault --destination /encrypted-backups/uqual-snapshot.enc
.venv/bin/python scripts/backup_vault.py restore --key-file /secure/separate/backup.key --source /encrypted-backups/uqual-snapshot.enc --destination /new/isolated/restored-vault
```

Stop before pointing production at a restored copy: first validate account access, encrypted statements, business applications and processing jobs in isolation. Establish an offsite destination, retention schedule, access audit and recovery objectives before public promotion.
