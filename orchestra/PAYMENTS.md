# SQUAD 3 — PAYMENTS
**Document ID:** TT-SQUAD-PAY-001 · **Version:** 1.0 · **Status:** Assignment / architecture handoff required

## Mission
Design a secure, auditable payment lifecycle for the ₹10 TellThem PDF unlock and the associated 35% influencer commission ledger. Razorpay is preferred, subject to merchant onboarding and configuration confirmation.

## Ownership
- Razorpay readiness assessment and integration design.
- Server-side order creation requirements and fixed ₹10 amount.
- Checkout handoff contract.
- Signature verification and provider status confirmation.
- Webhook signature verification, event processing and replay/idempotency design.
- Canonical payment lifecycle and failure/pending/refund/chargeback states.
- Commission calculation and financial ledger rules in coordination with Backend.
- Reconciliation, refunds and payout operations design.
- Sandbox test plan and production launch prerequisites.

## Explicit non-ownership
- Frontend payment-success authority.
- General database schema ownership (Backend owns schema; Payments specifies financial fields and constraints).
- Customer UX visual design.
- Security sign-off (Security reviews independently).
- Changing locked price or commission rate.

## Locked financial baseline
- Customer price: ₹10 gross per complete PDF.
- Influencer share: 35% of gross = ₹3.50 per eligible purchase.
- TellThem remainder: ₹6.50 before gateway fees, tax, refunds and operating expenses.
- No eligible attribution means no influencer commission.
- Failed/abandoned payments earn no commission.
- Refunded/charged-back purchases require commission reversal/adjustment.
- One eligible order creates at most one commission.
- Razorpay is preferred, not yet confirmed as production-ready.

## Assigned work packages

### Architecture lock
- PAY-001: Confirm merchant onboarding prerequisites, account readiness, supported payment methods, sandbox access and current pricing/settlement assumptions. Separate verified facts from assumptions.
- PAY-002: Define server-side fixed-price order creation and provider order mapping.
- PAY-003: Define payment state machine including created, pending/authorized, captured/paid, failed, cancelled/expired, refunded and disputed/chargeback states; map exact provider statuses.
- PAY-004: Define checkout handoff and frontend status-refresh contract with UI/UX and Backend.
- PAY-005: Define signature verification and independent provider status confirmation requirements.
- PAY-006: Define webhook verification, event allowlist, idempotency key, duplicate/out-of-order delivery and retry handling.
- PAY-007: Define commission eligibility, exact rounding/currency representation, ledger states, one-commission-per-order invariant and attribution reference.
- PAY-008: Define refund, partial refund, chargeback and commission reversal/negative-balance behaviour.
- PAY-009: Define payout workflow proposal, creator statements, reconciliation and audit evidence. Do not invent approved payout thresholds/schedules.
- PAY-010: Produce sandbox test matrix, operational runbook outline, risks and phased implementation plan.

### Later implementation (blocked until owner approval)
- PAY-011: Implement Razorpay sandbox integration and server-side verification.
- PAY-012: Implement verified webhook processing and replay-safe payment transitions.
- PAY-013: Integrate payment state with Backend entitlement and commission transaction boundaries.
- PAY-014: Implement refund/reconciliation operations and payout ledger interfaces.
- PAY-015: Complete sandbox-to-production readiness review; no live transaction before owner approval.

## Required contracts to coordinate
- Backend: order/payment tables and states, provider event persistence, idempotency, commission ledger constraints and entitlement event.
- UI/UX: checkout launch payload, pending/success/failure/cancel states, status polling/refresh and retry behaviour.
- Security: secret handling, signature verification, webhook endpoint exposure, replay protection, amount/currency tampering and audit logs.
- Orchestra/owner: actual provider fee schedule, tax treatment, refund policy, payout timing/minimum and merchant readiness.

## Required handoff contents
1. Merchant readiness checklist.
2. Payment sequence diagram.
3. Canonical state machine and provider-status mapping.
4. Order creation and signature verification contract.
5. Webhook verification and idempotency design.
6. Backend/UI interface contract.
7. Commission ledger rules and examples.
8. Refund/chargeback/reversal rules.
9. Reconciliation and payout operations.
10. Sandbox scenarios and acceptance criteria.
11. Open legal/tax/commercial questions and implementation plan.

