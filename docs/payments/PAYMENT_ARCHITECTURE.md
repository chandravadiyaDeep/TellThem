# TellThem Payment Architecture
**Document ID:** TT-PAY-ARCH-001  
**Squad:** 3 — Payments  
**Version:** 1.0  
**Date:** 2026-11-30  
**Status:** Squad proposal for Orchestra reconciliation; not an implementation authorization  
**Scope:** PAY-001 through PAY-010

## 1. Purpose and authority

This document defines the provider-specific payment architecture for TellThem V1. It follows `VISION.md` and `orchestra/PAYMENTS.md`. The owner-locked commercial values remain ₹10 gross per PDF, INR, and 35% of gross selling price (₹3.50 / 350 paise) per eligible purchase. Razorpay is preferred, not confirmed production-ready.

Status vocabulary follows the Orchestra: LOCKED, PROPOSED, OPEN, DEFERRED, REJECTED. This is an architecture proposal. It does not authorize implementation, live credentials, live transactions, refunds, payouts, or deployment.

## 2. Executive decisions

| Area | Squad 3 recommendation | Status |
|---|---|---|
| Provider | Razorpay Payment Gateway | Preferred; merchant activation unverified |
| Checkout | Razorpay Standard Checkout | PROPOSED |
| Amount/currency | 1,000 paise / INR | LOCKED |
| Commission | 350 paise (35% of gross 1,000 paise) | LOCKED |
| Amount authority | Backend product configuration only | Required |
| Provider order mapping | One Razorpay Order per TellThem internal order; reuse for payment attempts while provider order remains payable | PROPOSED |
| Capture | Prefer automatic capture if merchant configuration supports it; verify captured status regardless | PROPOSED |
| Success authority | Backend verification of provider payment + verified webhook convergence | Required |
| Fulfilment gate | Captured payment, amount/currency/order association verified, internal transition committed | Required |
| Webhook intake | Raw-body HMAC verification + durable inbox + event-ID uniqueness + idempotent business transitions | Required |
| Commission | Backend-owned atomic ledger entry, unique per eligible internal order | Backend ownership |
| Refund/dispute | Separate financial records and compensating ledger entries; never delete original payment/commission | Required |
| Reconciliation | Provider payment/refund records and settlement reports reconciled separately | Required |
| Payout | Admin-reviewed/manual pilot workflow; no RazorpayX or automated payout assumed | PROPOSED |

### Important provider-order decision

Razorpay Orders support multiple payment attempts against an order and the order becomes `paid` after a payment is captured. The recommended mapping is therefore **one provider order per internal TellThem order**, not a fresh Razorpay order for every failed checkout attempt. The same Razorpay order can support another checkout attempt while it remains unpaid and payable. Once paid, it cannot be used for another payment. Persist each checkout attempt/payment separately. If the provider order-creation response is uncertain after a timeout, do not blindly create another provider order; reconcile the original request using the unique internal receipt and provider records before retrying. The exact recovery query/API behaviour must be proven in sandbox before implementation.

## 3. Merchant readiness — PAY-001

### Publicly verifiable findings

As checked on 2026-11-30:
- Razorpay's public India pricing page advertises a standard payment gateway rate of 2% plus applicable GST for common domestic payment modes, and states zero setup and annual maintenance fees for standard usage.
- Razorpay states that payment processing charges depend on payment method and account-specific pricing can differ; optional products such as instant settlements may add charges.
- Razorpay's settlement documentation describes standard settlement as typically T+2 working days, subject to merchant/business risk and bank approval. The merchant's actual dashboard settlement cycle and deductions are authoritative.
- Razorpay's order API accepts amount in currency subunits; ₹10 is 1,000 paise. The public Orders API documents a minimum INR 1.00 order, so the locked ₹10 amount exceeds the documented minimum.
- Razorpay's Refunds API supports full and partial refunds for captured payments.

### Cost illustration — not a merchant quote

At the publicly advertised standard 2% rate, an illustrative fee on ₹10 is ₹0.20; 18% GST on that fee is ₹0.036; total illustrative gateway cost is ₹0.236. The arithmetic remainder after a ₹3.50 creator commission and ₹0.236 fee is ₹6.264 before other taxes, refunds, support, infrastructure and operating costs. This is not a quote or a promise of settlement deductions. Confirm the merchant's actual fee schedule, fee rounding, payment-method exceptions, promotional offers, tax invoice and settlement report before launch.

### Not verifiable from repository/public pages

Squad 3 cannot inspect the owner's Razorpay Dashboard or KYC account. The following remain BLOCKED pending owner evidence:
- Merchant account exists and legal entity/KYC verification is complete.
- TellThem product/business category is accepted.
- Website/app and required policy pages pass merchant review.
- Registered bank account and settlement settings are approved.
- Test mode keys and dashboard access are available.
- Live activation is approved and live payment methods are enabled.
- Merchant-specific pricing, GST on fees, settlement cycle, reserves/holds, refund charges and dispute terms are confirmed.

**PAY-001 status: BLOCKED for account-specific readiness; public documentation research completed.** Do not infer approval from API documentation or public pricing.

## 4. Trust boundaries and sequence

