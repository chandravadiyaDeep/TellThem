# TellThem V1 — Integrated Architecture Baseline
**Document ID:** TT-ARCH-INTEGRATED-001  
**Version:** 1.0  
**Date:** 2026-11-30  
**Status:** ORCHESTRA-ACCEPTED DESIGN BASELINE — owner decisions listed in §12 remain OPEN  
**Authority:** VISION.md and explicit owner decisions prevail. This document reconciles the four squad architecture handoffs; it does not override locked business rules.

## 1. Purpose and approval boundary

This is the Orchestra's integrated design baseline after reviewing and merging the four documentation-only squad handoffs. It is the reference contract for the next design/implementation planning stage.

**Accepted source handoffs**
- Backend + Database: PR #5 — BE-001..BE-009.
- Payments: PR #2 — PAY-001..PAY-010.
- Security: PR #3 — SEC-001..SEC-010.
- UI/UX: PR #4 — UI-001..UI-009.

All four PRs were merged to `main` as documentation-only changes. GitHub does not permit the connected PR author to submit a formal APPROVE review on their own PR; Orchestra recorded review comments and exercised the owner's delegated authority to merge the reviewed documentation. The merge is acceptance of the architecture deliverables as proposals and baseline—not a claim that every open product/operational decision is settled.

**Not authorized:** application implementation, database migrations, live Razorpay credentials/transactions, production configuration, production deployment or public launch. Each requires the applicable explicit owner gate.

## 2. Locked product and commercial invariants

| Invariant | Canonical value |
|---|---|
| Customer journey | One visitor creates one personalised romantic letter |
| Recipient | Select recipient type and enter recipient name |
| Questions | Exactly seven selected romantic questions |
| Preview | Free partial preview; exact boundary remains OPEN |
| Purchase | One complete downloadable PDF for ₹10 |
| Currency / amount | INR / 1,000 paise |
| Creator commission | 35% of gross selling price = 350 paise per eligible order |
| TellThem gross remainder | 650 paise before gateway fees, taxes, refunds and operating costs; not net profit |
| Attribution | Last eligible click, 30 days, same browser/device |
| Customer account | Not required in V1 |
| Content retention | Answers and PDF are not permanently stored by default |
| Payment provider | Razorpay preferred; merchant readiness not verified |

No squad or implementation may accept price, currency, commission rate, payment status, affiliate ID or entitlement from an untrusted browser as authoritative.

## 3. Target topology and trust boundaries

- Frontend: existing React 19 + Vite static app; GitHub Pages is the current hosting baseline, subject to final domain decision.
- Backend: FastAPI modular monolith; proposed Render hosting, not yet provisioned/verified.
- Database: Supabase PostgreSQL as the durable financial/operational source of truth; plan, region, backup and RLS implementation remain to be verified.
- Payment provider: Razorpay Standard Checkout preferred, subject to merchant readiness.
- PDF: backend-side renderer; transient in-memory/controlled temporary processing only.
- Browser: untrusted presentation and input environment.
- Provider webhooks: authenticated by raw-body signature verification; browser CORS is not webhook authentication.

Use a modular monolith for V1. Do not split into microservices for the pilot without an approved ADR.

## 4. Canonical internal API contract

All TellThem-owned endpoints use the single prefix **`/api/v1`**. Any shorthand in squad diagrams is notation only and must be expanded to the canonical path in code/docs.

| Method | Canonical path | Owner | Purpose / authority |
|---|---|---|---|
| GET | `/api/v1/health/live` | Backend | Process liveness |
| GET | `/api/v1/health/ready` | Backend | Dependency readiness |
| POST | `/api/v1/referrals/resolve` | Backend | Validate referral slug and set approved browser attribution capability |
| POST | `/api/v1/letters/preview` | Backend + UI | Validate seven-question payload and return only approved partial preview |
| POST | `/api/v1/orders` | Backend + Payments | Create internal fixed-price order and provider order idempotently |
| POST | `/api/v1/payments/verify` | Payments + Backend | Treat checkout callback as a verification request; verify provider state |
| POST | `/api/v1/webhooks/razorpay` | Payments + Backend | Verify raw-body signature, durably receive event, process idempotently |
| GET | `/api/v1/orders/{public_id}/status` | Backend | Customer-safe order/payment/fulfilment status, protected by order capability |
| POST | `/api/v1/orders/{public_id}/fulfilment` | Backend | Generate/stream PDF only with active entitlement and valid capability |
| GET | `/api/v1/creator/me` | Backend | Authenticated creator profile/summary |
| GET | `/api/v1/creator/me/commissions` | Backend | Own commission statement |
| GET | `/api/v1/creator/me/payouts` | Backend | Own payout history |
| `/api/v1/admin/*` | As specified in BE-004 | Backend | Role-protected, audited administration |