## Acceptance criteria
- Client cannot set order amount or currency.
- Server creates order at locked ₹10 price.
- Frontend callback is never sufficient to unlock PDF.
- Signature is verified server-side and payment status is confirmed through trusted provider/backend evidence.
- Webhooks are verified, deduplicated and safe under retries/out-of-order arrival.
- Failed, abandoned or unpaid orders create no commission.
- Eligible paid order creates at most one ₹3.50 commission.
- Refund/chargeback has a defined ledger adjustment.
- Payment events and financial transitions are auditable without storing letter content.
- Payment and order reconciliation can identify missing/mismatched records.
- Live credentials and live charges remain disabled until merchant readiness and owner release approval.

## Risks / open questions
- Merchant account, KYC and live API credentials may not be ready.
- Actual Razorpay fee schedule and settlement deductions need verification.
- Indian GST/accounting treatment and creator payout obligations need professional review.
- Commission hold, minimum payout and payout frequency are PROPOSED in VISION, not locked.
- Partial refunds and chargebacks need explicit commercial/legal policy.
- Need Backend agreement on transaction boundaries and entitlement grant event.

## Handoff status
**Required:** submit `task-reports/PAYMENTS_REPORTS.md` with task IDs, status, evidence, blockers, decisions requested and next actions. No live payment or implementation during architecture lock.


# Execution Plan Addendum — Owner-controlled start
Planning version 1.1 · 2026-11-30  
State: ASSIGNED / READY — awaiting owner start instruction. Architecture and merchant-readiness assessment only; no live payment.

## Ordered work
1. PAY-001: Verify Razorpay merchant account/onboarding/KYC, product acceptance, sandbox/live readiness, supported payment methods, actual fees, settlement deductions and refund/chargeback terms. Separate verified facts from assumptions; never put secrets in docs.
2. PAY-002: Define fixed server-side order creation at ₹1,000 paise / INR; browser cannot set authoritative amount/currency.
3. PAY-003: Define canonical internal states and exact mapping to provider statuses; distinguish authorized from captured/paid.
4. PAY-004: Define checkout handoff and pending/failure/cancel/status-refresh contract with UI/UX and Backend.
5. PAY-005: Define checkout signature verification and trusted provider status confirmation.
6. PAY-006: Define raw-body webhook signature verification, event allowlist, deduplication, idempotency, retry and out-of-order handling.
7. PAY-007: Define 35% gross commission = ₹350 paise per eligible ₹10 order, integer paise/rounding, one commission per order and ledger lifecycle.
8. PAY-008: Define full/partial refund, dispute/chargeback and post-payout adjustment; identify owner/legal decisions.
9. PAY-009: Define internal-to-provider order/payment/refund/settlement reconciliation and creator payout evidence. Seven-day hold, ₹100 minimum and monthly payout remain PROPOSED.
10. PAY-010: Produce sandbox test matrix and implementation sequence; no live transactions.

## Required deliverables
Merchant readiness and fee evidence; payment sequence; canonical state machine/provider mapping; order creation/checkout/signature/status contract; webhook security/idempotency/replay specification; Backend/UI interface contract; commission examples and ledger lifecycle; refund/chargeback rules; reconciliation/payout runbook proposal; sandbox tests; risks and owner decisions.

## Dependencies
PAY-001 independent. PAY-002/003 align with Backend. PAY-004 aligns with UI/UX. PAY-005/006 require Security. PAY-007/008 align with Backend and owner policy. PAY-009 requires merchant settlement evidence and payout policy. PAY-010 consolidates.

## Reporting
Update task-reports/PAYMENTS_REPORTS.md after each task or blocker. Attach provider evidence and sandbox results without credentials. Final handoff addresses PAY-001..PAY-010 and labels unverified account facts honestly.

## Stop conditions
No live charge, refund, payout or production secret change. Escalate unknown merchant terms, legal/tax, refund and payout policies. No implementation until Orchestra reconciles handoffs and owner authorizes Stage 3.