Browser input, callback fields, query parameters and client-side price are untrusted. The FastAPI backend owns the internal order/payment state and reads the fixed price from trusted configuration. Razorpay is the external payment processor. Supabase/PostgreSQL stores the internal financial ledger. PDF fulfilment must consume a backend-authorised entitlement, never a frontend success flag.

```mermaid
sequenceDiagram
    participant C as Customer Browser
    participant API as FastAPI
    participant DB as Supabase/PostgreSQL
    participant R as Razorpay
    participant W as Webhook Worker
    participant F as PDF Fulfilment

    C->>API: POST /api/v1/payments/orders (internal order reference)
    API->>DB: Validate order, create/reuse payment attempt
    API->>R: POST /v1/orders (amount=1000, currency=INR, unique receipt)
    R-->>API: Razorpay order ID
    API->>DB: Persist provider order mapping
    API-->>C: Checkout public key + provider order ID + 1000 INR paise
    C->>R: Standard Checkout
    R-->>C: payment_id, order_id, signature
    C->>API: POST /payments/verify
    API->>API: Verify checkout HMAC
    API->>R: Fetch payment by ID
    R-->>API: Current payment entity
    API->>DB: Atomic validated payment transition
    R->>API: payment.captured / order.paid webhook
    API->>API: Verify raw-body webhook HMAC
    API->>DB: Persist verified event in durable inbox
    W->>DB: Process idempotently; reconcile current state
    W->>DB: Commit captured payment + entitlement/commission handoff
    DB-->>F: Durable fulfilment outbox event
    F->>DB: Claim and process fulfilment idempotently
    F-->>C: Secure full-PDF delivery/recovery
```

Checkout verification and webhooks are complementary. Checkout verification supports a prompt customer response; webhooks support asynchronous completion when the browser closes. Both must call the same internal transition service. Neither path may create a second commission or second fulfilment.

## 5. Provider order creation — PAY-002

### Endpoint

Razorpay Orders API: `POST https://api.razorpay.com/v1/orders` using server-side HTTP Basic authentication with the Razorpay key ID and key secret.

### Request (illustrative)

```json
{
  "amount": 1000,
  "currency": "INR",
  "receipt": "tt_<unique_internal_order_reference>",
  "notes": {
    "internal_order_id": "<opaque_internal_order_id>",
    "environment": "test"
  }
}
```

The receipt must be unique and within Razorpay's documented length limit. Do not put recipient names, answers, PDF text, email/phone, referral PII or secrets in Razorpay notes. Only opaque internal identifiers are allowed.

### Internal API

`POST /api/v1/payments/orders`

Request:
```json
{
  "internal_order_reference": "opaque_order_reference"
}
```

The backend must resolve the order and its immutable amount from its database/product configuration. It must ignore/reject client-supplied amount, currency, commission, affiliate ID and provider order ID. The request must be bound to an existing valid order and protected against unauthorised access.

Response:
```json
{
  "payment_attempt_id": "opaque_attempt_id",
  "internal_order_reference": "opaque_order_reference",
  "provider": "razorpay",
  "razorpay_order_id": "order_xxxxx",
  "amount": 1000,
  "currency": "INR",
  "key_id": "rzp_test_xxxxx",
  "status": "created"
}
```

Only the public key ID is returned. Never return the key secret or webhook secret.

### Idempotency and uncertain creation

- Enforce one active provider-order creation operation per internal order using a database uniqueness/lock strategy.
- Persist a local creation intent and unique receipt before calling Razorpay.
- On a definite provider validation/authentication error, record the failure with a safe diagnostic.
- On timeout/connection reset after request transmission, treat provider creation as **unknown**, not failed. Do not create another order blindly.
- Reconcile by receipt/provider order listing or dashboard evidence using the supported provider API available to the account; if reliable lookup by receipt is unavailable, send to an operational exception queue for manual resolution.
- Only retry creation after establishing that no provider order was created, or after an approved recovery procedure.
- Provider order ID must be unique in the database.
- For checkout retries, reuse the existing unpaid provider order and create a new internal checkout-attempt record. A captured/paid provider order is terminal for new attempts.

## 6. Checkout contract — PAY-004

### Checkout launch

Squad 2 receives:
- `key_id` (public only)
- `razorpay_order_id`
- `amount=1000`
- `currency=INR`
- product name/description
- opaque internal order reference for UI correlation only
- optional customer-prefill data only if the customer has explicitly provided it and the owner-approved privacy design allows it

Do not expose secrets or trust checkout notes for authorization.

### Callback verification request

`POST /api/v1/payments/verify`

```json
{
  "razorpay_payment_id": "pay_xxxxx",
  "razorpay_order_id": "order_xxxxx",
  "razorpay_signature": "<checkout_signature>"
}
```

The backend derives the expected order ID from its own persisted mapping. A callback cannot choose which internal order to pay.

### Verification response

```json
{
  "status": "captured",
  "payment_confirmed": true,
  "fulfilment_status": "queued",
  "status_url": "/api/v1/payments/status/<opaque_reference>"
}
```

Pending example:
```json
{
  "status": "pending",
  "payment_confirmed": false,
  "fulfilment_status": "not_authorized",
  "retry_after_seconds": 3
}
```

The UI must treat the backend response as authoritative. A verified capture may precede PDF generation; show “payment confirmed / preparing your PDF” until fulfilment is complete.

### Status API

`GET /api/v1/payments/status/{opaque_order_reference}`

