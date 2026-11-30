# BE-005 — Transaction Boundaries, State Machines and Idempotency

**Squad:** Backend + Database  
**Status:** PROPOSED — payment/refund states require Squad 3 reconciliation  
**Date:** 2026-11-30  
**Implementation:** Not started

## 1. Financial invariants

1. V1 order price is ₹10 gross = 1,000 paise, INR.
2. Eligible creator commission is 35% of gross = 350 paise.
3. TellThem remainder is 650 paise before gateway fees, taxes, refunds and operating expenses.
4. No attribution means no commission.
5. Failed or abandoned payments earn no commission.
6. One eligible paid order creates at most one commission.
7. Refund/chargeback requires a compensating commission adjustment.
8. Paid orders retain a durable fulfilment entitlement until policy revokes/expires it.
9. Frontend success is not payment evidence.
10. Financial history is not deleted to correct a later event.

Money formula for V1:

    gross_paise = 1000
    commission_rate_basis_points = 3500
    commission_paise = gross_paise * 3500 / 10000 = 350
    tellthem_share_paise = gross_paise - commission_paise = 650

Use integer arithmetic only. The V1 fixed price produces an exact result. If price/rate changes in a future version, rounding policy requires a separate approved decision.

## 2. Separate state aggregates

Do not overload one status field for the entire purchase.

- Order: commercial purchase lifecycle.
- Payment attempt: provider transaction lifecycle; multiple attempts may exist per order.
- Fulfilment entitlement: authorization to generate/retry the full PDF.
- Commission: affiliate earning eligibility and settlement lifecycle.
- Commission ledger: immutable financial effects.
- Refund: provider refund lifecycle.
- Payout: creator settlement batch lifecycle.
- Webhook event: provider event receipt and processing lifecycle.

## 3. Order state machine (proposal)

    stateDiagram-v2
      [*] --> created
      created --> payment_pending
      payment_pending --> paid: verified capture
      payment_pending --> expired: checkout expiry
      payment_pending --> cancelled: confirmed cancellation
      paid --> partially_refunded: partial refund confirmed
      paid --> refunded: full refund confirmed
      paid --> disputed: chargeback/dispute opened
      partially_refunded --> refunded: remaining amount refunded
      partially_refunded --> disputed: dispute opened
      disputed --> paid: dispute won / provider confirms
      disputed --> refunded: dispute lost / refund settled
      expired --> [*]
      cancelled --> [*]

Order status is not a payment attempt status. A failed attempt should not necessarily make the order terminal; the customer may retry another attempt until the order expiry policy. Canonical order enum and allowed transitions require Payments/Orchestra agreement.

## 4. Payment attempt state machine (Squad 3 mapping required)

    stateDiagram-v2
      [*] --> created
      created --> pending
      pending --> authorized
      pending --> captured
      pending --> failed
      pending --> cancelled
      pending --> expired
      authorized --> captured
      authorized --> failed
      captured --> partially_refunded
      captured --> refunded
      captured --> disputed
      partially_refunded --> refunded
      partially_refunded --> disputed
      disputed --> captured: dispute won
      disputed --> refunded: dispute lost

Important distinctions:
- Authorized is not necessarily captured; V1 PDF entitlement requires provider-confirmed captured/paid state.
- A provider timeout is UNKNOWN, not FAILED.
- A frontend callback is a verification request, not state authority.
- Stale failure/authorization events must never downgrade a confirmed capture.
- Provider-specific statuses and event names are owned by Squad 3.

## 5. Fulfilment entitlement state machine

    stateDiagram-v2
      [*] --> inactive
      inactive --> active: verified captured payment
      active --> revoked: full refund / chargeback policy
      active --> expired: approved entitlement expiry policy
      revoked --> [*]
      expired --> [*]

Entitlement is not consumed by a successful download because VISION requires retry/recovery. A generation attempt does not decrement or destroy paid entitlement. Partial refund treatment is OPEN. Entitlement creation is idempotent with UNIQUE(order_id).

## 6. Commission state machine

    stateDiagram-v2
      [*] --> pending: eligible captured order
      pending --> approved: owner-approved eligibility/hold rule
      pending --> reversed: refund/fraud reversal
      approved --> paid: payout transfer confirmed
      approved --> reversed: refund/chargeback
      paid --> reversed: later reversal; preserve paid ledger history
      reversed --> [*]

