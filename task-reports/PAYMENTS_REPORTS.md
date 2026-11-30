# PAYMENTS — TASK REPORTS

**Squad:** Payments  
**Report owner:** Squad 3  
**Status:** ARCHITECTURE HANDOFF SUBMITTED — ORCHESTRA REVIEW PENDING  
**Rule:** Append dated updates. Preserve earlier entries. Never mark DONE without evidence.

## Current task status

| Task ID | Assigned work | Status | Evidence | Blocker / next action |
|---|---|---|---|---|
| PAY-001 | Razorpay merchant readiness and fees | BLOCKED | `docs/payments/RAZORPAY_MERCHANT_READINESS.md` | Public pricing researched; owner must verify account/KYC/product approval/merchant pricing/settlement settings |
| PAY-002 | Server-side fixed-price order creation | DONE | `docs/payments/PAYMENT_ARCHITECTURE.md` §5 | Backend acceptance and sandbox validation pending |
| PAY-003 | Payment state machine/provider mapping | DONE | `docs/payments/PAYMENT_ARCHITECTURE.md` §7 | Cross-squad enum reconciliation pending |
| PAY-004 | Checkout/UI status contract | DONE | `docs/payments/PAYMENT_ARCHITECTURE.md` §6 | Squad 1 and Squad 2 contract acceptance pending |
| PAY-005 | Signature and provider status verification | DONE | `docs/payments/PAYMENT_ARCHITECTURE.md` §8 | Independent Squad 4 review required; no security sign-off claimed |
| PAY-006 | Webhook verification/idempotency | DONE | `docs/payments/PAYMENT_ARCHITECTURE.md` §9 | Security review and later sandbox execution pending |
| PAY-007 | Commission ledger rules | DONE | `docs/payments/PAYMENT_ARCHITECTURE.md` §10, §13 | Backend schema/transaction acceptance pending |
| PAY-008 | Refund/chargeback/reversal | PROPOSED | `docs/payments/PAYMENT_ARCHITECTURE.md` §11 | Customer refund policy, creator recovery and accounting treatment require owner/legal approval |
| PAY-009 | Payout/reconciliation operations | PROPOSED | `docs/payments/PAYMENT_ARCHITECTURE.md` §12 | Payout rail, hold, minimum and cadence require owner approval; merchant settlement evidence unavailable |
| PAY-010 | Sandbox tests and implementation plan | DONE | `docs/payments/PAYMENT_ARCHITECTURE.md` §§16–20 | Test matrix is specified only; no sandbox execution performed in architecture phase |

## Required first handoff
- Merchant readiness evidence and fee assumptions.
- Payment sequence and state machine.
- Order creation and verification contract.
- Webhook security/idempotency design.
- UI/backend integration contract.
- Commission calculation/ledger examples.
- Refund/chargeback/reversal rules.
- Payout/reconciliation workflow.
- Sandbox test matrix, risks and implementation plan.

## Update template

### YYYY-MM-DD — Report version X.Y
- **Task ID(s):**
- **Status:** DONE / IN PROGRESS / BLOCKED / NOT STARTED / PROPOSED
- **Work completed:**
- **Evidence:** sandbox test, provider docs, PR/commit or document reference
- **Payment states/events affected:**
- **Financial impact:**
- **Dependencies:**
- **Decisions required from Orchestra/owner:**
- **Next actions and owner:**
- **Live payments enabled?:** NO (until separate release authorization)

## Orchestra review
- Reviewer:
- Review date:
- Result: ACCEPTED / CHANGES REQUESTED / BLOCKED
- Required corrections:
- Follow-up report reference:


# 2026-11-30 — Execution assignment status (Version 1.1)

Workstream: READY / ASSIGNED — awaiting owner start instruction. Payment implementation/live transactions: NOT AUTHORIZED.

