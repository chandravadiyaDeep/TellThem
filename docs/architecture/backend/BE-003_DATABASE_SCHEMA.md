# BE-003 — ERD, Data Dictionary and PostgreSQL Schema Proposal

**Squad:** Backend + Database  
**Status:** PROPOSED — schema design only; no migrations executed  
**Date:** 2026-11-30  
**Database direction:** Supabase PostgreSQL  
**Currency:** INR; integer paise  
**Time:** TIMESTAMPTZ stored/handled in UTC  
**Identifiers:** UUID internal primary keys

## 1. Design principles

1. PostgreSQL is the durable source of truth for financial and operational records.
2. Customer answers and PDF bytes are not stored in persistent business tables by default.
3. Use integer paise; do not use floating-point types for money.
4. Preserve immutable financial history and use compensating entries for reversals.
5. Enforce idempotency and one-commission-per-order with database uniqueness, not application checks alone.
6. Provider payloads are untrusted until Squad 3 verifies them.
7. Browser-supplied affiliate IDs, amount, currency and payment status are never authoritative.
8. Every persistent entity needs an owner, purpose, retention rule and access policy.
9. Do not store bank account credentials or payment instrument data in the application schema.
10. Exact payout, hold, retention and admin identity policies remain OPEN unless approved by the owner.

