# ORCHESTRA — MASTER TASK & DECISION REPORT

**Document ID:** TT-REPORT-ORC-001 · **Version:** 1.0  
**Purpose:** Programme-level status, squad report intake, decision tracking and milestone acceptance.  
**Rule:** Append dated entries; do not erase historical reports. Update the current summary while preserving the activity log.

## Current programme snapshot

- Phase: ARCHITECTURE LOCK.
- Implementation authorization: NOT GRANTED.
- Owner approval of final architecture: PENDING.
- Squad architecture handoffs: PENDING.
- Shared API/database/payment/security contracts: PENDING.
- Current repository mismatch: README describes frontend-only jsPDF and no backend/database; VISION requires paid backend fulfilment and verified payment.
- Documentation branch: `docs/orchestra-governance`.

## Squad status

| Squad | Required report | Status | Latest report date | Orchestra reviewer |
|---|---|---|---|---|
| Backend + Database | BACKEND_DATABASE_REPORTS.md | NOT RECEIVED | — | — |
| UI/UX | UI_UX_REPORTS.md | NOT RECEIVED | — | — |
| Payments | PAYMENTS_REPORTS.md | NOT RECEIVED | — | — |
| Security | SECURITY_REPORTS.md | NOT RECEIVED | — | — |

## Master task register

| Task ID | Work | Owner | Status | Evidence / report |
|---|---|---|---|---|
| ORC-001 | Confirm vision baseline and conflicts | Orchestra | IN PROGRESS | VISION.md inspected |
| BE-001..009 | Backend architecture handoff | Backend + Database | NOT STARTED | Pending |
| UI-001..009 | UI/UX architecture handoff | UI/UX | NOT STARTED | Pending |
| PAY-001..010 | Payments architecture handoff | Payments | NOT STARTED | Pending |
| SEC-001..010 | Security architecture handoff | Security | NOT STARTED | Pending |
| ORC-002 | Reconcile squad handoffs | Orchestra | BLOCKED | Awaiting four reports |
| ORC-003 | Owner architecture approval pack | Orchestra | NOT STARTED | Awaiting reconciliation |

## Decision register

| Decision ID | Topic | Status | Owner decision | Affected squads |
|---|---|---|---|---|
| ADR-001 | Existing client-side jsPDF migration/removal | OPEN | Pending | Backend, UI/UX, Security |
| ADR-002 | Render and Supabase production readiness | PROPOSED / OPEN | Pending confirmation | Backend, Security |
| ADR-003 | Razorpay merchant readiness and fee schedule | OPEN | Pending evidence | Payments |
| ADR-004 | Exact preview boundary | OPEN | Owner approval | UI/UX, Backend |
| ADR-005 | Admin authentication and roles | OPEN | Owner approval | Backend, UI/UX, Security |
| ADR-006 | Referral cookie/token persistence and consent | OPEN | Owner approval | Backend, UI/UX, Security |
| ADR-007 | PDF streaming vs short-lived authorized URL | OPEN | Architecture recommendation pending | Backend, Security, UI/UX |
| ADR-008 | Refund/cancellation policy | OPEN | Owner/legal review | Payments, Backend, UI/UX |
| ADR-009 | Commission hold/minimum/frequency | PROPOSED | Owner approval | Payments, Backend |
| ADR-010 | Legal, GST, accounting and creator payout treatment | OPEN | Professional review required | Payments, Owner |
| ADR-011 | Production domain and support contact | OPEN | Owner action | All |
| ADR-012 | Exact answer/session recovery after payment | OPEN | Architecture recommendation pending | Backend, UI/UX, Security |

## Dependency and blocker register

| ID | Blocker | Owner | Unblocks |
|---|---|---|---|
| BLK-001 | Four squad handoffs not yet received | All squads | ORC-002 |
| BLK-002 | Current frontend-only architecture conflicts with paid backend fulfilment | Backend + Orchestra | Target architecture |
| BLK-003 | Razorpay merchant readiness not confirmed | Owner + Payments | Payment implementation |
| BLK-004 | Legal/tax/refund decisions unresolved | Owner | Pilot commercial readiness |
| BLK-005 | Production domain/support owner unknown | Owner | Production release planning |

## Milestone gates

- M0 Product baseline: established in VISION.md; owner approval status must be confirmed.
- M1 Four squad specifications: pending.
- M2 Cross-squad reconciliation: blocked by M1.
- M3 Master architecture: pending owner approval.
- M4 API/database/payment/security contracts: pending.
- M5 Implementation authorization: not granted.
- M6 Integrated testing: not started.
- M7 Pilot readiness: not started.
- M8 10-influencer / 14-day pilot: not started.