Return only customer-safe state: `created`, `pending`, `failed`, `captured`, `refund_pending`, `refunded`, `disputed`, plus fulfilment state. Do not expose provider payloads, secrets, internal affiliate data or another customer's order. The opaque reference must be high entropy and/or bound to a short-lived signed capability; it is not a sequential database ID.

### Retry rules

- If provider state is uncertain, poll backend status; do not immediately create another payment.
- If the previous attempt is definitively failed and provider order remains unpaid, allow a new checkout attempt against the same provider order.
- If payment is authorised but not captured, show pending; do not unlock. Capture behaviour must follow the configured provider policy.
- If already captured, do not launch checkout again; resume fulfilment.
- Never clear the customer's in-browser answer state because a payment attempt failed.

## 7. Canonical state model and provider mapping — PAY-003

Keep separate state dimensions for internal order, payment attempt/payment, refund, dispute and fulfilment. A single overloaded status field is insufficient.

### Payment state

| Canonical state | Meaning | Provider evidence / rule |
|---|---|---|
| `CREATION_PENDING` | Internal request persisted; provider order creation in progress/uncertain | Local state |
| `CREATED` | Provider order exists; no attempt yet | Razorpay order `created` |
| `ATTEMPTED` | Checkout/payment attempt started; no capture yet | Razorpay order `attempted`; payment may be `created` |
| `AUTHORIZED` | Payment authorised but not captured | Payment `authorized`, captured=false |
| `CAPTURED` | Funds captured; fulfilment gate can be evaluated | Payment `captured`, captured=true; validate order/amount/currency |
| `FAILED` | Specific payment attempt failed | Payment `failed`; do not infer entire order cannot be retried |
| `EXPIRED` | Provider order/payment attempt expired or internal expiry policy reached | Confirm provider semantics; do not infer from browser close |
| `REFUND_PENDING` | A refund is in progress | Refund entity `pending` |
| `PARTIALLY_REFUNDED` | Some captured amount has been refunded | Verified cumulative refund amount >0 and < captured amount |
| `REFUNDED` | Full captured amount refunded | Verified cumulative refund amount equals captured amount |
| `DISPUTED` | Issuer dispute is open/under review/action required | Dispute entity/events |
| `CHARGEBACK_LOST` | Dispute outcome lost | `payment.dispute.lost` |
| `CHARGEBACK_WON` | Dispute outcome won/closed in merchant's favour | `payment.dispute.won` / closed state, verify current entity |

A refund does not change the historical Razorpay order from `paid` back to unpaid. Preserve payment capture history and represent refund in a separate refund aggregate. An order may have a captured payment and later a refund/dispute; never erase the original capture.

### Allowed transition principles

- Positive transitions require authenticated provider evidence and exact order/amount/currency association.
- `AUTHORIZED` is not `CAPTURED`.
- `FAILED` is scoped to the failed attempt; a later valid captured attempt may settle the order.
- `CAPTURED` cannot be downgraded by a delayed `payment.failed` event.
- Refund and dispute are parallel financial lifecycle records, not a destructive rewrite of payment history.
- Out-of-order webhook snapshots must not be applied as blindly ordered commands. Fetch the current provider entity when an event could conflict with current state, and apply monotonic/validated internal transitions.
- Store provider event time, received time and processing time separately.

### Capture policy

**PROPOSED:** automatic capture if available and approved in the merchant account. Regardless of capture setting, only a provider-confirmed captured payment unlocks the full PDF. If manual capture is configured, the capture operation must be explicitly owned, bounded and audited; it is not implied by a successful authorisation callback.

## 8. Checkout signature and provider status verification — PAY-005

### Checkout signature

Razorpay Standard Checkout signature is HMAC-SHA256 over:

`<razorpay_order_id>|<razorpay_payment_id>`

using the server-side API key secret. Use the provider order ID stored against the internal order, not an untrusted order ID supplied by the callback, as the expected value. Compare decoded signature bytes using constant-time comparison. Reject missing, malformed or mismatched signatures.

A valid signature authenticates the callback parameters; it does **not** alone establish capture or fulfilment eligibility.

### Independent provider verification

After signature verification, fetch the payment by ID through the authenticated Razorpay Payments API. Verify all of:
- payment ID equals callback payment ID;
- payment `order_id` equals the persisted Razorpay order ID;
- `amount` equals exactly 1,000 paise (and the internal order amount);
- `currency` equals INR;
- payment status is `captured` and `captured=true`;
- payment is not inconsistent with cumulative refund/dispute state;
- provider order amount and order association match the internal order.

If API fetch is unavailable, retain pending state and retry; do not grant entitlement from callback alone. If the provider reports authorised only, retain pending/authorised and follow capture policy. If any amount, currency or order association differs, quarantine the payment for investigation and do not fulfil.

### Security boundary

Security squad must independently review HMAC implementation, key management, timing-safe comparison, raw request handling, callback binding, rate limits, replay handling and logging. This document is a design, not a security sign-off.

## 9. Webhook contract and processing — PAY-006

### Endpoint

`POST /api/v1/payments/webhooks/razorpay`

Headers:
- `X-Razorpay-Signature`: HMAC signature of the exact raw request body using the configured webhook secret.
- `x-razorpay-event-id`: provider-issued unique event ID, where supplied.
- `Content-Type: application/json`.

