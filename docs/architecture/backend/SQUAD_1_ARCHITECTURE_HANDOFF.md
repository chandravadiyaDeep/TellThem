# SQUAD 1 — ARCHITECTURE HANDOFF

**Project:** TellThem  
**Squad:** Backend + Database  
**Handoff version:** 1.0  
**Date:** 2026-11-30  
**Branch:** squad/backend-architecture  
**Status:** READY FOR ORCHESTRA REVIEW — pending cross-squad reconciliation  
**Implementation authorization:** NOT GRANTED

## 1. Executive summary

Squad 1 completed its nine assigned architecture tasks, BE-001 through BE-009, using the latest documents read from the repository's main branch. The deliverables are committed to the squad-specific architecture branch for Orchestra review.

The proposed V1 backend is a modular FastAPI monolith with Supabase PostgreSQL as the durable financial/operational source of truth, with the existing React/Vite frontend retained as a static frontend subject to final hosting/domain decisions. Razorpay remains preferred but unverified for merchant readiness; provider-specific verification belongs to Squad 3. Security approval belongs to Squad 4.

No application code, SQL migration, database table, production configuration, live payment or deployment was created or changed.

## 2. Governing documents and authority

Read from main:
- VISION.md
- orchestra/ORCHESTRA.md
- orchestra/BACKEND_DATABASE.md
- task-reports/BACKEND_DATABASE_REPORTS.md
- orchestra/UI_UX.md
- orchestra/PAYMENTS.md
- orchestra/SECURITY.md

Authority remains:
1. Project owner's explicit decisions.
2. VISION.md.
3. orchestra/ORCHESTRA.md and approved ADRs.
4. Squad assignments and approved interface contracts.
5. Implementation details.

All decisions in this handoff are proposals unless VISION already marks them LOCKED.

## 3. Task completion register

| Task ID | Deliverable | Status | Evidence |
|---|---|---|---|
| BE-001 | Current-state repository audit | DONE | BE-001_CURRENT_STATE_AUDIT.md |
| BE-002 | Backend/deployment architecture | DONE | BE-002_BACKEND_ARCHITECTURE.md |
| BE-003 | ERD/data dictionary/schema proposal | DONE | BE-003_DATABASE_SCHEMA.md |
| BE-004 | REST API contract | DONE | BE-004_API_CONTRACT.md |
| BE-005 | Transactions/idempotency/state contract | DONE | BE-005_TRANSACTIONS_AND_STATES.md |
| BE-006 | Referral attribution design | DONE | BE-006_REFERRAL_ATTRIBUTION.md |
| BE-007 | PDF transient processing/delivery | DONE | BE-007_PDF_FULFILMENT_AND_PRIVACY.md |
| BE-008 | Migration/backup/observability | DONE | BE-008_OPERATIONS_BACKUP_AND_OBSERVABILITY.md |
| BE-009 | Tests and implementation plan | DONE | BE-009_TEST_PLAN_AND_IMPLEMENTATION_ROADMAP.md |

DONE means the architecture deliverable is written and reviewed for internal consistency. It does not mean cross-squad acceptance, security sign-off, implementation or production readiness.

## 4. Current-state audit findings

The inspected main-branch application is a browser-only React 19 + Vite product using jsPDF 3.0.1. It has no application backend, database, authentication or payment integration in the inspected package.

Reusable assets:
- Existing homepage/customer flow.
- Recipient type and name entry.
- 70-question romantic prompt bank.
- Seven-question selection and name interpolation.
- Answer editing/navigation.
- Classic, Romantic Blush and Minimal visual themes.
- Responsive CSS and GoatCounter aggregate visit counter.

Critical migration issue:
- downloadPdf() calls jsPDF and saves the complete PDF.
- shareLetter() creates and shares the complete PDF, with download fallback.
- Both paths bypass any future payment gate and must be removed/disabled from the paid journey.
- Existing sessionStorage stores answer data only for the tab/session; it is insufficient alone for reliable paid retry after tab closure.

The exact GitHub Actions workflow filename was not established through the available file-read tooling; no guessed path is presented as evidence.

## 5. Proposed backend architecture

### 5.1 Topology

- Frontend: existing React/Vite static frontend on GitHub Pages (existing; domain/hosting can change only by approved ADR).
- Backend: FastAPI modular monolith on Render (proposed, not verified provisioned).
- Database: Supabase PostgreSQL (proposed, plan/region/backup capability unverified).
- Payment: Razorpay preferred, subject to merchant onboarding and Squad 3 readiness.
- PDF: server-side renderer behind a dedicated service boundary.
- Optional transient content store: encrypted TTL store only if Security/owner approve.

### 5.2 Modules

