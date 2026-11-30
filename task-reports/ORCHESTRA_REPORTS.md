# ORCHESTRA — MASTER TASK & DECISION REPORT

**Document ID:** TT-REPORT-ORC-001 · **Version:** 1.0  
**Purpose:** Programme-level status, squad report intake, decision tracking and milestone acceptance.  
**Rule:** Append dated entries; do not erase historical reports. Update the current summary while preserving the activity log.

## Current programme snapshot

- Phase: ARCHITECTURE LOCK — ORCHESTRA RECONCILIATION.
- Implementation authorization: NOT GRANTED.
- Owner approval of integrated architecture: PENDING.
- Squad architecture handoffs: ALL FOUR RECEIVED (PRs #2–#5; open and unmerged).
- Shared API/database/payment/security contracts: RECONCILIATION IN PROGRESS.
- Current repository mismatch: README describes frontend-only jsPDF and no backend/database; VISION requires paid backend fulfilment and verified payment.
- Latest governance updates: main; squad architecture work remains isolated on four PR branches.

## Squad status

| Squad | Required report | Status | Latest report date | Orchestra reviewer |
|---|---|---|---|---|
| Backend + Database | BACKEND_DATABASE_REPORTS.md | RECEIVED — REVIEW IN PROGRESS | 2026-11-30 | Orchestra |
| UI/UX | UI_UX_REPORTS.md | RECEIVED — REVIEW IN PROGRESS | 2026-11-30 | Orchestra |
| Payments | PAYMENTS_REPORTS.md | RECEIVED — REVIEW IN PROGRESS | 2026-11-30 | Orchestra |
| Security | SECURITY_REPORTS.md | RECEIVED — REVIEW IN PROGRESS | 2026-11-30 | Orchestra |

## Master task register

| Task ID | Work | Owner | Status | Evidence / report |
|---|---|---|---|---|
| ORC-001 | Confirm vision baseline and conflicts | Orchestra | DONE | VISION.md inspected and planning baseline confirmed |
| BE-001..009 | Backend architecture handoff | Backend + Database | SUBMITTED — REVIEW IN PROGRESS | PR #5 and task report |
| UI-001..009 | UI/UX architecture handoff | UI/UX | SUBMITTED — REVIEW IN PROGRESS | PR #4 and task report |
| PAY-001..010 | Payments architecture handoff | Payments | SUBMITTED — REVIEW IN PROGRESS | PR #2 and task report; PAY-001 BLOCKED, PAY-008/009 PROPOSED |
| SEC-001..010 | Security architecture handoff | Security | SUBMITTED — REVIEW IN PROGRESS | PR #3 and task report; architecture-only status |
| ORC-002 | Reconcile squad handoffs | Orchestra | IN PROGRESS | PR #2–#5; cross-squad contract review |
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


# 2026-11-30 — Four squad handoffs received; Orchestra reconciliation started (Version 1.2)

## Squad submission intake
All four assigned architecture squads have submitted an open pull request against `main`. Orchestra has verified the PR metadata and changed-file lists. None has been merged.

| Squad | Task scope | PR | Branch | Intake status |
|---|---|---|---|---|
| Backend + Database | BE-001..BE-009 | [#5](https://github.com/chandravadiyaDeep/TellThem/pull/5) | `squad/backend-architecture` | RECEIVED — review in progress |
| UI/UX | UI-001..UI-009 | [#4](https://github.com/chandravadiyaDeep/TellThem/pull/4) | `squad/uiux-architecture` | RECEIVED — review in progress |
| Payments | PAY-001..PAY-010 | [#2](https://github.com/chandravadiyaDeep/TellThem/pull/2) | `squad/payments-architecture` | RECEIVED — review in progress |
| Security | SEC-001..SEC-010 | [#3](https://github.com/chandravadiyaDeep/TellThem/pull/3) | `squad/security-architecture` | RECEIVED — review in progress |

## Verified submission scope
- Backend PR adds BE-001..BE-009 architecture specifications, consolidated handoff and report update.
- UI/UX PR adds the UI architecture specification and report update.
- Payments PR adds payment architecture, Razorpay merchant-readiness checklist and report update.
- Security PR adds the security architecture/threat model and report update.
- All four PR descriptions explicitly state documentation-only scope. No application code, migrations, production configuration, live transactions or deployment are claimed.

## Orchestra task status update
| Task ID | Work | Previous | Current | Evidence |
|---|---|---|---|---|
| ORC-007 | Receive and inspect all four squad handoffs | NOT STARTED | IN PROGRESS | PR #2, #3, #4, #5; changed-file lists and architecture documents inspected |
| ORC-008 | Reconcile cross-squad API, data, payment, entitlement, referral, PDF and security contracts | NOT STARTED | IN PROGRESS | Initial contract comparison underway; issues below |
| ORC-009 | Publish integrated architecture and owner decision pack | NOT STARTED | NOT STARTED | Depends on ORC-008 completion |

## Initial cross-squad reconciliation findings — not final decisions
1. **Paid PDF bypass:** UI, Backend and Security agree the existing browser-side jsPDF full export/share path must be removed from the paid flow. This is a mandatory release gate.
2. **Price and commission:** All squads preserve INR 1,000 paise gross price and 350 paise / 35% gross commission. TellThem remainder is 650 paise before gateway fees, taxes, refunds and operating costs.
3. **Payment truth:** Backend, Payments and Security agree browser callbacks are not payment truth; provider-verified captured status and idempotent webhook processing must converge before entitlement.
4. **API contract:** Backend defines the canonical public prefix `/api/v1` and routes such as `POST /api/v1/orders`, `POST /api/v1/payments/verify`, and `POST /api/v1/webhooks/razorpay`. Payments diagrams also use abbreviated `/v1/orders` and `/payments/verify` forms. Orchestra must normalize these as one canonical route set and ensure no semantic mismatch.
5. **State vocabulary:** Backend separates order, payment attempt, entitlement, commission, refund, payout and webhook states. Payments also defines provider-specific payment/refund/dispute states. A single cross-squad enum/mapping table is still required; do not collapse these aggregates into one status.
6. **Anonymous recovery and transient content:** Backend proposes browser-local IndexedDB plus an encrypted server-side temporary content store with a proposed 24-hour TTL. Security requires no permanent answer/PDF storage and explicit encryption, access, deletion and logging controls. Owner/Security approval and a truthful recovery limitation remain open.
7. **Referral token transport:** Backend proposes a signed opaque token and prefers an HttpOnly cookie on a same-site custom domain. Security and Backend both flag GitHub Pages-to-default-Render cross-site cookie reliability. Production domain and approved fallback must be decided before implementation.
8. **Preview/editing:** UI proposes a partial preview (first two Q&A pairs as a candidate) and removing full-letter preview. Exact boundary remains owner-open. UI also changes full-letter editing to answer editing before preview; Backend requires a single canonical composition/fingerprint contract.
9. **Razorpay readiness:** Payments marks PAY-001 BLOCKED pending owner merchant/KYC/product approval, account access, actual pricing and settlement evidence. Public pricing research is not merchant confirmation.
10. **Security status:** Security's DONE statuses mean architecture documentation only. No runtime, RLS, penetration, backend, webhook sandbox or production security tests have been executed. No security sign-off exists.

## Owner decisions preserved as OPEN
- Preview boundary and whether any full-letter edit override is allowed.
- Production frontend/API domain and cookie/consent transport.
- Anonymous order/content recovery model, temporary store provider and TTL.
- Admin identity provider, MFA and role assignment.
- Razorpay merchant onboarding, actual fee schedule and settlement evidence.
- Refund/partial-refund/chargeback policy and commission reversal/recovery.
- Commission hold, minimum, payout cadence and payout rail.
- Retention, legal/privacy/GST/accounting review, support and incident ownership.

## Current gate
- Squad architecture submissions: RECEIVED.
- Orchestra review: IN PROGRESS.
- PR merge: NOT AUTHORIZED pending full review and owner gate.
- Application implementation: NOT AUTHORIZED.
- Live payments/production deployment: NOT AUTHORIZED.

## Next Orchestra actions
1. Complete detailed per-document review and validate all assigned task IDs/report evidence.
2. Build canonical API, entity/state, event, idempotency and trust-boundary matrices.
3. Resolve contradictions or return targeted changes to squads through PR reviews.
4. Publish integrated architecture and owner decision pack.
5. Obtain owner approval before any architecture merge or implementation phase as required by governance.


# 2026-11-30 — Orchestra architecture review and merge decision (Version 1.3)

## Review outcome
Orchestra reviewed the four documentation-only pull requests, their task reports and the core architecture specifications. The connected GitHub identity is the PR author, so GitHub rejected formal APPROVE reviews on those self-authored PRs (422: "Review Can not approve your own pull request"). Orchestra therefore recorded substantive review comments on each PR, then merged the four documentation-only handoffs under the owner's explicit delegation to make the approval decision.

| Squad | PR | Orchestra disposition | Squash merge commit |
|---|---|---|---|
| Backend + Database | [#5](https://github.com/chandravadiyaDeep/TellThem/pull/5) | ACCEPTED — documentation baseline | `05e0c01889a6b7c3c2fd234084d07af54228b6a6` |
| Payments | [#2](https://github.com/chandravadiyaDeep/TellThem/pull/2) | ACCEPTED — documentation baseline; PAY-001 blocked, PAY-008/009 proposed | `8ab5652c957bf7c1a75ff71ec51fa0f9151774bc` |
| Security | [#3](https://github.com/chandravadiyaDeep/TellThem/pull/3) | ACCEPTED — documentation baseline; no production security sign-off | `098b75a0d327f16d632b11bb917d664a896ebf10` |
| UI/UX | [#4](https://github.com/chandravadiyaDeep/TellThem/pull/4) | ACCEPTED — documentation baseline; owner decisions remain open | `8ed4b3d56fe744aa4b3dcf082bd9c381a7dd86d9` |

All four PRs were merged successfully. They contained architecture documents and squad report updates only. No application code, migrations, secrets, production configuration or deployment changes were merged.

## Integrated architecture
Created `docs/architecture/INTEGRATED_ARCHITECTURE.md` as the canonical cross-squad baseline. It consolidates:
- Locked product/commercial invariants.
- Canonical TellThem `/api/v1` routes and distinction from Razorpay's external API.
- Separate order/payment/entitlement/commission/refund/payout/webhook aggregates.
- Captured-payment gate and idempotent callback/webhook convergence.
- Referral attribution and same-site cookie constraint.
- Partial preview and server-side PDF/no-store/recovery contract.
- Database/RLS/privacy/security gates, squad ownership, delivery sequence and owner decision register.

## Integrated review conclusions
- The four squads are accepted as having completed their assigned architecture documentation. Their DONE statuses do not mean runtime implementation/tests are complete.
- The exact preview boundary, editing policy, production domain/cookie transport, transient content store/TTL, admin identity, creator active-state timing, refund/chargeback policy, payout policy, Razorpay merchant readiness, hosting/operations and legal/accounting matters remain OPEN.
- Payments PAY-001 remains BLOCKED pending merchant-specific evidence. PAY-008 and PAY-009 remain policy proposals.
- No CI/status checks were configured/reported for these documentation-only PRs; review was by source/document inspection.
- No implementation, migration, live payment, production deployment or launch authorization is granted.

## Orchestra task status
| Task ID | Work | Status | Evidence |
|---|---|---|---|
| ORC-007 | Receive and inspect all four squad handoffs | DONE | PR #2–#5 inspected |
| ORC-008 | Reconcile API/data/payment/referral/PDF/security contracts | DONE — baseline published | `docs/architecture/INTEGRATED_ARCHITECTURE.md` |
| ORC-009 | Publish integrated architecture and owner decision pack | DONE — owner decisions remain OPEN | Integrated architecture §12 |

## Next gate
The next stage is owner decision closure and implementation-ready ADR preparation. Application implementation remains NOT AUTHORIZED until the owner explicitly opens that phase. Live Razorpay/production deployment require separate release authorization.