### Required processing sequence

1. Enforce request size/content-type limits and read exact raw bytes.
2. Validate signature format and calculate HMAC-SHA256 over the raw bytes with the webhook secret configured for that endpoint/environment.
3. Constant-time compare signatures. Reject invalid signatures before parsing or side effects.
4. Parse JSON only after signature verification.
5. Validate event type and required entity shape against the subscribed event allowlist.
6. Persist a durable inbox row with provider event ID, account/environment scope, event type, payload hash, received time, signature verification result and processing state.
7. Enforce atomic uniqueness on `(provider, environment, account_id, event_id)`; use payload hash fallback only if provider event ID is absent, and alert because event ID should be expected.
8. Acknowledge a previously accepted duplicate with 2xx without repeating side effects.
9. Process asynchronously from the durable inbox. Use a transactional outbox for downstream fulfilment/commission events.
10. Apply idempotent business transitions with unique constraints on payment capture, fulfilment and commission.
11. Mark event processed only after the corresponding database transaction commits. On transient failure retain retryable state and return/retry according to the durable-acceptance design.
12. Alert on repeated failures, unknown event types, signature failures and processing backlog.

A 2xx response means the event has been durably accepted, not necessarily that PDF generation is complete. Do not perform slow PDF rendering synchronously inside the webhook request.

### Event allowlist for V1

| Event | Action |
|---|---|
| `payment.authorized` | Record authorisation; no fulfilment |
| `payment.captured` | Verify current payment; captured transition |
| `payment.failed` | Record attempt failure; never downgrade captured payment |
| `order.paid` | Cross-check order and payment; same capture path as payment.captured |
| `refund.created` | Record refund pending |
| `refund.processed` | Verify refund and update cumulative refunded amount |
| `refund.failed` | Record refund failure; captured payment remains captured |
| `payment.dispute.created` | Open dispute, freeze unsettled commission |
| `payment.dispute.under_review` | Update dispute status/deadline |
| `payment.dispute.action_required` | Alert admin for evidence action |
| `payment.dispute.won` | Record outcome; restore eligible commission if no other reversal |
| `payment.dispute.lost` | Record outcome; reverse/adjust commission |
| `payment.dispute.closed` | Fetch current dispute and close according to outcome |
| `settlement.processed` | Record settlement reference; reconcile settlement separately |

Subscribe only to events enabled/available for the merchant account. Unknown but validly signed event types should be durably recorded and safely ignored/flagged, not interpreted as payment success.

### Webhook secret rotation

Store a secret version/activation window. During rotation, retain the previous secret only for the documented replay window and verify against the secret version associated with the endpoint/event timestamp where the operational configuration supports it. Do not assume a new secret validates old webhook retries. Document the rotation and replay process; Security must approve.

### Duplicate and out-of-order delivery

- Deduplicate event deliveries by provider event ID.
- Independently enforce payment-level idempotency: different event IDs (`payment.captured` and `order.paid`) may refer to the same successful payment.
- Fulfilment must have a unique constraint on internal order/entitlement.
- Commission must have a unique constraint on eligible internal order.
- When event chronology conflicts, fetch current provider payment/refund/dispute state before applying a transition.
- Never assume webhook delivery order is event creation order.

## 10. Commission ledger and attribution — PAY-007

### Calculation

Use integer paise:
- Gross selling price: 1,000 paise.
- Commission rate: 35%.
- Commission: 1,000 × 35 / 100 = **350 paise (₹3.50)**.
- TellThem remainder before fees/taxes/other costs: 650 paise (₹6.50).

Commission is calculated from gross selling price, not net settlement after gateway fees. No binary floating-point money arithmetic. Store rate as integer basis points (3,500 bps) or exact numerator/denominator and store the resulting amount in paise.

### Eligibility

An order is commission-eligible only if:
1. Payment is verified captured for the exact internal order.
2. Order has an eligible last-click attribution according to VISION: same browser/device, within 30 days.
3. The attributed creator was eligible under the applicable referral rules at click/order time.
4. The order has not already generated a commission.
5. The purchase is not self-referral, fraudulent or otherwise disqualified under the approved policy.

No eligible attribution means zero creator commission. Failed, abandoned, authorised-only and unpaid orders earn zero commission.

### Ledger lifecycle proposal

`PENDING_HOLD` → `APPROVED` → `PAYABLE` → `PAID`; exceptions: `FROZEN_DISPUTE`, `REVERSED`, `RECOVERY_DUE`.

- Create one 350-paise commission accrual atomically with the verified eligible purchase transition, or via a transactional outbox with a unique purchase constraint.
- Do not create commission from a browser callback.
- A 7-day hold, ₹100 minimum payout and monthly payout cadence are PROPOSED in VISION, not locked. Do not implement or advertise them as policy without owner approval.
- Commission accrual, approval and actual creator payout are distinct accounting events.
- Paid commission must not be deleted; use compensating reversal/recovery entries.

### Partial-refund rounding

For partial refunds, calculate cumulative reversal from the cumulative refunded gross amount, not by rounding each refund event independently:
`target_reversal_pa​​ise = round_half_up(cumulative_refunded_pa​​ise × 350 / 1000)`
Cap reversal at the original 350 paise. The delta from prior cumulative reversal is the new ledger adjustment. For a full refund of 1,000 paise, reverse exactly 350 paise. The exact accounting treatment for tax/fee allocation and partial refunds requires owner/accountant approval.