Allowed VISION statuses: pending, approved, reversed, paid. Do not add a new locked status without Orchestra approval.

- Pending means earned/recorded but not yet available for payout.
- Approved means eligible for payout under the owner-approved review policy.
- Paid means included in a completed, evidenced payout.
- Reversed means the commission was invalidated; if it was already paid, a negative recovery entry is required and the original paid entry remains.
- Seven-day hold, ₹100 minimum and monthly payout are PROPOSED in VISION, not locked. Do not encode them as final behaviour until owner approval.

## 7. Payout state machine

    stateDiagram-v2
      [*] --> draft
      draft --> approved: admin review
      approved --> processing: transfer initiated
      processing --> paid: external transfer confirmed
      processing --> failed: transfer failure confirmed
      failed --> approved: retry after reconciliation
      draft --> cancelled
      approved --> cancelled

A payout preview is read-only. Creating a payout batch reserves exact commission items but does not mark them paid. Only external transfer evidence moves the payout to paid and commissions to paid. A manual "mark paid" action requires a provider/bank reference and audit reason.

Payout timing, minimum, execution method and dual-approval requirement remain OPEN/PROPOSED.

## 8. Webhook event state machine

    stateDiagram-v2
      [*] --> received
      received --> verified
      received --> ignored: unsupported event
      verified --> processing
      processing --> processed
      processing --> failed
      failed --> processing: provider retry / controlled replay
      verified --> ignored: no business effect

Signature verification occurs before business processing. The event's provider ID is unique. Unsupported but valid events can be recorded as ignored. Invalid signatures are rejected and should not be trusted or inserted as verified events.

## 9. Payment capture transaction boundary

Squad 3 verifies provider evidence outside the database transaction and passes a typed, trusted internal event to Squad 1. Squad 1 then performs the following in one PostgreSQL transaction:

    BEGIN;

    1. INSERT webhook event using UNIQUE(provider, provider_event_id).
       If duplicate and already processed: return prior result/no-op.
    2. SELECT order FOR UPDATE.
    3. SELECT payment attempt FOR UPDATE or create idempotently.
    4. Validate provider/order/payment mapping.
    5. Validate amount_paise = 1000 and currency = INR.
    6. Apply monotonic payment transition (never downgrade captured).
    7. Set order paid only on confirmed capture.
    8. INSERT fulfilment entitlement ON CONFLICT(order_id) DO NOTHING.
    9. If order has valid snapshotted attribution:
         INSERT commission ON CONFLICT(order_id) DO NOTHING.
       If inserted:
         INSERT commission ledger earning entry with unique idempotency key.
    10. Mark webhook event processed.
    11. COMMIT;

All business effects either commit together or roll back together. The event is not acknowledged as successfully processed until the durable transaction succeeds, unless a separately approved durable inbox/worker architecture is introduced. A transient DB failure should cause safe provider retry.

### Checkout verification race

A browser verification request and provider webhook may arrive concurrently for the same capture. Both pass through the same normalized event application service and the same unique provider payment/event constraints. The order row lock and unique commission constraint make the second operation a no-op for already-applied financial effects.

### External provider order creation

PostgreSQL and Razorpay cannot share one ACID transaction. Use an order-creation operation record/idempotency key:
1. Create internal order in a transaction.
2. Call Squad 3 adapter using stable operation reference.
3. Persist provider order reference.
4. If network outcome is uncertain, query/retry using the same provider idempotency semantics where available; never create an additional charge blindly.
5. If provider order creation cannot be reconciled, leave internal order in a recoverable pending/creation-error state and expose safe retry/status handling.

Exact adapter idempotency support must be confirmed by Squad 3.

## 10. Refund and chargeback transaction

For a verified refund event:
1. Deduplicate provider refund/event reference.
2. Lock payment, order, entitlement and commission rows.
3. Verify refund belongs to payment and amount is positive.
4. Ensure cumulative successful refunds do not exceed captured amount.
5. Apply refund state and order partial/full refund state.
6. Apply entitlement revocation only according to approved full/partial refund policy.
7. Insert compensating commission ledger entry exactly once.
8. If commission is not paid, adjust/reverse its available balance/status.
9. If commission is already paid, preserve historical payout and create a negative recovery balance/ledger entry.
10. Mark event processed and commit.

Partial refund commission treatment is not locked. Options include proportional reversal based on refunded gross or full commission reversal for any refund. Payments and owner/legal must select the policy before implementation. Never guess.