## 2. ER diagram

    erDiagram
      AFFILIATES ||--o{ REFERRAL_ATTRIBUTIONS : receives
      AFFILIATES ||--o{ ORDERS : attributed_to
      REFERRAL_ATTRIBUTIONS ||--o{ ORDERS : snapshots
      ORDERS ||--o{ PAYMENTS : attempts
      ORDERS ||--o| FULFILMENT_ENTITLEMENTS : unlocks
      ORDERS ||--o| COMMISSIONS : earns
      PAYMENTS ||--o{ WEBHOOK_EVENTS : evidenced_by
      PAYMENTS ||--o{ REFUNDS : refunded_by
      AFFILIATES ||--o{ COMMISSIONS : earns
      COMMISSIONS ||--o{ COMMISSION_LEDGER_ENTRIES : journals
      AFFILIATES ||--o{ PAYOUTS : receives
      PAYOUTS ||--o{ PAYOUT_ITEMS : contains
      COMMISSIONS ||--o| PAYOUT_ITEMS : allocated_once
      ADMIN_AUDIT_LOGS }o--|| AFFILIATES : optionally_targets

      AFFILIATES {
        uuid id PK
        text referral_slug UK
        text status
        text display_name
        text contact_email
        timestamptz created_at
      }
      REFERRAL_ATTRIBUTIONS {
        uuid id PK
        uuid affiliate_id FK
        text browser_token_hash
        timestamptz clicked_at
        timestamptz expires_at
        boolean is_current
      }
      ORDERS {
        uuid id PK
        text public_id UK
        uuid attribution_id FK
        uuid affiliate_id FK
        integer amount_paise
        text status
        text idempotency_key UK
        text access_token_hash
      }
      PAYMENTS {
        uuid id PK
        uuid order_id FK
        text provider
        text provider_order_id
        text provider_payment_id UK
        integer amount_paise
        text status
      }
      FULFILMENT_ENTITLEMENTS {
        uuid id PK
        uuid order_id FK_UK
        uuid payment_id FK
        text status
        timestamptz granted_at
        timestamptz expires_at
      }
      COMMISSIONS {
        uuid id PK
        uuid order_id FK_UK
        uuid affiliate_id FK
        integer rate_basis_points
        integer amount_paise
        text status
      }
      COMMISSION_LEDGER_ENTRIES {
        uuid id PK
        uuid commission_id FK
        bigint amount_delta_paise
        text entry_type
        text idempotency_key UK
      }
      REFUNDS {
        uuid id PK
        uuid payment_id FK
        text provider_refund_id UK
        integer amount_paise
        text status
      }
      PAYOUTS {
        uuid id PK
        uuid affiliate_id FK
        bigint amount_paise
        text status
        date period_start
        date period_end
      }
      PAYOUT_ITEMS {
        uuid id PK
        uuid payout_id FK
        uuid commission_id FK_UK
        integer amount_paise
      }
      WEBHOOK_EVENTS {
        uuid id PK
        text provider
        text provider_event_id
        text processing_status
        text payload_sha256
      }
      ADMIN_AUDIT_LOGS {
        uuid id PK
        uuid actor_id
        text action
        text entity_type
        uuid entity_id
        timestamptz created_at
      }

## 3. Core tables and data dictionary

### 3.1 affiliates

Purpose: creator/influencer programme identity and referral eligibility.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK, generated server-side |
| referral_slug | VARCHAR(64) | NOT NULL, UNIQUE, normalized lowercase slug |
| display_name | VARCHAR(120) | NOT NULL |
| contact_email | VARCHAR(254) | Required for operational contact; uniqueness policy OPEN |
| status | TEXT | CHECK: pending, active, paused, suspended, rejected |
| auth_user_id | UUID | Nullable unique link to approved auth identity; provider/schema dependency OPEN |
| created_at, updated_at | TIMESTAMPTZ | UTC, server-managed |
| activated_at | TIMESTAMPTZ | Nullable |
| suspended_at | TIMESTAMPTZ | Nullable |

Do not store bank credentials in this table. Creator display/contact data is personal data and must have restricted access. Use one consistent product term in UI ("creator" or "influencer"); database name affiliates follows VISION's core table list.

### 3.2 referral_attributions

Purpose: append-only eligible click history and last-click state for the same browser/device.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| affiliate_id | UUID | FK affiliates.id, NOT NULL |
| browser_token_hash | CHAR(64) | SHA-256/HMAC hash only; never raw token |
| clicked_at | TIMESTAMPTZ | UTC server time |
| expires_at | TIMESTAMPTZ | clicked_at + 30 days |
| is_current | BOOLEAN | Current eligible attribution for this token |
| eligibility_status | TEXT | eligible, expired, superseded, invalidated |
| source | TEXT | Optional allowlisted source metadata; no arbitrary tracking payload |
| created_at | TIMESTAMPTZ | UTC |

Indexes:
- (browser_token_hash, clicked_at DESC)
- (affiliate_id, clicked_at DESC)
- Partial unique index on browser_token_hash WHERE is_current = TRUE (one current attribution per browser token).

A new eligible click supersedes the previous current row and inserts a new row in one transaction. Use a transaction-level lock/advisory lock keyed by token hash plus the partial unique index to handle concurrent clicks. Never update an order's attribution after order creation.

### 3.3 orders

Purpose: immutable price and attribution snapshot, lifecycle and fulfilment anchor.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| public_id | VARCHAR(32) | Unique opaque public identifier |
| attribution_id | UUID | Nullable FK referral_attributions.id |
| affiliate_id | UUID | Nullable FK affiliates.id; snapshot for reporting/financial trace |
| amount_paise | INTEGER | CHECK = 1000 for V1 |
| currency | CHAR(3) | CHECK = 'INR' |
| status | TEXT | Constrained canonical order state; final vocabulary aligned with Payments |
| idempotency_key | VARCHAR(128) | Unique; scoped semantics documented in API contract |
| request_fingerprint | CHAR(64) | Detect same key with conflicting request |
| access_token_hash | CHAR(64) | Hash of random order capability; no raw token |
| created_at, updated_at | TIMESTAMPTZ | UTC |
| paid_at | TIMESTAMPTZ | Nullable |
| refunded_at | TIMESTAMPTZ | Nullable |
| expires_at | TIMESTAMPTZ | Checkout expiry; policy/provider-dependent |

The affiliate_id snapshot must match the affiliate on the referenced attribution. Enforce through service transaction and, if useful, a database trigger/checking function. If no valid attribution exists, both are NULL. Price is assigned by backend code and reinforced by a DB CHECK.

### 3.4 payments

Purpose: one row per provider payment attempt, not one row per order.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| order_id | UUID | FK orders.id |
| provider | TEXT | V1 allowlist: razorpay |
| provider_order_id | VARCHAR(128) | Provider order reference |
| provider_payment_id | VARCHAR(128) | Nullable; UNIQUE when present |
| amount_paise | INTEGER | Must match order amount |
| currency | CHAR(3) | INR |
| status | TEXT | Canonical payment attempt state; Squad 3 mapping required |
| verified_at | TIMESTAMPTZ | Nullable |
| captured_at | TIMESTAMPTZ | Nullable |
| created_at, updated_at | TIMESTAMPTZ | UTC |
| provider_metadata | JSONB | Allowlisted non-sensitive IDs/status only; never credentials or raw signature |

Indexes: (order_id, created_at DESC), unique partial index on provider + provider_payment_id, index on provider_order_id. A payment capture is not inferred from a frontend callback.

### 3.5 fulfilment_entitlements

Purpose: durable proof that an order is permitted to request the full PDF.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| order_id | UUID | UNIQUE FK orders.id; at most one current entitlement record |
| payment_id | UUID | FK payments.id, verified captured payment source |
| status | TEXT | pending, active, revoked, expired |
| granted_at | TIMESTAMPTZ | UTC |
| revoked_at | TIMESTAMPTZ | Nullable |
| revoke_reason | TEXT | Allowlisted reason code |
| expires_at | TIMESTAMPTZ | OPEN policy; do not invent retention |

Entitlement is granted only after trusted captured-payment evidence. Full refund/chargeback policy can revoke or suspend it according to Payments/owner rules. Partial refund treatment is OPEN. Entitlement is not single-use: VISION requires paid recovery/retry.

### 3.6 commissions

Purpose: one commission aggregate per eligible order.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| order_id | UUID | UNIQUE FK orders.id |
| affiliate_id | UUID | FK affiliates.id |
| gross_amount_paise | INTEGER | 1000 |
| rate_basis_points | INTEGER | 3500 |
| commission_amount_paise | INTEGER | 350 |
| currency | CHAR(3) | INR |
| status | TEXT | pending, approved, reversed, paid |
| created_at, updated_at | TIMESTAMPTZ | UTC |
| approved_at, paid_at, reversed_at | TIMESTAMPTZ | Nullable |

Unique order_id is mandatory. A commission is created only for a verified captured order with an eligible, snapshotted affiliate attribution. The 7-day hold is PROPOSED in VISION and is not a schema-enforced business rule until owner approval.

### 3.7 commission_ledger_entries (supporting table proposed)

Purpose: append-only financial history, including post-payout compensating adjustments.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| commission_id | UUID | FK commissions.id |
| affiliate_id | UUID | FK affiliates.id for efficient statement queries |
| order_id | UUID | FK orders.id |
| entry_type | TEXT | Allowlisted earning, approval, payout reservation/settlement, refund reversal, chargeback recovery, manual adjustment |
| amount_delta_paise | BIGINT | Signed; positive or negative financial effect |
| currency | CHAR(3) | INR |
| idempotency_key | VARCHAR(160) | UNIQUE |
| reference_type | TEXT | payment/refund/payout/admin |
| reference_id | UUID | Nullable |
| reason_code | TEXT | Required for manual/reversal entries |
| created_at | TIMESTAMPTZ | UTC |

Ledger rows are insert-only for application roles. Corrections are compensating entries; do not edit/delete past financial entries. Status changes in commissions are operational projections, not a substitute for ledger history.

### 3.8 payouts

Purpose: affiliate settlement batch and external transfer evidence.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| affiliate_id | UUID | FK affiliates.id |
| payout_reference | VARCHAR(64) | UNIQUE internal reference |
| period_start, period_end | DATE | Valid ordered range |
| amount_paise | BIGINT | Positive; sum of payout items |
| status | TEXT | draft, approved, processing, paid, failed, cancelled |
| provider_reference | VARCHAR(128) | External bank/transfer reference; nullable |
| initiated_at, completed_at | TIMESTAMPTZ | UTC nullable |
| created_by | UUID | Admin actor reference; auth FK depends on chosen identity provider |
| failure_code | TEXT | Sanitized |
| created_at, updated_at | TIMESTAMPTZ | UTC |

A payout record is not evidence of successful transfer until verified external reference and completion evidence are recorded. Minimum ₹100 and monthly schedule are PROPOSED, not locked.

### 3.9 payout_items (supporting table proposed)

Purpose: immutable mapping of whole commissions included in one payout.

| Column | Type |
|---|---|
| id | UUID, PK |
| payout_id | UUID, FK payouts.id |
| commission_id | UUID, FK commissions.id |
| amount_paise | INTEGER |
| allocation_state | TEXT | reserved, settled, released |
| created_at | TIMESTAMPTZ |

V1 proposal: a commission is paid in one batch only; partial commission allocation is deferred unless approved. Keep allocation rows as history with allocation_state reserved, settled or released. Add a partial unique index on commission_id WHERE allocation_state IN ('reserved','settled') so a commission has at most one active allocation while a failed/released allocation can be retried in a new batch. Failed payout handling releases/reconciles the allocation transactionally without deleting its audit history.

### 3.10 webhook_events

Purpose: durable event receipt/deduplication and processing status.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| provider | TEXT | razorpay |
| provider_event_id | VARCHAR(160) | UNIQUE with provider |
| event_type | VARCHAR(100) | Provider event allowlist |
| payload_sha256 | CHAR(64) | Hash of raw request body |
| signature_verified_at | TIMESTAMPTZ | Set only by trusted Squad 3 verification path |
| processing_status | TEXT | received, verified, processing, processed, ignored, failed |
| received_at, processed_at | TIMESTAMPTZ | UTC |
| attempt_count | INTEGER | Non-negative |
| last_error_code | TEXT | Sanitized, no secrets/payload |
| payment_id | UUID | Nullable FK payments.id |

Do not store unrestricted raw webhook bodies by default. Signature verification must use the original raw bytes before JSON normalization. Provider/event uniqueness must be enforced in the database.

### 3.11 refunds (supporting table proposed)

Purpose: preserve provider refund references and support full/partial refund reconciliation.

| Column | Type | Constraints / meaning |
|---|---|---|
| id | UUID | PK |
| payment_id | UUID | FK payments.id |
| provider_refund_id | VARCHAR(128) | UNIQUE per provider when available |
| amount_paise | INTEGER | Positive |
| status | TEXT | created, pending, processed, failed |
| reason_code | TEXT | Allowlisted |
| created_at, processed_at | TIMESTAMPTZ | UTC |

Sum of processed refunds must never exceed captured amount. Exact partial-refund commission reversal formula requires Payments and owner decision.

### 3.12 admin_audit_logs

Purpose: immutable audit trail for privileged and sensitive financial operations.

| Column | Type |
|---|---|---|
| id | UUID, PK |
| actor_id | UUID, authenticated admin identity; provider FK OPEN |
| action | VARCHAR(100), allowlisted |
| entity_type | VARCHAR(50) |
| entity_id | UUID |
| reason | TEXT, required for overrides/manual adjustments |
| before_snapshot, after_snapshot | JSONB, redacted allowlisted fields only |
| request_id | UUID, correlation |
| created_at | TIMESTAMPTZ, UTC |

Never place customer answers, PDF text, access tokens, signatures, bank details or secrets in audit snapshots. Application roles may insert but must not update/delete audit records.

## 4. SQL-level invariant proposal

The following is a design excerpt, not an executable migration:

    -- V1 order amount is fixed at ₹10 = 1,000 paise.
    CHECK (amount_paise = 1000);
    CHECK (currency = 'INR');

    -- Exactly one commission aggregate per order.
    UNIQUE (order_id);

    -- Provider event is applied once.
    UNIQUE (provider, provider_event_id);

    -- One provider payment identifier maps to one payment attempt.
    CREATE UNIQUE INDEX uq_provider_payment
    ON payments(provider, provider_payment_id)
    WHERE provider_payment_id IS NOT NULL;

    -- At most one active referral attribution per browser token.
    CREATE UNIQUE INDEX uq_current_browser_attribution
    ON referral_attributions(browser_token_hash)
    WHERE is_current = TRUE;

    -- One entitlement aggregate per order.
    UNIQUE (order_id);

    -- A commission cannot be allocated into two payout batches in V1.
    UNIQUE (commission_id);

    -- Payout amount is positive; date range must be valid.
    CHECK (amount_paise > 0);
    CHECK (period_end >= period_start);

Additional database enforcement:
- Positive amount checks for payment attempts/refunds/commission principal.
- Refund aggregate cannot exceed captured amount (enforced in a locked transaction; cross-row CHECK is not sufficient).
- Commission amount equals integer basis-point calculation; use a deterministic SQL function or service plus a CHECK where practical.
- Payout amount equals the sum of payout_items at batch finalization; enforce in the transaction and optionally a deferred constraint trigger.
- Foreign keys use RESTRICT for financial history rather than cascading deletion.
- Use ON DELETE RESTRICT for financial records; deletion/anonymization policy must preserve accounting evidence.
- Never cascade-delete orders, payments, commissions, payouts or audit events.

## 5. Index plan

| Table | Index |
|---|---|
| affiliates | UNIQUE referral_slug; status |
| referral_attributions | browser_token_hash + clicked_at DESC; affiliate_id + clicked_at DESC; partial unique current-token index; expires_at |
| orders | UNIQUE public_id; UNIQUE idempotency_key (or scoped unique); status + created_at; attribution_id; affiliate_id + created_at |
| payments | order_id + created_at DESC; provider_order_id; unique provider/payment ID |
| fulfilment_entitlements | UNIQUE order_id; status + expires_at |
| commissions | UNIQUE order_id; affiliate_id + status + created_at |
| commission_ledger_entries | commission_id + created_at; affiliate_id + created_at; UNIQUE idempotency_key |
| refunds | UNIQUE provider_refund_id; payment_id + created_at |
| payouts | UNIQUE payout_reference; affiliate_id + status + period_start |
| payout_items | payout_id; partial unique active allocation on commission_id WHERE allocation_state IN ('reserved','settled') |
| webhook_events | UNIQUE provider/event ID; processing_status + received_at; payment_id |
| admin_audit_logs | actor_id + created_at; entity_type + entity_id + created_at |

## 6. Ownership, access and retention matrix

| Entity | Business owner | Access | Retention direction |
|---|---|---|---|
| affiliates | Backend | Admin; affiliate's own profile via API | Account lifecycle + legal/accounting needs |
| referral_attributions | Backend | Backend only; admin restricted | Active 30-day window; historical retention minimized and owner/legal review |
| orders | Backend | Backend; customer status via capability; admin | Financial/legal retention |
| payments | Payments fields / Backend persistence | Backend; restricted admin | Financial/legal retention |
| fulfilment_entitlements | Backend | Backend; customer capability check | Retain entitlement state with order; access token hashes minimized |
| commissions | Backend + Payments rules | Backend; own affiliate summary; admin | Financial/legal retention |
| commission ledger | Backend + Payments | Backend; restricted admin | Immutable financial retention |
| payouts/items | Backend + Payments operations | Admin; affiliate own payout summary | Financial/legal retention |
| webhook_events | Payments verification / Backend processing | Backend only; restricted admin | Operational/audit period approved by owner |
| refunds | Payments events / Backend ledger | Backend; restricted admin | Financial/legal retention |
| admin_audit_logs | Backend + Security requirements | Security/admin only | Approved audit retention |

Exact retention durations are OPEN for Security/legal/owner review. Do not invent a statutory period.

## 7. RLS and database access requirements

- Enable RLS on every table exposed through Supabase APIs.
- Revoke anonymous/authenticated direct table privileges unless explicitly required and reviewed.
- No browser receives a service-role key or direct financial-table write permission.
- Creator data access must be scoped by authenticated identity on the server; never accept affiliate_id from a request as proof of ownership.
- Admin access must use a server-verified role/claim and audit sensitive operations.
- Backend DB role must have least privilege; separate migration owner from runtime application role.
- Prefer a restricted PostgreSQL runtime role with only required table/function grants.
- If Supabase service_role is used, document that it bypasses RLS; API authorization then becomes the primary boundary and Security must explicitly approve this residual risk.
- RLS policies, auth identity mapping and service-role decision are owned/reviewed by Squad 4.
- Financial ledger and audit tables should deny UPDATE/DELETE to runtime application roles; use narrowly scoped stored procedures or insert-only grants where feasible.

## 8. Migration strategy (design only)

- Keep versioned SQL migrations under the approved repository migration directory (proposed: supabase/migrations/).
- Use one migration authority; do not mix Supabase CLI migrations and Alembic against the same schema without an explicit ADR.
- Proposed V1 choice: Supabase CLI SQL migrations because the database is Supabase PostgreSQL and SQL/RLS/index definitions need review as first-class artifacts. Backend runtime can use SQLAlchemy/asyncpg without owning schema migrations.
- Migration filenames use timestamp/version prefix and immutable contents.
- Apply additive expand/contract changes: add nullable columns/tables/indexes, deploy compatible application, backfill if needed, then enforce NOT NULL/drop obsolete structures in a later reviewed migration.
- Production migrations require backup evidence, review, a maintenance/rollback plan and explicit owner authorization.
- Do not use automatic schema creation at application startup.
- Do not edit already-applied migration files; add a corrective migration.
- Detect schema drift in CI or release checks.
- Restore to an isolated environment before relying on a backup.

No migration files were created or executed during this architecture task.

## 9. Open decisions for Orchestra

1. Approve affiliates as canonical table name while product UI may say creator/influencer.
2. Approve supporting tables: fulfilment_entitlements, commission_ledger_entries, payout_items, refunds.
3. Confirm whether separate refund rows are required by Payments or provider event ledger is sufficient.
4. Confirm admin identity provider and FK strategy.
5. Confirm runtime DB role and RLS execution model with Security.
6. Confirm whether payout allocation is whole-commission-only in V1.
7. Confirm retention periods with Security/legal review.
8. Confirm Supabase CLI as sole migration authority.
9. Confirm final payment/provider state enums with Squad 3.

## 10. Acceptance criteria for BE-003

- ERD covers affiliate/referral/order/payment/entitlement/commission/ledger/refund/payout/webhook/audit relationships.
- Each persistent entity has purpose, owner, access and retention direction.
- Money uses integer paise and INR.
- UUID internal identifiers and UTC timestamps are specified.
- Unique constraints prevent duplicate provider events, payments, commissions and payout allocations.
- Compensating financial history is supported.
- Customer answer text and PDF bytes are excluded from persistent business tables.
- RLS and least-privilege requirements are explicit and delegated for Security approval.
- Migration strategy is documented without creating or applying migrations.


### BE-005 refinement — payout allocation retry history

The initial draft's unconditional UNIQUE(commission_id) on payout_items would prevent a released commission from being allocated to a later retry batch. The approved proposal for Orchestra review is instead:
- Keep each allocation attempt as a history row.
- allocation_state is reserved, settled or released.
- Enforce one active allocation with a partial unique index on commission_id WHERE allocation_state IN ('reserved','settled').
- A failed transfer transitions its allocation to released only after reconciliation; a new batch may then create a new allocation row.
- Settled allocations remain immutable and cannot be reallocated.
