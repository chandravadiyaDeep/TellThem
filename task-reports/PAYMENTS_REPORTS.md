# PAYMENTS — TASK REPORTS

**Squad:** Payments  
**Report owner:** Squad 3  
**Status:** AWAITING FIRST HANDOFF  
**Rule:** Append dated updates. Preserve earlier entries. Never mark DONE without evidence.

## Current task status

| Task ID | Assigned work | Status | Evidence | Blocker / next action |
|---|---|---|---|---|
| PAY-001 | Razorpay merchant readiness and fees | NOT STARTED | — | Verify merchant status and current pricing |
| PAY-002 | Server-side fixed-price order creation | NOT STARTED | — | Coordinate Backend |
| PAY-003 | Payment state machine/provider mapping | NOT STARTED | — | Define canonical states |
| PAY-004 | Checkout/UI status contract | NOT STARTED | — | Coordinate UI/UX |
| PAY-005 | Signature and provider status verification | NOT STARTED | — | Security review |
| PAY-006 | Webhook verification/idempotency | NOT STARTED | — | Define replay/out-of-order behaviour |
| PAY-007 | Commission ledger rules | NOT STARTED | — | Preserve 35% gross calculation |
| PAY-008 | Refund/chargeback/reversal | NOT STARTED | — | Owner/legal policy decision |
| PAY-009 | Payout/reconciliation operations | NOT STARTED | — | Hold/minimum/frequency remain proposed |
| PAY-010 | Sandbox tests and implementation plan | NOT STARTED | — | Depends on prior contracts |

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
