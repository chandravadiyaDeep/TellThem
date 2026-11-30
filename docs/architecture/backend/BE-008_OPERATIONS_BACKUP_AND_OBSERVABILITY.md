# BE-008 — Migrations, Environments, Backup/Restore and Observability

**Squad:** Backend + Database  
**Status:** PROPOSED — provider plan and owner operational targets unconfirmed  
**Date:** 2026-11-30  
**Implementation:** Not started; no environment or infrastructure changed

## 1. Scope and principles

Define the operational design for FastAPI, Supabase PostgreSQL and the existing static frontend. Render and Supabase are proposed in VISION, not verified as provisioned. This document does not claim that a production domain, Render service, Supabase project, backup plan, monitoring provider or Razorpay merchant account exists.

Principles:
- Separate local, test/preview and production environments and credentials.
- No secrets in Git, reports, frontend bundles or logs.
- One migration authority and reviewed immutable migration history.
- Backups are not accepted until restore is tested.
- Financial records must reconcile with provider evidence.
- Backend instances are stateless; durable state belongs in PostgreSQL.
- Customer answers/PDF content are transient and excluded from logs/analytics.
- Operational targets (RPO/RTO, retention, alert ownership) require owner decisions.

## 2. Environment topology

| Environment | Frontend | API | Database | Provider |
|---|---|---|---|---|
| Local | Vite localhost | FastAPI local | local PostgreSQL or isolated dev Supabase | mock/stub or sandbox |
| Test/preview | isolated preview build | non-production Render service or local CI | separate test Supabase project/schema | sandbox only |
| Production | approved TellThem domain; existing GitHub Pages path if retained | production Render service | production Supabase project | live only after separate owner release |

Requirements:
- Never point local/test frontend at production DB or live payment credentials by default.
- Keep separate API base URLs and secrets for each environment.
- Restrict production DB network/credentials to production service and controlled operator access.
- Do not use production customer/financial data in test fixtures.
- Test data must be synthetic and contain no real recipient names/answers.
- Production CORS allowlist must contain exact approved origins.
- Use TLS for browser/API and API/database connections.
- The actual public domain and environment names are OPEN.

## 3. Secret and configuration lifecycle

Secret values are configured in the hosting secret manager/environment settings and are not committed.

| Secret/config class | Examples | Control |
|---|---|---|
| Database | restricted runtime DATABASE_URL | TLS, least privilege, rotation, never frontend |
| Migration | elevated migration credential | Separate from runtime role; manual/reviewed use |
| Payment | provider API secret, webhook secret | Squad 3 owns; server-only; never logged |
| Referral | HMAC signing key | Strong random key, key ID/rotation plan |
| Order access | token pepper/hash key | Server-only, rotation/recovery plan |
| Temporary content | encryption/KMS key and store credential | Only if transient store approved |
| Public config | API base URL, CORS origin, public checkout key | No secrets; frontend may contain only public values |

Operational controls:
- Restrict who can view/change production secrets.
- Rotate credentials on staff access changes or suspected compromise.
- Prefer separate credentials per environment.
- Never print environment variables during CI/deploy.
- Redact exception/config dumps.
- Ensure Vite variables prefixed VITE_ contain no secrets.
- Record secret reference names and owners, never values, in runbooks.

## 4. Migration strategy

### 4.1 Single migration authority

Proposed: Supabase CLI SQL migrations under supabase/migrations/. This keeps DDL, indexes, RLS and PostgreSQL functions reviewable as SQL. Backend runtime may use SQLAlchemy/asyncpg but must not auto-create or mutate schema.

Do not mix Alembic and Supabase CLI as competing schema authorities without an ADR. Final choice requires Orchestra approval.

### 4.2 Migration workflow

1. Create immutable versioned SQL migration.
2. Review SQL, constraints, lock impact, RLS, indexes and rollback/forward-fix strategy.
3. Apply to isolated development database.
4. Run migration and schema tests.
5. Apply to staging/test database.
6. Run API integration and backup/restore checks.
7. Capture production backup evidence.
8. Obtain explicit owner authorization for production migration.
9. Apply in controlled window using migration credential.
10. Verify schema version, health/readiness, financial invariants and smoke tests.
11. Record migration version, operator, timestamp and result.
12. If a problem occurs, stop writes if necessary and use an approved forward fix or restore plan; do not edit an applied migration.