Architecture handoff tasks are PAY-001 through PAY-010 in orchestra/PAYMENTS.md:
1. PAY-001 Razorpay merchant readiness and actual fee evidence.
2. PAY-002 fixed server-side ₹10 order creation.
3. PAY-003 canonical payment states/provider mapping.
4. PAY-004 checkout/UI status contract.
5. PAY-005 signature and provider status verification.
6. PAY-006 webhook verification, idempotency and replay handling.
7. PAY-007 commission ledger calculation/lifecycle.
8. PAY-008 refund/chargeback/reversal rules.
9. PAY-009 reconciliation and payout operations proposal.
10. PAY-010 sandbox test matrix and implementation plan.

After every task completion or blocker, append a dated entry with task ID, status, verified provider evidence (never secrets), state/event changes, financial impact, dependencies, owner decisions and next action. Submit a consolidated handoff after all tasks are addressed.

Current PAY-001..PAY-010 status: NOT STARTED. Next action: wait for the owner's common squad start prompt, then begin PAY-001. No live charge, refund, payout or production secret change is permitted.


# 2026-11-30 — Squad 3 architecture execution report (Version 1.2)

**Branch:** `squad/payments-architecture`  
**Base:** `main`  
**Architecture deliverables:**
- `docs/payments/PAYMENT_ARCHITECTURE.md`
- `docs/payments/RAZORPAY_MERCHANT_READINESS.md`

Provider documentation was researched on 2026-11-30. Repository was inspected on `main`; `README.md` confirms the current product is frontend-only with client-side jsPDF and no application backend/database. The master VISION and squad assignment were read from `main`. No application code was modified.

## Task-by-task completion records

### PAY-001 — Razorpay merchant readiness and fees
- **Status:** BLOCKED (public research completed; merchant-specific verification unavailable).
- **Work completed:** Reviewed Razorpay public India pricing, Orders API, refund API and settlement documentation. Recorded standard public pricing as 2% plus applicable GST, no standard setup/AMC fee, INR subunit order amount, documented minimum order and public T+2 settlement guidance. Added an explicit cost illustration, labelled non-binding.
- **Deliverable paths:** `docs/payments/RAZORPAY_MERCHANT_READINESS.md`; `docs/payments/PAYMENT_ARCHITECTURE.md` §3.
- **Technical decisions/rationale:** Do not infer merchant KYC, business-category acceptance, live activation, enabled payment methods, account-specific pricing or settlement terms from public pages. No dashboard access or owner evidence was available.
- **Tests/evidence:** Public provider pages reviewed; no merchant login or sandbox transaction performed.
- **Dependencies:** Project owner must provide non-secret dashboard evidence/confirmations; do not upload PAN, bank account numbers, credentials or other sensitive documents to GitHub.
- **Risks/unresolved:** Merchant account may not be activated; actual fees/promotions/settlement deductions may differ from public headline.
- **Next action/owner:** Owner confirms KYC/product approval/test-mode access and actual commercial/settlement terms. PAY-001 remains BLOCKED until then.

### PAY-002 — Server-side fixed-price order creation
- **Status:** DONE (architecture deliverable).
- **Work completed:** Specified Razorpay Orders API request, internal endpoint contract, ₹1,000 paise/INR server-side pricing, unique receipt, opaque notes, response contract, timeout recovery and duplicate-create controls.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §5 and §13.
- **Technical decisions/rationale:** One Razorpay order per internal TellThem order; multiple payment attempts can be associated with that provider order while it remains unpaid. Do not blindly create a second provider order after an uncertain timeout.
- **Tests/evidence:** Contract and provider API documentation reviewed; no API request executed.
- **Dependencies:** Squad 1 must accept order mapping, local creation intent, uniqueness and recovery interfaces.
- **Risks/unresolved:** Receipt-based recovery path and provider lookup behaviour must be proven in sandbox.
- **Next action/owner:** Squad 1 contract review; later sandbox verification by Payments.