**Provider endpoint distinction:** Razorpay's own Orders API path (e.g. provider `/v1/orders`) is an external server-to-server provider endpoint. It is not a TellThem public route. The frontend never calls Razorpay's Orders API directly.

Common rules:
- Mutating financial operations require idempotency keys and database-enforced uniqueness.
- Browser callback data is advisory. Never trust `verified=true`, amount, currency, affiliate UUID, commission or payment status from the client.
- Anonymous order public ID is not authorization. Use a high-entropy, order-scoped capability; store only its hash.
- Never put answers, recipient name, letter text, PDF bytes or raw capability in URLs, analytics, logs or telemetry.
- Error responses must be customer-safe and must not reveal internal affiliate/payment records.

## 5. Canonical purchase and payment lifecycle

### 5.1 Separate aggregates

Do not compress the lifecycle into one status field. Persist and reason separately about:
1. Internal order.
2. Provider payment attempt (multiple attempts can attach to an unpaid provider order).
3. Fulfilment entitlement.
4. Commission aggregate and append-only commission ledger.
5. Refund record and dispute/chargeback lifecycle.
6. Payout batch and payout allocations.
7. Webhook inbox/event processing state.

### 5.2 Order states (TellThem-owned)

Canonical proposed order states:
- `created`
- `payment_pending`
- `paid` (only after provider-confirmed capture)
- `expired`
- `cancelled`
- `partially_refunded`
- `refunded`
- `disputed`

Allowed transitions must be monotonic with respect to captured-payment evidence. A failed payment attempt does not automatically make the internal order terminal if another attempt is permitted. Exact expiry and dispute resolution policy remain OPEN.

### 5.3 Payment-attempt states (provider-neutral internal projection)

Canonical projection:
- `created`
- `pending`
- `authorized`
- `captured`
- `failed`
- `cancelled`
- `partially_refunded`
- `refunded`
- `disputed`

Squad 3 owns the Razorpay status/event mapping table. Provider events are inputs to this projection, not the internal state vocabulary. Authorization alone is not capture and does not unlock the PDF. A stale failure/authorization event must never downgrade a captured payment.

### 5.4 Fulfilment entitlement

- Create at most one entitlement per order, idempotently, after verified captured payment is committed.
- Entitlement is not consumed by a download; retry is a product requirement.
- Every PDF request rechecks order capability, payment evidence and active entitlement.
- Full refund/chargeback treatment may revoke/suspend entitlement only under approved policy; partial-refund treatment remains OPEN.

### 5.5 Trusted payment processing

Checkout verification and webhook processing converge on one internal payment-transition service:
1. Validate provider signature where applicable.
2. Fetch/confirm provider payment state when required.
3. Bind provider order/payment IDs to the expected internal order.
4. Verify exact amount = 1,000 paise and currency = INR.
5. Require provider-confirmed captured state.
6. Persist payment/order transition, entitlement, eligible commission and ledger effects atomically/idempotently.
7. Preserve durable webhook receipt and retry failed processing safely.

A valid signature alone does not prove capture or correct order binding. Event ID uniqueness is necessary but not sufficient: also enforce payment-level, entitlement-level and commission-level idempotency.

## 6. Referral attribution contract