- referrals
- letters/preview
- orders
- payment event application
- fulfilment entitlements
- PDF rendering/streaming
- affiliates/creator reporting
- commissions and append-only ledger
- payouts
- admin/audit
- common validation, idempotency, authorization, logging and error handling

A modular monolith is recommended because the V1 purchase, entitlement and commission flows require transactional coordination. Microservices are not justified for the pilot.

## 6. Proposed data model

Eight VISION core entities remain:
- affiliates
- referral_attributions
- orders
- payments
- commissions
- payouts
- webhook_events
- admin_audit_logs

Supporting tables proposed for explicit review:
- fulfilment_entitlements
- commission_ledger_entries
- payout_items
- refunds

Key invariants:
- Amounts are integer paise; V1 price is 1000 paise INR.
- Commission is 350 paise (35% gross) for one eligible order.
- UUID internal identifiers; UTC TIMESTAMPTZ.
- UNIQUE(order_id) on commissions.
- UNIQUE(provider, provider_event_id) on webhook events.
- Unique provider payment IDs where present.
- One entitlement per order.
- Payout allocations use reserved/settled/released history with at most one active allocation per commission.
- Financial history is preserved with compensating entries.
- Customer answers and PDF bytes are not stored in persistent business tables by default.

RLS must be enabled on exposed tables. Runtime DB role, service-role bypass implications, creator/admin identity mapping and final policies require Squad 4 approval. No direct browser financial-table access is proposed.

## 7. API contract

Proposed API base: /api/v1.

The endpoint catalogue includes:
- GET health/live and health/ready.
- POST referrals/resolve.
- POST letters/preview.
- POST orders.
- GET orders/{public_id}/status.
- POST payments/verify (joint; Squad 3 verifies provider evidence).
- POST webhooks/razorpay (Squad 3 verifies raw signature; Squad 1 applies normalized event).
- POST orders/{public_id}/fulfilment.
- GET creator/me, creator commissions and payouts.
- Admin affiliate, order, commission and payout endpoints.

Client never sets authoritative price, currency, affiliate ID, commission or payment state. Anonymous order access requires a high-entropy capability; public order ID is not authorization. Exact cookie/header transport is OPEN due GitHub Pages/Render cross-site constraints.

## 8. Business and transaction model

- Order, payment attempt, entitlement, commission, payout and webhook event are separate state aggregates.
- Payment capture is distinct from authorization.
- Squad 3 verifies signatures/provider status outside the DB transaction.
- Squad 1 applies trusted normalized events in a short PostgreSQL transaction.
- Payment/order/entitlement/commission/ledger/webhook processing effects commit atomically.
- Provider event/payment IDs, idempotency keys, unique order commission and unique entitlement prevent duplicate effects.
- Out-of-order events cannot downgrade a confirmed capture.
- Refund/chargeback operations use compensating ledger history.
- Post-payout reversals preserve the original paid evidence and create recovery entries.
- Partial refund formula and dispute/entitlement effects are OPEN for Payments/owner decision.

## 9. Referral contract

- Unique creator slug in referral URL.
- Server resolves active affiliate.
- Last eligible click wins within 30 days on same browser/device.
- Signed random browser token; raw token is never stored.
- Attribution is snapshotted at order creation and cannot be changed by later clicks.
- No cross-device attribution and no invasive fingerprinting.
- Prefer a same-site custom domain for reliable HttpOnly cookie behaviour; production domain is OPEN.
- Affiliate active-state timing and self-referral detection limits require owner/Security decision.

## 10. PDF fulfilment and privacy

- Full PDF only after verified captured payment and active entitlement.
- Preview boundary is not locked; first two Q&A pairs is only a proposal in VISION/UI discussion.
- One canonical, versioned letter composition ruleset must drive preview and PDF.
- Remove client-side jsPDF full-PDF download/share bypass.
- Stream backend-generated PDF with Cache-Control no-store and safe filename.
- Keep answer/PDF content out of financial DB, logs, analytics and affiliate/admin views.
- Paid entitlement persists and is not consumed by a download.
- Recommend browser-local IndexedDB draft plus encrypted server-side temporary content store with proposed 24-hour TTL to support recovery; this requires Security/owner approval.
- If browser data is cleared before first fulfilment payload reaches the backend, the original answers cannot be reconstructed without resubmission. This limitation must be disclosed.

## 11. Operations, migration and observability

- Proposed single migration authority: Supabase CLI SQL migrations; no competing Alembic authority without ADR.
- Runtime app must not auto-create schema.
- Separate local/test/production environments and credentials.
- Render backend instances are stateless.
- Backup/PITR capability depends on the selected Supabase plan and must be verified.
- Restore procedure includes isolated restore, integrity checks and provider reconciliation.
- RPO/RTO, backup retention, restore cadence, alert provider and incident owner are OPEN.
- Structured redacted logs and metrics must exclude answer content, tokens, signatures and credentials.
- Runbooks cover API/DB outage, payment/webhook failures, paid-but-not-fulfilled, PDF, commissions, payouts, backups and secret rotation.