Chargeback/dispute events must have separate dispute status and external reference. Do not equate dispute opened with refund completed; entitlement/commission suspension policy requires Payments and owner agreement.

## 11. Commission ledger semantics

The commission aggregate is a state projection. The append-only ledger is the financial history.

Example for one eligible order:

| Entry | Amount delta |
|---|---:|
| Eligible commission earned | +350 paise |
| Approved | 0 (state/audit event; optional financial entry) |
| Payout settled | -350 paise from payable balance |
| Later post-payout full reversal | +350 paise recovery due / negative payable balance convention |

The exact sign convention must be consistent. Recommended ledger convention: positive = amount owed to affiliate; payout settlement is negative; refund reversal is negative against earned payable; if already paid, record a separate affiliate recovery receivable rather than rewriting the settled entry. The financial report must distinguish payable from recovery receivable.

No ledger row is edited or deleted. A correction is a new entry with a reason and source reference.

## 12. Idempotency and uniqueness matrix

| Operation | Idempotency guard |
|---|---|
| Order create | Idempotency-Key + request fingerprint + UNIQUE key |
| Provider order creation | Stable internal order/operation reference; provider support to be confirmed |
| Payment capture | Unique provider payment ID + locked order |
| Webhook | UNIQUE(provider, provider_event_id) |
| Entitlement grant | UNIQUE(order_id) |
| Commission creation | UNIQUE(order_id) |
| Commission ledger entry | UNIQUE(idempotency_key) |
| Refund | Unique provider refund ID + event ID |
| Payout creation | Idempotency-Key + unique payout reference |
| Payout allocation | Unique active allocation per commission |
| Admin adjustment | Idempotency-Key + audit event + reason |
| PDF attempt | Unique fulfilment_attempt_id per order; no financial side effect |

Same idempotency key and same request fingerprint returns the original operation result. Same key with a different fingerprint returns 409 Conflict. A timeout does not prove failure; query durable state before retrying.

## 13. Concurrency controls

- Lock order row before applying payment, refund or entitlement transition.
- Lock commission row before approval/reversal/payout allocation.
- Use SELECT ... FOR UPDATE for financial aggregates.
- Use partial unique indexes and unique constraints as final race guards.
- Use transaction-level advisory locks for last-click updates keyed by browser token hash.
- Payout batch creation selects eligible commissions with row locks and SKIP LOCKED (or equivalent serializable transaction) to prevent overlapping batches.
- Keep transactions short; never call Razorpay or render a PDF while holding financial DB locks.
- Define bounded transaction retry for serialization/deadlock errors; retry the whole transaction with same idempotency key.
- Do not use process-local locks as the only protection across multiple Render instances.
- Use UTC server timestamps; do not trust browser click time or provider payload timestamps without verification.

### Payout allocation refinement

Payout item history must support a failed batch being released and later reallocated without deleting audit evidence. Proposed payout_items therefore needs an allocation_state (reserved, settled, released) and a partial unique index allowing only one active reserved/settled allocation per commission. This refines the initial simple UNIQUE(commission_id) schema proposal and requires BE-003 update/Orchestra review.

## 14. Reconciliation

Reconciliation is a read/compare workflow; it must not blindly mutate paid states.

Compare:
- Internal order vs provider order reference.
- Internal payment attempt vs provider payment ID/status/amount/currency.
- Captured provider payment vs internal paid order and entitlement.
- Provider refund vs internal refund and commission adjustment.
- Internal commissions vs eligible captured attributed orders.
- Payout batch/items vs external transfer evidence.
- Webhook events vs provider event history where available.

Mismatch cases create an operational alert/case. Automatic repair may only apply a deterministic verified transition and must be idempotent/audited. Ambiguous cases require human review.

## 15. Acceptance criteria for BE-005

- Separate order, payment, entitlement, commission, payout and webhook state models are documented.
- Payment captured is distinct from authorized.
- All financial operations have idempotency and database uniqueness.
- Payment capture and commission creation are atomic in PostgreSQL.
- Concurrent webhook and verification paths cannot duplicate commission.
- Stale events cannot downgrade captured payment.
- Refunds and chargebacks create compensating history.
- Post-payout reversal preserves historical paid evidence.
- Payout allocation cannot double-settle a commission.
- Provider calls/PDF rendering are outside financial DB transactions.
- Payment/refund enums and final payout rules remain pending cross-squad/owner agreement.