### PAY-003 — Payment state machine/provider mapping
- **Status:** DONE (architecture deliverable).
- **Work completed:** Defined separate payment, refund, dispute and fulfilment dimensions; mapped provider order/payment states; documented transition invariants, captured-vs-authorized distinction and out-of-order event handling.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §7.
- **Technical decisions/rationale:** A failed payment attempt does not necessarily fail the internal order; captured payment is immutable historical evidence; refunds/disputes are separate lifecycle records.
- **Tests/evidence:** Provider Orders and webhook event documentation reviewed; no state-machine tests executed.
- **Dependencies:** Squad 1 must align canonical enums and transaction transition service.
- **Risks/unresolved:** Final enum names and edge-case semantics require Orchestra reconciliation.
- **Next action/owner:** Squad 1/Orchestra contract review.

### PAY-004 — Checkout/UI status contract
- **Status:** DONE (architecture deliverable).
- **Work completed:** Defined checkout launch payload, callback verification request, backend verification response, customer-safe status endpoint and retry/recovery rules.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §6.
- **Technical decisions/rationale:** Frontend callback is only a verification input; browser closure is recovered through webhook/status lookup; unresolved payment must not prompt a duplicate charge.
- **Tests/evidence:** API contracts documented; no frontend/backend integration tests executed.
- **Dependencies:** Squad 2 accepts UI states and callback contract; Squad 1 accepts status API and secure opaque reference.
- **Risks/unresolved:** Secure customer recovery capability and answer-state persistence must be reconciled with Backend/Security.
- **Next action/owner:** Squad 1 + Squad 2 interface review.

### PAY-005 — Signature and provider status verification
- **Status:** DONE (design only; independent review pending).
- **Work completed:** Specified checkout HMAC-SHA256 input and key, constant-time comparison, persisted-order binding and subsequent provider payment fetch with exact payment/order/amount/currency/captured checks.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §8 and §14.
- **Technical decisions/rationale:** A valid checkout signature authenticates callback parameters but does not prove capture. No PDF entitlement without provider-confirmed captured status.
- **Tests/evidence:** Provider signature and payment verification documentation reviewed; no code or tests executed.
- **Dependencies:** Squad 4 must independently review implementation/security controls; Squad 1 provides persisted provider order mapping.
- **Risks/unresolved:** Secret storage, rotation and implementation details require Security review.
- **Next action/owner:** Squad 4 threat-model and review during implementation phase.

### PAY-006 — Webhook verification/idempotency
- **Status:** DONE (design only; independent review pending).
- **Work completed:** Defined raw-body HMAC verification, event allowlist, durable inbox, provider event ID uniqueness, account/environment scoping, worker/outbox processing, retry handling and out-of-order protection.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §9 and §14.
- **Technical decisions/rationale:** Event-level deduplication alone is insufficient because different event types can describe the same payment. Add payment-level, fulfilment-level and commission-level idempotency.
- **Tests/evidence:** Provider webhook/event documentation reviewed; no webhook endpoint or fixtures executed.
- **Dependencies:** Squad 1 owns inbox/outbox persistence; Squad 4 reviews raw body, replay, rotation and endpoint security.
- **Risks/unresolved:** Merchant dashboard event catalogue, replay availability and secret rotation operational details require confirmation.
- **Next action/owner:** Squad 1 schema review and Squad 4 security review.

### PAY-007 — Commission ledger rules
- **Status:** DONE (architecture deliverable).
- **Work completed:** Defined exact 350-paise commission on 1,000-paise gross price, 35% gross basis, integer-paise handling, eligibility/attribution, unique purchase accrual, ledger states and cumulative partial-refund rounding.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §10 and §13.
- **Technical decisions/rationale:** Commission is based on gross selling price, not net settlement; one eligible internal order can accrue at most one commission; corrections use append-only compensating entries.
- **Tests/evidence:** Arithmetic independently checked; no ledger code or concurrency tests executed.
- **Dependencies:** Squad 1 owns attribution and commission ledger/transaction; owner must approve hold/minimum/payout policy.
- **Risks/unresolved:** Partial-refund accounting/tax treatment and creator recovery terms require owner/accountant/legal approval.
- **Next action/owner:** Squad 1 contract review; owner decision on payout policy.