## Required squad report review

For each incoming report, Orchestra checks:
1. All assigned task IDs addressed.
2. DONE items include evidence and reviewer.
3. Decisions are correctly labelled LOCKED / PROPOSED / OPEN / DEFERRED / REJECTED.
4. Cross-squad interfaces are explicit and consistent.
5. Security/privacy/financial implications are covered.
6. Risks and owner decisions are visible.
7. No implementation started without authorization.

## Activity log

### 2026-11-30 — Initial governance setup
- Inspected repository `VISION.md` and `README.md`.
- Confirmed README describes frontend-only React/Vite + jsPDF and no backend/database/auth.
- Identified material migration gap against paid backend-generated PDF and verified-payment vision.
- Created Orchestra and squad assignment/report structure on documentation branch.
- No application code, database migration or payment integration was implemented.

### New report entry template
Copy for every programme update:

#### YYYY-MM-DD — Update title
- **Source:** squad / owner / Orchestra
- **Tasks changed:** IDs
- **Status changes:** previous → new
- **Evidence:** links, test IDs, commit/PR, document section
- **Decisions required:** IDs and owner
- **Blockers:** IDs and accountable owner
- **Orchestra assessment:** accepted / changes requested / blocked
- **Next actions:** task, owner, due condition

## Owner decisions required next
1. Confirm whether `VISION.md` is the approved product baseline.
2. Review the open decisions after squad handoffs; do not decide technical trade-offs without their evidence.
3. Explicitly authorize implementation only after Orchestra presents the reconciled architecture.


# 2026-11-30 — Owner confirmation and execution plan (Version 1.1)

## Owner direction
The owner confirmed VISION.md is ready and requested the Orchestra planning package, squad assignments and reporting process. Orchestra treats the vision as the approved planning direction; the original VISION.md status line is left unchanged.

## Orchestra task status

| Task ID | Work | Status | Evidence |
|---|---|---|---|
| ORC-001 | Read VISION.md end-to-end: product, business, architecture, privacy, referral, payment, PDF, security, tests and pilot | DONE | Main-branch VISION.md reviewed in sequential line-range reads |
| ORC-002 | Inspect README and compare current product with vision | DONE | README confirms React/Vite, client-side jsPDF, browser storage, no backend/database/auth |
| ORC-003 | Assign all four squads and stable task IDs | DONE | Four squad briefs updated |
| ORC-004 | Define delivery stages and cross-squad dependencies | DONE | orchestra/ORCHESTRA.md §15.1 |
| ORC-005 | Define report cadence, evidence and completion criteria | DONE | Orchestra plan and four report registers |
| ORC-006 | Prepare common squad start prompt | DONE | Supplied in current conversation |
| ORC-007 | Review/reconcile four architecture handoffs | NOT STARTED | Awaiting owner instruction to start squads |
| ORC-008 | Publish integrated architecture and owner decision pack | NOT STARTED | Depends on four handoffs |

## Current programme state
- Vision review: COMPLETE.
- Orchestra planning package: COMPLETE.
- Squad work packages: READY / ASSIGNED.
- Squad architecture execution: NOT STARTED — awaiting owner start instruction.
- Application implementation: NOT AUTHORIZED.
- Live payment/production deployment: NOT AUTHORIZED.

## Master sequence
1. Owner sends common prompt to all four squad discussions.
2. Squads complete their assigned architecture handoffs in parallel and update their report file after every task.
3. Each squad submits a consolidated handoff.
4. Orchestra checks evidence and reconciles API/data/payment/security/UI contracts.
5. Orchestra presents ADRs, open questions and integrated architecture to owner.
6. Owner authorizes implementation.
7. Implementation follows the phased plan in orchestra/ORCHESTRA.md.
8. Integrated tests, security review, owner release approval and controlled pilot.

## Critical migration gap
README documents a frontend-only React/Vite app with jsPDF and no backend/database/auth. VISION requires server-side payment verification, persistent financial records, paid entitlement, backend PDF generation and affiliate commissions. The migration must explicitly disable/replace the client-side full-PDF bypass.

## Owner decisions after squad analysis
See the decision queue in orchestra/ORCHESTRA.md. Do not guess hosting readiness, Razorpay fees/merchant approval, preview boundary, admin authentication, referral storage/consent, PDF recovery, refunds, commission payout rules or legal/tax requirements.

## Next action
Owner: send the common squad prompt to all four squad discussions. Squad leads: begin only the architecture handoff in their own orchestra brief. No application code until Orchestra reconciles the handoffs and owner explicitly authorizes implementation.