## 11. Refunds, disputes and chargebacks — PAY-008

### Refund model

Razorpay allows full and partial refunds on captured payments. Maintain a separate refund table with internal refund ID, payment ID, Razorpay refund ID, requested amount, currency, status, idempotency/receipt reference, reason category, actor, timestamps and provider response reference.

Map provider refund states:
- `pending` → `PENDING`
- `processed` → `PROCESSED`
- `failed` → `FAILED`

Do not mark a refund complete when merely requested. Fetch/verify refund state or accept a valid signed refund webhook. Prevent cumulative completed refunds from exceeding the captured amount.

**Policy OPEN:** customer refund eligibility, time window, digital-content exceptions, partial-refund circumstances, approval authority and customer communication require owner/legal review. Technical ability to issue a refund is not a customer-facing refund promise.

### Commission reversal

- Full processed refund: reverse the full 350 paise accrual.
- Partial processed refund: apply cumulative proportional reversal formula above.
- Failed refund: do not reverse commission solely because a refund request failed.
- Pending refund: mark commission at risk/frozen if owner policy requires; do not prematurely book a final reversal.
- If creator payout has already occurred, create `RECOVERY_DUE`/negative balance or offset against future eligible commissions; never silently debit or delete a historical payout. Recovery and legal enforceability require approved creator terms.

### Disputes/chargebacks

Store provider dispute ID, payment ID, amount, reason code/description, status, evidence due date, submitted evidence references, outcome and timestamps. On dispute creation, freeze unpaid commission and create an operations alert. Preserve order/payment/fulfilment timestamps and non-content evidence such as entitlement issue time and provider transaction references. Do not store romantic answers or PDF content as payment evidence unless separately authorised and legally necessary.

- Won: close dispute and restore commission eligibility if no refund/other disqualifier exists.
- Lost: record chargeback loss and reverse applicable commission; if already paid, record recovery due.
- Under review/action required: keep frozen and alert authorised admin.
- Do not equate a dispute with a refund.

Owner/legal decision required for dispute evidence retention, customer terms, creator recovery, accounting and write-off policy.

## 12. Reconciliation and payout operations — PAY-009

Reconcile three separate layers:

### A. Order/payment reconciliation (daily)

Compare internal orders/payment attempts with Razorpay Orders and Payments:
- internal order ID and unique receipt;
- Razorpay order ID;
- Razorpay payment ID;
- amount/currency;
- provider payment status/captured flag;
- attempts and failure code;
- amount refunded/refund status;
- internal canonical state;
- fulfilment entitlement state;
- commission accrual state.

Exceptions include provider captured but internal pending; internal captured without provider evidence; amount/currency mismatch; orphan provider payment; duplicate payment IDs; captured order with no entitlement/outbox; commission missing/duplicated; and internal paid state unsupported by provider.

### B. Refund/dispute reconciliation (daily)

Compare all internal refund/dispute rows with provider entities and events. Confirm requested vs processed amounts, cumulative refunds, failed/pending refunds, dispute status, outcome and deadlines.

### C. Settlement reconciliation (per settlement, daily/when report available)

Captured payment is not the same as merchant settlement. Compare provider settlement report to internal captured payments and refund/fee deductions:
- settlement ID;
- payment ID/transaction reference;
- gross payment amount;
- refund/adjustment;
- gateway fee;
- GST on fee;
- other provider deductions/adjustments;
- net settlement amount;
- settlement date;
- bank UTR/reference;
- settlement status.

Razorpay public settlement documentation describes T+2 working days as standard, subject to merchant account approval/risk configuration. Use the merchant's actual settlement dashboard/report and bank UTR as evidence. Do not mark a captured payment failed because settlement is pending. Reconciliation must be read-only by default; corrections require an audited adjustment workflow.

### Payout workflow proposal

For V1 pilot, use a manually reviewed creator payout process outside the customer payment capture flow:
1. Reconcile eligible commission ledger.
2. Apply only owner-approved hold/minimum/schedule rules.
3. Generate creator statement with eligible, held, reversed and previously paid amounts.
4. Obtain authorised admin approval (maker-checker preferred for financial operations).
5. Execute payout using an owner-approved bank/payment method outside this architecture's assumed Razorpay product.
6. Record payout ID, creator, amount, date, method reference, bank UTR, approver and evidence.
7. Reconcile payout status and update ledger to PAID only after confirmed transfer.

Do not assume RazorpayX, Route, direct transfers, automated payouts, a ₹100 minimum, 7-day hold or monthly cadence. All remain outside locked decisions until owner approval.

## 13. Database interface requirements for Backend

Backend owns schema/migrations. Payments requires these logical records and constraints:

| Logical record | Minimum fields / constraints |
|---|---|
| Internal order | opaque ID, immutable amount_pa​​ise=1000, currency=INR, order state, attribution reference, created_at |
| Provider order mapping | provider, environment/account scope, provider_order_id UNIQUE, internal_order_id, receipt UNIQUE, amount/currency, provider state |
| Payment attempt | attempt ID, internal order ID, provider order ID, attempt number, state, created_at |
| Payment | provider_payment_id UNIQUE within provider/account/environment, provider_order_id, amount_pa​​ise, currency, method (minimised), captured flag, status, captured_at, refunded_amount_pa​​ise |
| Webhook inbox | provider event ID unique in provider/environment/account scope, event type, raw payload or encrypted/minimised payload, payload hash, signature version/verified flag, received_at, provider_created_at, processing status, attempts, processed_at |
| Refund | provider_refund_id unique, payment ID, amount_pa​​ise, currency, status, idempotency reference, timestamps |
| Dispute | provider_dispute_id unique, payment ID, amount, status, due_at, outcome, evidence metadata |
| Commission ledger | internal order ID unique for accrual, affiliate ID, gross amount, rate, commission amount_pa​​ise, status, reversal entries, timestamps |
| Settlement allocation | provider settlement ID, payment ID, gross, fee, fee_tax, adjustments, net, UTR, settlement date/status |
| Creator payout | payout batch/transaction ID, creator ID, amount, state, approval and bank reference metadata |
| Transactional outbox | unique event key, event type, aggregate ID, payload reference, state, attempts, timestamps |

### Mandatory database invariants

- Money in integer paise; currency code persisted.
- Unique provider order/payment/refund/dispute IDs in provider/account/environment scope.
- Unique webhook event ID; atomic insert, not check-then-insert.
- One commission accrual per eligible internal order.
- One fulfilment entitlement per internal order.
- Payment amount/currency/provider order association must equal internal order.
- Sum of processed refunds cannot exceed captured amount.
- Refund and commission reversal entries are append-only/compensating, not destructive updates.
- Payment state and ledger transitions are transactional and audited.
- Outbox records are committed in the same transaction as the state change they announce.
- No recipient name, romantic answer or PDF content in payment tables, provider notes, logs or creator reports.
- Store provider payloads only as needed for audit, with access control, retention limits and PII minimisation approved by Security.

## 14. Security, privacy and operational requirements — Security review required

- Store API key secret and webhook secret separately in server-side secret manager/environment configuration.
- Separate test and live credentials; prevent environment cross-use.
- Verify checkout signature with API key secret; verify webhook signature with webhook secret. They are different mechanisms/secrets.
- Verify webhook HMAC against exact raw bytes before JSON parsing.
- Constant-time signature comparison; reject malformed/missing signature.
- Restrict webhook body size and request content type.
- Enforce HTTPS; restrict CORS for browser APIs; webhook is server-to-server and must not rely on CORS.
- Rate-limit customer status and verification endpoints; avoid revealing order existence.
- Never accept amount/currency/provider IDs as authority from browser.
- Validate provider account/environment, order/payment association, amount and currency.
- Enforce DB uniqueness and transaction-level idempotency.
- Do not log secrets, signatures, full webhook bodies, customer answers or PDF contents. Redact PII/payment metadata.
- Restrict webhook inbox and financial/admin tables with least privilege and RLS/service-role boundaries.
- Admin refunds, manual reconciliation adjustments and payouts require role checks, reason, actor and audit trail.
- Alert on repeated signature failures, payment amount mismatch, duplicate provider IDs, webhook backlog, reconciliation breaks, refund/dispute deadlines and settlement anomalies.
- Retain only necessary payment records under owner-approved legal/accounting retention policy.
- Security squad must independently review and sign off; Squad 3 does not claim security approval.

## 15. Failure and recovery matrix

| Failure | Required behaviour |
|---|---|
| Order API definite rejection | Record provider error; no checkout |
| Order API timeout/unknown response | Keep CREATION_PENDING/UNKNOWN; reconcile by receipt; no blind duplicate create |
| Checkout dismissed/browser closed | No failure/success inference; wait for provider webhook/status lookup |
| Invalid callback signature | Reject; log redacted security event |
| Valid signature but payment authorised only | Keep pending/authorised; no PDF |
| Provider API unavailable during verification | Pending; bounded exponential retry and webhook recovery |
| Captured webhook arrives before browser callback | Webhook path verifies/processes and fulfils; later callback is idempotent |
| Browser callback arrives before webhook | API fetch verifies current payment; webhook later deduplicates |
| Duplicate webhook event ID | Return success after durable prior acceptance; no repeated side effect |
| Different event IDs for same capture | Payment-level idempotency prevents duplicate fulfilment/commission |
| Out-of-order failure after capture | Fetch current provider state; never downgrade captured |
| Database unavailable before event persisted | Return non-2xx; provider retry |
| Worker fails after durable event accepted | Keep event retryable; alert/backoff; do not lose accepted work |
| PDF generation fails after capture | Payment remains captured; fulfilment retry/outbox; no second charge |
| Refund request timeout | Reuse same refund operation identity where supported; fetch refund state before retry |
| Partial refund | Update cumulative refund and proportional commission adjustment |
| Dispute created | Freeze unsettled commission; deadline alert |
| Settlement delayed | Keep captured state; reconcile when report/settlement arrives |
| Settlement mismatch | Create exception; no automatic destructive correction |

Use bounded exponential backoff with jitter for transient provider/API/worker errors. Distinguish provider request retry from webhook redelivery and from customer checkout retry. Each has a different idempotency boundary.

## 16. Sandbox test matrix — PAY-010