### PAY-008 — Refund/chargeback/reversal
- **Status:** PROPOSED (technical lifecycle defined; commercial policy unresolved).
- **Work completed:** Defined refund states/records, full and partial refund tracking, cumulative reversal, failed/pending refund handling, dispute lifecycle, commission freeze/reversal/recovery and evidence requirements.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §11.
- **Technical decisions/rationale:** Refunds and disputes must not delete the original capture or commission; a final reversal follows processed refund/dispute outcome, not a mere refund request.
- **Tests/evidence:** Provider refund and dispute event documentation reviewed; no refund/dispute test performed.
- **Dependencies:** Squad 1 ledger and refund schema; owner/legal/accountant policy approval; Squad 4 evidence/privacy review.
- **Risks/unresolved:** Customer refund window/eligibility, partial refund policy, post-payout recovery and accounting/tax treatment.
- **Next action/owner:** Owner obtains legal/accounting review and approves policy; Backend aligns ledger mechanics.

### PAY-009 — Payout/reconciliation operations
- **Status:** PROPOSED (reconciliation and manual payout workflow defined).
- **Work completed:** Defined separate order/payment, refund/dispute and settlement reconciliation; exception classes; daily workflow; settlement fields; manual reviewed creator payout proposal and audit evidence.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §12 and §17.
- **Technical decisions/rationale:** Captured payment is not bank settlement. Reconciliation is read-only by default; corrections require audited adjustments. Do not assume RazorpayX/Route or automatic payouts.
- **Tests/evidence:** Public settlement documentation reviewed; no merchant settlement report or UTR available.
- **Dependencies:** Squad 1 financial records; owner chooses payout rail and approves thresholds/schedule; merchant dashboard supplies actual settlement data.
- **Risks/unresolved:** Actual T+n, fee/tax deductions, reserves, settlement adjustments, payout method and creator tax compliance.
- **Next action/owner:** Owner supplies merchant settlement evidence and approves payout policy; Backend defines payout ledger schema.

### PAY-010 — Sandbox tests and implementation plan
- **Status:** DONE (test plan specified; tests not executed).
- **Work completed:** Added 30 sandbox scenarios covering order creation, tampering, callback signature, capture, webhook duplicates/order, worker recovery, refunds, disputes, commissions, fulfilment and settlement. Added runbook outline, failure matrix and post-approval implementation sequence.
- **Deliverable paths:** `docs/payments/PAYMENT_ARCHITECTURE.md` §§15–20.
- **Technical decisions/rationale:** Test plan distinguishes provider retries, webhook redelivery and customer checkout retry as separate idempotency boundaries.
- **Tests/evidence:** Test matrix reviewed for coverage; no sandbox credentials/account available and no tests executed.
- **Dependencies:** PAY-001 owner test-mode access; Backend, UI/UX and Security implementation contracts.
- **Risks/unresolved:** All test cases remain unexecuted; no claim of integration readiness.
- **Next action/owner:** Execute only after architecture reconciliation and explicit owner implementation authorization.

## Consolidated squad handoff

- **Payment lifecycle:** See architecture §§4, 7 and 15.
- **Provider APIs/events:** §§3, 5, 8, 9 and 11.
- **Backend integration requirements:** §§5, 7, 10, 13 and 18.
- **UI/UX contract:** §6 and §18.
- **Security requirements:** §§8, 9 and 14; Security sign-off is not claimed.
- **Refund/chargeback:** §11.
- **Reconciliation/payout:** §12.
- **Risks/owner decisions:** §19.
- **Sandbox plan/acceptance criteria:** §§16 and 21.

**Readiness for Orchestra review:** YES — documentation is submitted for architecture reconciliation, with PAY-001 blocked on owner merchant evidence and PAY-008/PAY-009 remaining proposals pending policy decisions. Cross-squad acceptance and Security review are pending. Sandbox tests have not run.

**Implementation/live payments enabled?: NO.** No credentials, migrations, application code, live charges, refunds, payouts or deployments were performed.
