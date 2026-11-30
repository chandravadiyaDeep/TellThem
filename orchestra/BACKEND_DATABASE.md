# SQUAD 1 — BACKEND + DATABASE
**Document ID:** TT-SQUAD-BE-001 · **Version:** 1.0 · **Status:** Assignment / architecture handoff required

## Mission
Design and later implement TellThem's authoritative business engine and persistent financial/operational data layer. Follow `VISION.md` and `orchestra/ORCHESTRA.md`. Current phase is ARCHITECTURE LOCK: design and document only; no application code or migrations.

## Ownership
- Python + FastAPI service and `/api/v1` REST interface.
- Supabase PostgreSQL schema, migrations, constraints, indexes and transaction boundaries.
- Influencer records and referral resolution.
- Order and fulfilment-entitlement records.
- Commission ledger persistence in coordination with Payments.
- Backend letter assembly and PDF generation/delivery design.
- Admin and creator API authorization integration points.
- Data retention, deletion and operational data lifecycle.
- API documentation, error model, idempotency and integration tests.

## Explicit non-ownership
- UI visual design and component styling.
- Razorpay merchant account, provider-specific commercial terms and financial policy.
- Independent security policy approval.
- Changing locked pricing, commission, attribution, pilot or privacy decisions.

## Assigned work packages

### Architecture lock
- BE-001: Inspect repository and document actual current state, including frontend-only jsPDF flow, sessionStorage/localStorage use, routes, deployment and absence/presence of backend/database.
- BE-002: Produce target backend component architecture and deployment topology for FastAPI on proposed Render and Supabase PostgreSQL.
- BE-003: Produce ERD and data dictionary for influencers, referral clicks/attribution, orders, payment attempts/events, fulfilment entitlements, commission ledger, refunds/reversals, payouts and admin audit events. Store no answer text or PDF content in persistent business tables by default.
- BE-004: Define API contract under `/api/v1`: referral resolution, session/letter processing strategy, preview, order creation, payment status/entitlement, PDF fulfilment, creator/admin operations and health endpoints.
- BE-005: Define transaction boundaries, unique constraints, idempotency keys, event deduplication and concurrency handling.
- BE-006: Define referral attribution algorithm implementing last eligible click, 30-day window, same browser/device; specify cookie/token signing, expiry, inactive creator, self-referral and privacy cases with Security.
- BE-007: Define backend PDF generation, preview/full consistency, transient answer handling, streaming/cache policy and paid-order retry/recovery.
- BE-008: Define migration, backup, restore, environment and observability requirements.
- BE-009: Submit test matrix and phased implementation plan.

### Later implementation (blocked until owner approval)
- BE-010: Backend foundation and database migrations.
- BE-011: Referral, order, payment-state and commission persistence interfaces.
- BE-012: PDF/entitlement fulfilment.
- BE-013: Creator/admin endpoints and operational exports.
- BE-014: Integration and recovery tests.

## Required contracts to coordinate
- With UI/UX: request/response schemas, validation, loading/pending/failure states, preview response, PDF delivery response and retry.
- With Payments: canonical order/payment states, provider IDs, verified event contract, refund/reversal handling, commission uniqueness and reconciliation fields.
- With Security: data classification, RLS/service-role boundaries, admin/creator authorization, signed attribution token, log redaction and retention/deletion.
- With Orchestra: architecture decisions, open risks, scope changes and milestones.

## Required handoff contents
1. Current-state repository audit.
2. Component/deployment architecture diagram.
3. ERD + data dictionary.
4. Proposed SQL schema (design only; no migration execution).
5. Endpoint catalogue with methods, paths, auth, request/response, errors and idempotency.
6. Referral algorithm with edge-case table.
7. Order/payment/entitlement state model.
8. PDF generation and transient data lifecycle.
9. RLS/access matrix and security dependencies.
10. Risks, unresolved decisions, test plan and implementation sequence.

## Acceptance criteria
- Every persistent entity has purpose, owner, retention and access rules.
- No persistent customer answer/PDF content by default.
- Order amount is fixed and server-controlled at ₹10.
- One eligible paid order can create at most one commission.
- Duplicate payment events cannot duplicate financial effects.
- Unpaid/refunded orders cannot obtain active full-PDF entitlement.
- Attribution rules exactly match the locked 30-day last eligible click model.
- API contract covers success, validation, unauthorized, not-found, conflict, rate-limit and provider-unavailable states.
- Schema supports auditability without storing sensitive letter content.
- Existing client-side PDF bypass is explicitly addressed in migration plan.

## Risks / open questions
- Existing repo currently has no backend/database; migration and compatibility need a documented plan.
- Cookie consent and browser storage restrictions may affect attribution; Security and owner decision required.
- In-memory processing may be lost on Render restart or concurrent requests; design safe fulfilment retry without permanent content storage.
- Need owner decision on exact support/admin authentication and production domain.
- Need Payments decision on payment status vocabulary and refund lifecycle.
- Need owner/legal review of data retention, privacy disclosures and tax/commission operations.

## Handoff status
**Required:** submit `task-reports/BACKEND_DATABASE_REPORTS.md` with task IDs, status, evidence, blockers, decisions requested and next actions. Do not mark architecture approved or implementation started.
