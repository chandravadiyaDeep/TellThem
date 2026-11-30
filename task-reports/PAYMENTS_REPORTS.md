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