No sandbox tests have been executed by this architecture task. These are required test cases for the later implementation phase.

| ID | Scenario | Expected result |
|---|---|---|
| PAY-T01 | Create order for valid internal order | Provider order amount=1000, INR |
| PAY-T02 | Client submits amount=1 or currency=USD | Ignored/rejected; server remains 1000 INR |
| PAY-T03 | Same internal order submits concurrent create requests | One provider order mapping |
| PAY-T04 | Order API timeout after request send | Unknown state; no blind duplicate provider order |
| PAY-T05 | Successful Standard Checkout callback | Signature checked, provider payment fetched |
| PAY-T06 | Invalid checkout signature | Rejected; no state/entitlement change |
| PAY-T07 | Callback order ID differs from stored provider order | Rejected |
| PAY-T08 | Provider payment amount/currency mismatch | Quarantined; no fulfilment/commission |
| PAY-T09 | Payment authorised but not captured | Pending; no entitlement |
| PAY-T10 | Captured payment | One captured transition and entitlement event |
| PAY-T11 | Browser closes after successful payment | Webhook/status recovery fulfils once |
| PAY-T12 | Valid webhook raw body | Signature accepted |
| PAY-T13 | Same JSON re-serialized with whitespace/key-order changes | Signature check uses original raw bytes |
| PAY-T14 | Invalid/missing webhook signature | Rejected; no event side effects |
| PAY-T15 | Duplicate same event ID | One durable event/business effect |
| PAY-T16 | payment.captured and order.paid both arrive | One payment capture, one entitlement, one commission |
| PAY-T17 | payment.failed arrives after captured | No state regression |
| PAY-T18 | Webhook worker crashes after inbox commit | Worker resumes event |
| PAY-T19 | DB unavailable before durable inbox commit | Non-2xx so provider can retry |
| PAY-T20 | Refund created then processed | Correct pending then processed state |
| PAY-T21 | Partial refund | Cumulative refund and proportional reversal |
| PAY-T22 | Refund failed | No final commission reversal |
| PAY-T23 | Dispute created / under review | Dispute recorded; unpaid commission frozen |
| PAY-T24 | Dispute won | Outcome recorded; eligible commission restored |
| PAY-T25 | Dispute lost | Chargeback and commission reversal recorded |
| PAY-T26 | Duplicate commission trigger | Unique constraint prevents second accrual |
| PAY-T27 | Duplicate fulfilment trigger | One entitlement/delivery operation |
| PAY-T28 | Settlement report matches payment | Settlement marked reconciled with UTR |
| PAY-T29 | Settlement fee/net mismatch | Exception raised, no silent correction |
| PAY-T30 | Customer requests status with random/sequential ID | No order enumeration or data disclosure |

Required evidence in later implementation: test run output, provider test payment/order IDs (test data only), webhook fixture hashes, database uniqueness/concurrency results and reconciliation report. Do not mark tests passed until executed.

## 17. Operational runbook outline

1. **Payment pending:** inspect internal order/attempt; fetch provider order/payment; do not ask customer to pay again until status is resolved.
2. **Payment captured but PDF unavailable:** verify captured payment and entitlement outbox; retry fulfilment only; do not create a new charge.
3. **Webhook failures:** inspect signature errors, endpoint availability, inbox backlog and provider delivery logs; restore endpoint, process durable backlog and use provider replay where supported.
4. **Duplicate charge allegation:** inspect all provider payment IDs/attempts for the internal order; refund only after authorised investigation.
5. **Refund:** verify captured payment, policy eligibility and remaining refundable amount; create refund with stable idempotency reference; reconcile provider refund state.
6. **Dispute:** freeze unpaid commission, preserve evidence, assign owner and meet provider evidence deadline.
7. **Settlement discrepancy:** compare settlement report rows, fees, tax, adjustments and UTR; open exception; require authorised approval for ledger correction.
8. **Credential rotation:** rotate API and webhook secrets separately, validate test environment, coordinate webhook secret overlap/replay window and audit the change.
9. **Incident:** disable unsafe fulfilment/payment initiation if integrity is uncertain; preserve records; escalate to Security and Orchestra; do not alter financial history.

## 18. Cross-squad contracts and dependencies

### Backend + Database (Squad 1)
- Own internal order, payment, attempt, webhook inbox, refund, dispute, settlement, commission and outbox schema/migrations.
- Provide transaction service for validated capture transition and one-time entitlement/commission handoff.
- Enforce unique provider IDs, event IDs, one commission per eligible order and one fulfilment entitlement per order.
- Define internal order reference/capability and customer status authorization.
- Agree that one internal order maps to one Razorpay order; multiple checkout attempts/payment entities may attach to it.
- Return canonical state and safe status API contract.

### UI/UX (Squad 2)
- Launch checkout only with backend-generated order ID, amount and currency.
- Show processing, pending, captured/preparing PDF, failed, cancelled/dismissed, refund and retry states.
- On browser return, submit callback fields to backend and then poll status API.
- Browser closure/revisit must recover via secure opaque reference/capability.
- Do not expose full PDF based on Checkout modal callback alone.
- Preserve answers during payment retries.

### Security (Squad 4)
- Review API secret and webhook secret management separately.
- Review HMAC inputs, raw body, constant-time comparison, event ID replay protection and old-secret rotation.
- Review status endpoint enumeration/IDOR, admin refund/payout controls, RLS and log redaction.
- Independently threat-model payment spoofing, amount tampering, duplicate/out-of-order events and fulfilment replay.