- A referral slug is public input only; the server resolves an active creator.
- Last eligible click wins for 30 days on the same browser/device.
- Order attribution is snapshotted when the internal order is created and cannot be changed by later clicks.
- Use a cryptographically random opaque browser capability; no affiliate ID or PII in token; persist only a token/nonce hash.
- No invasive device fingerprinting or cross-device attribution promise.
- A direct/unattributed purchase earns no creator commission.
- Creator active-status timing (active at click and/or order) requires owner decision.
- Cookie name, consent and transport require Security/legal review.

**Deployment constraint:** GitHub Pages and a default Render hostname are cross-site. Do not assume third-party cookies will work, even with `SameSite=None; Secure`. Preferred architecture is an owner-approved custom domain with frontend/API on same-site subdomains and a Secure, HttpOnly cookie. A JavaScript-readable token fallback requires explicit Security approval due XSS exposure. Production domain is not yet selected.

## 7. Preview, answer payload and paid PDF

- Exactly seven question IDs from a versioned approved bank; validate recipient type/name, answer limits and template server-side.
- Preview response contains only the approved visible partial content. It must never include hidden full letter text, full HTML, final PDF bytes, base64, or a client template capable of reconstructing the paid artifact.
- The exact preview boundary is OPEN. First two Q&A pairs is only a candidate, not a locked decision.
- Preview and final PDF use one canonical, versioned composition ruleset and content fingerprint.
- UI proposal removes full-letter preview editing and retains answer editing before preview; owner must decide whether any bounded final-letter override is allowed.
- Remove the current browser-side jsPDF full export/share path from the paid product bundle. Hiding controls is not a security control.
- Generate PDF server-side only after captured payment and active entitlement. Stream with `Cache-Control: no-store, private, max-age=0`; do not use public object storage/CDN URLs.

### 7.1 Recovery and retention

- Browser-local IndexedDB draft recovery is proposed, subject to Security/privacy review.
- Backend proposes a dedicated encrypted temporary content store with 24-hour TTL after first authorized fulfilment submission. Provider, encryption/key management, deletion evidence and exact TTL are OPEN.
- Financial PostgreSQL tables must not store answers, recipient names, full letter text or PDF bytes.
- If browser data is cleared before content is submitted to the temporary store, the paid entitlement can survive but the content cannot be reconstructed under the no-account/no-permanent-content-storage constraints. Disclose this limitation accurately; define support/refund handling.
- Never log request bodies, answers, raw capabilities, signatures or PDF content.

## 8. Data, database and financial invariants

- PostgreSQL is authoritative for internal financial/operational records.
- Amounts are integer paise; use INR.
- Core entities: affiliates, referral_attributions, orders, payments, fulfilment_entitlements, commissions, commission_ledger_entries, payouts, payout_items, webhook_events, refunds and admin_audit_logs.
- Enforce unique provider event IDs, provider payment IDs, idempotency keys, one entitlement per order and one commission per eligible order with database constraints.
- Commission ledger is append-only; reversals are compensating entries, never deletion/edit of historical financial evidence.
- Payout allocation history must allow failed/released allocation retry without duplicate active allocation.
- No browser direct access to financial tables. Enable RLS and least-privilege grants; service-role secrets stay backend-only.
- Creator can read only own safe aggregate/commission/payout data. Admin roles are distinct, MFA-protected and audited; support must not gain letter-content access.

Schema, exact RLS policies, runtime DB role and migration authority must be approved before migrations.

## 9. Security and privacy release gates

Mandatory before pilot:
- Remove client-side paid PDF bypass.
- Fixed server-side amount/currency; provider order/payment binding.
- Checkout signature and provider state verification; raw-body webhook HMAC.
- Durable webhook inbox, duplicate/replay/out-of-order handling and transactional idempotency.
- High-entropy order capability; no IDOR; approved cookie/CSRF/CORS model.
- RLS/grants and negative access tests for anon, creator and each admin role.
- No content in logs, analytics, traces, crash reports, URLs or support exports.
- No-store PDF response and no public PDF bucket.
- Rate limits and abuse controls for referral, preview, order, status, fulfilment and authentication.
- Secret separation, rotation, dependency scanning, CSP/security headers and environment isolation.
- Privacy notice updated to explain backend transient processing, payment provider, cookies/storage and retention.
- Security test matrix executed against implementation. Architecture review is not security sign-off.