### 4.3 Safe schema evolution

Use expand/contract:
- Add compatible nullable fields/tables/indexes first.
- Deploy code that reads/writes both forms if needed.
- Backfill only non-sensitive derived metadata and in controlled batches.
- Enforce NOT NULL/checks after verification.
- Remove obsolete columns only in a later approved migration.
- Avoid long blocking table rewrites during pilot.
- Use CONCURRENTLY for suitable large indexes when supported and operationally appropriate.
- Keep migration execution separate from app startup.

No migration has been created or executed as part of architecture work.

## 5. Backup policy proposal

Supabase backup/PITR availability and retention depend on the selected plan and must be verified; do not assume a particular feature exists.

Proposed minimum operational design:
- Confirm platform-managed backup frequency and retention for the selected Supabase plan.
- If native backup/PITR does not meet approved recovery needs, create encrypted logical backups to a separate restricted storage location.
- Back up financial tables and schema in a way that preserves referential integrity.
- Keep backup credentials separate from runtime credentials.
- Encrypt backups at rest and in transit.
- Restrict backup download/restore to named operators.
- Record backup completion/failure metadata; never log backup contents.
- Define retention and deletion policy with owner/legal.
- Take a pre-migration backup before any production schema change.
- Ensure backup storage is in an approved region/location subject to legal/privacy review.

### 5.1 Recovery targets

RPO and RTO are not specified in VISION and must not be invented as achieved guarantees.

Owner/Orchestra must approve:
- RPO (maximum acceptable financial data loss).
- RTO (maximum acceptable restoration time).
- Backup retention period.
- Point-in-time recovery availability and cost.
- Who can initiate a restore.
- Whether customer-facing service is paused during reconciliation.

### 5.2 Restore procedure

1. Declare incident and assign incident commander.
2. Stop or restrict writes if continuing writes could corrupt recovery.
3. Select known-good backup/PITR timestamp.
4. Restore to an isolated database/project first.
5. Verify schema version and referential integrity.
6. Reconcile orders/payments/refunds/commissions/payouts against provider evidence.
7. Check unique constraints and ledger totals.
8. Obtain owner/Orchestra approval before cutover.
9. Rotate credentials if compromise is suspected.
10. Restore service, run health and end-to-end smoke tests.
11. Document data-loss window, reconciliation corrections and incident report.

Never restore over production without an explicit approved procedure and evidence.

### 5.3 Restore-test cadence

Proposed: perform a restore drill before pilot and at an owner-approved recurring cadence. A backup is not "verified" merely because a provider dashboard reports success. Record test date, backup reference, restore duration, validation checklist and issues. Cadence is OPEN.

## 6. Financial reconciliation and recovery

The system must be able to compare:
- Internal order and provider order reference.
- Captured payment and internal paid order.
- Refund/chargeback provider events and internal refund/ledger entries.
- Attributed eligible paid orders and commission rows.
- Payout batch/items and external transfer evidence.

Reconciliation outputs should contain IDs, states and integer-paise totals only; never letter content. Mismatches create an alert/case. Automated corrections are allowed only when provider truth is verified, transition is deterministic and operation is idempotent. Ambiguous cases require manual review and audit.

## 7. Observability architecture

### 7.1 Structured logs

Each request log may include:
- timestamp (UTC)
- severity
- service/environment/version
- request_id / correlation_id
- route template (not raw query/body)
- HTTP status
- latency_ms
- internal order ID only where access-controlled and justified
- sanitized error code
- dependency name and duration

Never log:
- answer payloads, recipient name or letter/PDF text
- raw cookies, attribution tokens or order capabilities
- payment signatures, provider secrets or credentials
- raw webhook body
- bank/payout account details
- full authorization headers
- PDF bytes or temporary-content ciphertext

Disable request-body capture for preview and fulfilment routes in logging/APM.

### 7.2 Metrics