### Orchestra / Owner
- Approve provider-order mapping and capture policy.
- Confirm merchant activation/KYC, business category acceptance, payment methods and actual merchant fees.
- Decide customer refund/cancellation policy and partial refund policy.
- Decide commission hold/minimum/payout cadence (currently proposed, not locked).
- Approve creator payout mechanism and chargeback recovery terms.
- Confirm production support contact, legal/tax/accounting review and eventual live release gate.

## 19. Open decisions and risks

| ID | Decision / risk | Recommendation | Owner |
|---|---|---|---|
| O-01 | Merchant account/KYC and product approval unknown | Verify dashboard and onboarding status before sandbox-to-live gate | Project owner |
| O-02 | Merchant-specific fee and settlement terms unknown | Supply current pricing/settlement evidence; do not rely on public estimate | Project owner |
| O-03 | One Razorpay order per internal order vs per attempt | Use one provider order per internal order; multiple payment attempts under it | Orchestra + Backend |
| O-04 | Capture mode | Automatic capture if account supports it; captured status remains mandatory | Orchestra + owner |
| O-05 | Refund/cancellation customer policy | Legal/owner approval before customer-facing promises | Owner |
| O-06 | Partial refund commission rounding | Cumulative proportional reversal in paise; accountant approval | Owner + Backend |
| O-07 | 7-day hold, ₹100 minimum, monthly payout | Remain PROPOSED until explicitly approved | Owner |
| O-08 | Creator payout rail | Manual reviewed pilot; select mechanism later | Owner |
| O-09 | Customer answers/PDF transient handling | Backend/Security must define entitlement and recovery without default permanent content storage | Backend + Security |
| O-10 | Event retry/replay limits and secret rotation | Confirm merchant dashboard policy and operational replay workflow | Payments + Security |
| O-11 | Duplicate payment order creation after timeout | Sandbox-test receipt lookup/reconciliation; no blind retries | Payments + Backend |
| O-12 | Tax/accounting/affiliate payout compliance | Obtain Indian professional review | Owner |

## 20. Implementation sequence after authorization

1. Orchestra reconciles contracts and owner resolves open decisions.
2. Backend defines schema/transactions/outbox and confirms provider-order mapping.
3. Security reviews threat model and secret/webhook controls.
4. Payments implements Razorpay test-mode client and order/status verification only.
5. UI/UX integrates checkout and recovery states.
6. Payments implements durable webhook inbox and event processing.
7. Backend integrates atomic capture, entitlement and commission transitions.
8. Implement refund/dispute and reconciliation operations.
9. Run complete sandbox matrix and security tests.
10. Orchestra accepts integrated architecture/test evidence.
11. Owner separately authorizes production credentials, live payment activation and deployment.

No implementation begins under this document alone.

## 21. Acceptance criteria for architecture handoff

- [x] PAY-001 public pricing/provider documentation researched; account-specific merchant readiness explicitly blocked pending owner evidence.
- [x] PAY-002 fixed 1,000-paise INR order contract defined.
- [x] PAY-003 canonical state model and provider mapping defined.
- [x] PAY-004 checkout and status-refresh API contract defined.
- [x] PAY-005 checkout HMAC and independent provider verification design defined.
- [x] PAY-006 raw-body webhook verification, allowlist, durable inbox, dedupe and ordering defined.
- [x] PAY-007 350-paise gross commission, attribution, uniqueness and ledger lifecycle defined.
- [x] PAY-008 full/partial refund, dispute and compensating commission adjustments defined; policy questions remain open.
- [x] PAY-009 payment/refund/settlement reconciliation and payout proposal defined; thresholds remain proposed.
- [x] PAY-010 sandbox matrix, runbook outline, risks and phased plan defined.
- [ ] Backend accepts schema/transaction/interface contracts.
- [ ] UI/UX accepts checkout/status/retry contracts.
- [ ] Security completes independent review.
- [ ] Orchestra reconciles cross-squad architecture and owner decisions.
- [ ] Owner explicitly authorizes next phase.

## 22. References

Official/provider documentation consulted 2026-11-30:
- Razorpay Orders API: https://razorpay.com/docs/api/orders/create/
- Razorpay Standard Checkout and payment signature: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/
- Razorpay Webhooks overview: https://razorpay.com/docs/webhooks/
- Razorpay webhook event catalogue: https://razorpay.com/docs/webhooks/all/
- Razorpay payment webhook events: https://razorpay.com/docs/webhooks/payments/
- Razorpay order webhook events: https://razorpay.com/docs/webhooks/orders/
- Razorpay Refunds API: https://razorpay.com/docs/api/refunds/
- Razorpay Disputes: https://razorpay.com/docs/payments/disputes/
- Razorpay settlement FAQs: https://razorpay.com/docs/payments/settlements/faqs/
- Razorpay public pricing: https://razorpay.com/pricing/

**Final status:** Architecture proposal complete for PAY-002 through PAY-010. PAY-001 is partially blocked because merchant-account/KYC/live readiness and merchant-specific commercial terms require owner dashboard evidence. Sandbox tests are specified, not executed. No security sign-off is claimed.