## 12. Cross-squad dependencies

### Squad 2 — UI/UX
- Confirm preview boundary and whether full-letter editing remains.
- Confirm exact payload/question-bank version and answer limits.
- Implement browser-local draft recovery and status/pending/retry states.
- Remove client-side full-PDF download/share bypass.
- Agree PDF streaming and order-capability transport.

### Squad 3 — Payments
- Confirm order creation adapter and provider order idempotency.
- Confirm canonical payment states and captured-payment definition.
- Define typed verified payment event and raw webhook verification boundary.
- Confirm event allowlist, duplicate/out-of-order handling and reconciliation.
- Define full/partial refund, chargeback and commission reversal semantics.

### Squad 4 — Security
- Approve RLS/runtime DB role and service-role handling.
- Approve admin/creator identity and authorization.
- Review signed referral token, cookie, CORS/CSRF and order capability.
- Review IndexedDB and encrypted TTL content store, key management and deletion.
- Review no-content logging, retention, PDF cache and rate limits.

### Orchestra/owner
- Approve preview boundary and letter editing.
- Confirm production domain and hosting.
- Decide commission hold, payout threshold/schedule and payout execution.
- Decide affiliate suspension timing and self-referral policy.
- Approve temporary content TTL and retention with Security/legal.
- Set RPO/RTO, backup retention, support and incident ownership.
- Obtain legal/accounting review for privacy, refunds, affiliate disclosure and tax.

## 13. Risks and blockers

| Risk / blocker | Severity | Owner |
|---|---|---|
| Existing client-side complete PDF bypass | Critical product/security gap | UI/UX + Security + Backend |
| Cross-site cookie restrictions on GitHub Pages/Render origins | High | Orchestra/owner + Security |
| Temporary content store required for reliable retry | High | Security + owner |
| Payment event and refund vocabulary not reconciled | High | Squad 3 + Backend |
| RLS/service-role runtime model not approved | Critical | Squad 4 |
| Partial refund/post-payout recovery policy unresolved | High | Payments + owner/legal |
| Admin identity provider not selected | High | Security + owner |
| Supabase backup/PITR plan unknown | High | Owner/Orchestra |
| Exact GitHub Actions workflow file unverified | Medium | Repository inspection follow-up |
| Preview boundary and full-letter editor undecided | Medium | UI/UX + owner |

## 14. Owner/Orchestra decision register

1. Approve modular monolith and proposed Render/Supabase topology.
2. Approve core schema plus supporting tables.
3. Approve Supabase CLI as migration authority.
4. Decide canonical product/database term: creator vs affiliate/influencer.
5. Approve order capability transport and production domain.
6. Decide preview boundary and editable letter behaviour.
7. Approve or reject encrypted temporary content store and TTL.
8. Decide entitlement lifetime and retry window.
9. Decide partial refund commission calculation and chargeback recovery.
10. Decide commission hold (7 days is proposed), minimum payout (₹100 proposed), monthly payout (proposed), and transfer method.
11. Decide affiliate suspension treatment and self-referral policy.
12. Confirm admin identity/RBAC with Security.
13. Confirm data retention, backup retention, RPO/RTO and restore cadence.
14. Confirm monitoring and incident owner.
15. Obtain legal/accounting review for privacy, consumer, tax and affiliate operations.

## 15. Implementation sequence after explicit authorization

| Stage | Squad 1 task | Output |
|---|---|---|
| Technical foundation | BE-010 | FastAPI foundation, DB connection, migrations, health, logging, CI |
| Core persistence | BE-011 | Affiliate/referral/order/payment-state/commission persistence |
| Paid fulfilment | BE-012 | Canonical composer, entitlement, PDF stream and recovery |
| Operations | BE-013 | Creator/admin APIs, payout records, audit and reconciliation exports |
| Integration | BE-014 | Full DB/API/E2E/concurrency/replay/refund/recovery tests |

No task in this implementation sequence has started.

## 16. Acceptance and recommendation

Squad 1 confirms:
- BE-001 through BE-009 architecture deliverables are present in this branch.
- The report file has been updated with task-by-task status and evidence.
- The branch is separate from main.
- No application code, migrations, database tables, production configuration, live payment or deployment was changed.
- Cross-squad decisions and unresolved risks are visible.

**Recommendation:** READY FOR ORCHESTRA REVIEW. Do not begin implementation until Orchestra reconciles all four squad submissions, approves shared interfaces, and the project owner explicitly authorizes the next phase.