| Metric | Purpose |
|---|---|
| api_requests_total by route/status | Availability and error trends |
| api_request_duration_ms | Latency |
| db_pool_in_use / db_pool_wait_ms | Database pressure |
| db_errors_total | Persistence failures |
| order_create_total / order_create_failures | Checkout reliability |
| payment_verification_total by result | Payment integration health |
| webhook_received / verified / processed / failed | Event pipeline |
| webhook_processing_lag_seconds | Provider event delay |
| paid_unfulfilled_orders | Fulfilment backlog |
| pdf_generation_duration_ms / failures | PDF service health |
| commission_order_mismatch_total | Financial invariant monitoring |
| payout_reconciliation_mismatch_total | Settlement accuracy |
| referral_resolve_total by result | Referral health |
| temp_content_ttl_delete_failures | Privacy lifecycle (only if store approved) |
| rate_limit_rejections | Abuse/load visibility |

Do not use recipient name, answer text, raw token, email or other high-cardinality personal fields as metric labels.

### 7.3 Alerts

Initial alert conditions to tune during non-production testing:
- API unavailable/readiness failing.
- Sustained 5xx increase.
- DB connection exhaustion or repeated transaction failures.
- Payment verification failure spike.
- Webhook signature rejection spike or processing backlog.
- Captured payment without paid order/entitlement.
- Paid order without successful fulfilment after the operational threshold.
- Commission/order mismatch.
- Payout reconciliation mismatch.
- PDF render failure spike or concurrency saturation.
- Temporary-content TTL cleanup failure.
- Backup failure or restore drill failure.

Thresholds, alert destination, business-hours coverage and incident owner are OPEN. Do not claim monitoring is operational before configured and tested.

## 8. Health and runbooks

Required runbooks:
1. API unavailable.
2. Database unavailable/pool exhausted.
3. Payment provider timeout or status unknown.
4. Webhook invalid signature or delivery backlog.
5. Paid but not fulfilled.
6. PDF renderer overload/failure.
7. Duplicate payment/refund reconciliation.
8. Commission mismatch.
9. Payout failed or duplicate allocation risk.
10. Secret rotation/compromise.
11. Backup failure and restore.
12. Temporary-content expiry/deletion failure.

Each runbook includes symptoms, severity, safe first actions, owner, evidence sources, rollback/recovery, customer communication and escalation. Do not include credentials.

## 9. Data lifecycle operations

- Financial records: retain under approved legal/accounting schedule; no cascading deletion.
- Referral click metadata: expire after active 30-day attribution; minimize historical browser-token data.
- Answers/PDF: transient only; TTL/deletion monitored if temporary store approved.
- Logs: metadata-only with approved retention.
- Audit: append-only, restricted access and approved retention.
- Backups: encrypted, restricted and expired under approved retention schedule.
- Test data: synthetic; delete after test environment lifecycle.

## 10. CI and deployment gates

Proposed backend CI:
- Python dependency installation from lockfile.
- Formatting/lint/type checks selected by implementation owner.
- Unit tests.
- API schema/OpenAPI generation check.
- PostgreSQL integration tests against isolated DB.
- Migration apply/rollback or forward-fix validation in disposable environment.
- Secret/dependency scanning.
- Build artifact check.
- No deploy to production from a documentation branch.
- Staging deploy only after owner-authorized implementation phase.
- Production deploy requires release approval and backup evidence.

The current package manifest has no test scripts. Backend CI is not yet present in the inspected package manifest; exact GitHub Actions workflow file was not confirmed in the read-only audit.

## 11. Open operational decisions

1. Production domain and DNS owner.
2. Render plan/region/service sizing and deploy strategy.
3. Supabase plan, region, backup/PITR features and retention.
4. Approved RPO/RTO.
5. Backup storage location and retention.
6. Restore drill cadence and operator.
7. Monitoring/APM/alert provider and incident owner.
8. Database runtime and migration credentials/roles.
9. Production access policy and break-glass procedure.
10. Temporary content store and deletion monitoring.
11. Exact CORS origins and cross-site cookie strategy.
12. Legal/privacy retention schedule.

## 12. Acceptance criteria for BE-008

- Local/test/production separation is specified.
- Secrets and public configuration are distinguished.
- One migration authority and safe migration workflow are documented.
- Backup/restore procedure and restore evidence requirements are specified.
- RPO/RTO and retention remain owner decisions, not invented promises.
- Financial reconciliation is included in recovery.
- Structured logging and metrics exclude letter content and secrets.
- Alerts and runbooks cover payment, fulfilment, database, payout and privacy failures.
- Render/Supabase capabilities are labelled proposed/unverified until confirmed.