## 10. Cross-squad ownership

| Concern | Accountable squad | Required counterpart |
|---|---|---|
| Internal schema, API, transactions, entitlement, commission/payout records | Backend + Database | Payments, Security |
| Customer journey, preview, checkout/status/retry UI, accessibility | UI/UX | Backend, Payments, Security |
| Razorpay order adapter, checkout, verification, webhook mapping, refund provider operations | Payments | Backend, Security |
| Threat model, auth/RLS review, data retention, browser/API controls, security test sign-off | Security | All squads |
| Canonical integration contracts, ADRs, unresolved decisions, phase gates | Orchestra | Owner |
| Commercial/product decisions, domain, merchant account, policy/legal approvals | Owner | Orchestra |

## 11. Integrated delivery sequence

1. **Architecture baseline (this document):** accepted squad handoffs and canonical integration rules.
2. **Owner decisions / ADRs:** close the open decisions in §12 that block implementation.
3. **Foundation:** repository backend structure, environment separation, migrations, CI/tests, secrets and observability.
4. **Core business engine:** schema, referral attribution, preview, order, payment state transition, entitlement, commission ledger.
5. **Razorpay sandbox:** server-side order creation, checkout, signature/provider verification, webhook inbox/replay/idempotency; no live mode.
6. **Paid fulfilment:** server-side PDF, transient recovery, no-store delivery, customer status/retry UI; remove client-side paid PDF bypass.
7. **Creator/admin operations:** least-privilege auth, audited admin workflows, commission/payout records and reconciliation.
8. **Integrated hardening:** negative/security tests, refund/chargeback scenarios, restore tests, monitoring, privacy/legal review and runbooks.
9. **Controlled pilot:** only after owner release approval and security/payment acceptance. Pilot target remains 10 creators over 14 days and 100 paid PDFs as a target, not a guarantee.

## 12. Owner decision register — OPEN

These are the remaining decisions that cannot be safely inferred by Orchestra:

| ID | Decision | Current recommendation / why it matters |
|---|---|---|
| OD-01 | Exact preview boundary | First two Q&A pairs is proposed; required for API/UI/PDF consistency |
| OD-02 | Full-letter editing | Prefer answer editing before preview; bounded override increases complexity and mismatch risk |
| OD-03 | Production domain | Prefer custom same-site frontend/API domain for reliable HttpOnly cookie behaviour |
| OD-04 | Referral cookie consent/retention | Security/legal must confirm applicable consent and notice |
| OD-05 | Anonymous order capability transport | Prefer HttpOnly cookie; decide approved cross-origin fallback only if domain cannot be aligned |
| OD-06 | Browser and server recovery | Approve IndexedDB and encrypted temporary store; choose TTL/provider; disclose irrecoverable case if browser data is cleared before first upload |
| OD-07 | Creator active-state timing | Whether creator must be active at click and again at order creation |
| OD-08 | Admin identity and roles | Approve identity provider, MFA, role assignment and emergency access |
| OD-09 | Refund/partial refund/chargeback | Define customer eligibility/window, entitlement effects, commission reversal and post-payout recovery |
| OD-10 | Creator payout policy | Hold period, minimum payout, cadence, payout rail and tax documentation |
| OD-11 | Merchant readiness | Owner confirms Razorpay KYC/product approval, actual fee schedule, settlement cycle, sandbox access |
| OD-12 | Hosting/operations | Confirm Render/Supabase plans, region, backups, RPO/RTO, monitoring and incident/support owner |
| OD-13 | Legal/accounting | Privacy notice, terms, refund policy, affiliate disclosure, GST/tax/accounting review and retention schedule |

## 13. Explicit non-authorization

This integrated architecture is a reviewed design baseline. It does not:
- implement application code or modify customer journeys;
- execute SQL migrations or provision infrastructure;
- create or use live Razorpay credentials;
- run live charges, refunds or payouts;
- authorize production deployment or launch;
- constitute legal, accounting or production security sign-off.

The next authorized work is to close owner decisions and produce implementation-ready ADRs/specifications. Implementation starts only after the project owner explicitly authorizes that phase.
