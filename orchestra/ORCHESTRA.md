# TELLTHEM ORCHESTRA — MASTER GOVERNANCE & DELIVERY CONTROL

**Document ID:** TT-ORCH-001  
**Version:** 1.0  
**Status:** Proposed operating baseline; owner approval required  
**Phase:** ARCHITECTURE LOCK  
**Repository:** chandravadiyaDeep/TellThem  
**Master authority:** Project owner  
**Programme owner:** TellThem Orchestra

## 1. Purpose and authority

This folder is the working control centre for TellThem. This document governs the four permanent squads, assignments, dependencies, reporting, change control, architecture approval, milestones and release gates.

Authority order:
1. Explicit project-owner decisions.
2. Approved `VISION.md`.
3. Owner-approved Orchestra architecture decisions and ADRs.
4. Approved squad specifications and contracts.
5. Implementation details.

The existing repository file is `VISION.md` (uppercase). It is the product source of truth. If it conflicts with this folder, record the conflict; do not silently overwrite either document.

## 2. Product baseline — LOCKED

- Product: personalised romantic letter built from exactly seven personalised questions.
- Customer creates the letter for free and sees a partial preview.
- ₹10 unlocks the complete downloadable PDF.
- Influencer commission: 35% of gross selling price = ₹3.50 on an eligible ₹10 purchase.
- TellThem remainder: ₹6.50 before payment fees, taxes, refunds and operating costs; it is not net profit.
- Unique influencer referral link.
- Last eligible click attribution, 30-day window, same browser/device.
- Customer account is not required.
- Pilot: 10 influencers for 14 days; target 100 verified paid PDFs.
- Customer answers and PDF content are not permanently stored by default.
- Full PDF is delivered only after server-side verified payment.

No squad may change these values or product scope without a written change request and explicit owner approval.

## 3. Four permanent squads

There are exactly four implementation squads. They are permanent and cannot be added, removed, merged or renamed without explicit owner instruction.

| Squad | Owns | Must not independently own |
|---|---|---|
| Backend + Database | FastAPI, business rules, PostgreSQL, APIs, referral/commission data contracts, PDF service | Payment provider policy, visual design |
| UI/UX | Customer, creator and admin experience; frontend requirements and UI states | Payment truth, backend authorization |
| Payments | Razorpay integration design, order/payment lifecycle, signatures, webhooks, refunds, reconciliation, commission financial rules | General DB ownership, frontend success authority |
| Security | Threat model, privacy, trust boundaries, access controls, security review and security acceptance | Product-wide scope changes |

Orchestra is the central programme and architecture authority, not a fifth implementation squad.

## 4. Orchestra accountability and responsibility

Orchestra is accountable for:
- Maintaining a coherent master architecture and decision log.
- Translating VISION.md into work packages and assigning each package to one accountable squad.
- Maintaining cross-squad API, database, event and operational contracts.
- Identifying dependencies, sequencing work and tracking blockers.
- Reviewing every squad handoff for completeness and conflicts.
- Resolving technical conflicts or escalating product/business choices to the owner.
- Maintaining project status, test gates, release gates and evidence of completion.
- Preventing duplicate, conflicting, premature or out-of-scope work.
- Recommending whether a milestone is ready to pass.

Orchestra must not claim work is complete without evidence. Orchestra cannot guarantee sales, influencer participation, payment-provider approval, legal compliance or external service availability. Those outcomes require owner action and external parties. Orchestra remains accountable for surfacing dependencies and not misrepresenting them.

## 5. Operating rules

1. Current phase is ARCHITECTURE LOCK. No application implementation, production configuration change or repository code change is authorized by these documents.
2. Documentation work requested by the owner is permitted.
3. Every squad reads `VISION.md`, this file and its own squad brief before work.
4. Squads work independently and cannot assume they have read another squad's conversation.
5. Every cross-squad dependency must be stated explicitly in handoffs.
6. A proposal affecting another squad is labelled PROPOSED until Orchestra reconciles it.
7. Product-wide changes require owner approval.
8. API, database, payment and security contracts must be agreed before implementation.
9. The browser is untrusted; payment success and PDF entitlement are backend decisions.
10. Customer answers and letter content must not enter logs, analytics, affiliate reports or permanent business records by default.
11. Each completed task must have evidence: document section, test result, reviewed PR/commit, or owner decision.
12. Do not add microservices, queues, customer accounts, AI features or other V1-excluded features without approved change control.

## 6. Repository and documentation conventions

- `VISION.md`: product vision and V1 scope.
- `orchestra/`: central instructions and squad work assignments.
- `task-reports/`: append-only squad progress and completion reports.
- Squad files in `orchestra/` are assignments/specification targets, not evidence that the squad has completed the work.
- Reports must distinguish DONE, IN PROGRESS, BLOCKED, NOT STARTED and PROPOSED.
- Never report an item DONE without evidence and reviewer.
- Use ISO dates (YYYY-MM-DD), stable task IDs and explicit document versions.
- Do not put secrets, API keys, customer answers, payment credentials or personal customer data in Markdown reports.

## 7. Programme work breakdown and assignments

### Phase 0 — Architecture lock (current)

| Task | Accountable squad | Contributors | Deliverable / exit evidence |
|---|---|---|---|
| ORC-001 Confirm VISION baseline and conflicts | Orchestra | All | Baseline register; owner confirmation |
| BE-001 Inspect current frontend/backend reality | Backend + Database | Security, UI/UX | Current-state architecture and gap list |
| BE-002 Define data model and transaction boundaries | Backend + Database | Payments, Security | ERD, data dictionary, retention map |
| BE-003 Define REST API contracts | Backend + Database | UI/UX, Payments, Security | Versioned API contract |
| UI-001 Define end-to-end customer journeys | UI/UX | Backend, Payments | Screen flow and state matrix |
| UI-002 Define frontend/backend interaction contract | UI/UX | Backend, Security | Request/response and error-state map |
| PAY-001 Define payment state machine | Payments | Backend, Security, UI/UX | Payment sequence and state transition table |
| PAY-002 Define commission/refund/reconciliation rules | Payments | Backend, owner | Financial ledger rules and open commercial items |
| SEC-001 Threat model and trust boundaries | Security | All | Threat model and mitigation requirements |
| SEC-002 Privacy, retention and authorization requirements | Security | Backend, UI/UX | Data classification and access matrix |
| ORC-002 Reconcile all squad handoffs | Orchestra | All | Conflict register and approved contracts |
| ORC-003 Publish implementation-ready plan | Orchestra | All | Approved architecture pack; owner authorization |

### Phase 1 — Technical foundation (only after owner authorization)

Backend: FastAPI service skeleton, configuration model, database migrations, health/readiness endpoints, structured redacted logging, CI tests.  
UI/UX: frontend integration foundation, API client contract, routing and accessible global states.  
Payments: provider sandbox configuration plan and test fixtures; no live charges until explicitly approved.  
Security: secrets controls, CORS policy review, dependency/security checks, baseline rate limits and access-control tests.  
Orchestra: verify environment separation, migration rollback plan and test evidence.

### Phase 2 — Core business engine

Backend owns influencer records, referral resolution, order records, entitlement model, commission ledger integration and admin APIs.  
Payments owns payment orchestration contract, provider adapters only if justified, webhook event processing rules and reconciliation.  
UI/UX owns the customer flow, preview/paywall/checkout states and operational admin screens as approved.  
Security reviews authorization, referral abuse, data minimization and audit trails.

### Phase 3 — Paid PDF fulfilment

Backend owns deterministic letter assembly, backend PDF generation, entitlement checks, transient content handling and safe retry.  
UI/UX owns preview consistency, payment pending/success/failure and download retry experience.  
Payments owns verified payment-to-entitlement handoff and refund/chargeback event semantics.  
Security validates unpaid access denial, leakage prevention, cache headers and temporary data disposal.

### Phase 4 — Pilot readiness and controlled pilot

All squads provide evidence for their acceptance criteria. Orchestra owns integrated test review, operational readiness, pilot scorecard and recommendation. Owner approves pilot start. Pilot constraints remain 10 influencers, 14 days and 100 paid PDFs target.

## 8. Critical current-state mismatch to resolve

The repository README currently describes a frontend-only implementation using jsPDF, React state/sessionStorage and no application backend, database or authentication. VISION.md requires a backend-generated PDF, paid unlock, verified payment, affiliate attribution and persistent financial records.

This is a material migration from the current free client-side experience. Backend + Database must document what is reusable, what must be replaced, and how to prevent the current client-side PDF path from bypassing the paid entitlement. UI/UX must map existing screens to the paid journey. Security must assess the client-side PDF/download bypass. Payments must define the verified payment handoff. No squad may silently assume this gap is already solved.

## 9. Cross-squad dependency map

| Producer | Contract / output | Consumers |
|---|---|---|
| Backend + Database | API, schema, order and entitlement model | UI/UX, Payments, Security |
| Payments | Payment state machine, verified-payment event, refund semantics | Backend, UI/UX, Security |
| Security | Threat controls, data classification, authorization requirements | All squads |
| UI/UX | Screen flow, UI states, frontend request needs | Backend, Payments, Security |
| Orchestra | Approved decisions, sequence, integration gates | All squads |

Critical sequence:
1. Current-state inspection and product flow.
2. Backend data/API proposal + Payments lifecycle proposal.
3. Security threat model against those flows.
4. UI contract and journey reconciliation.
5. Shared contracts signed off.
6. Owner authorizes implementation.

## 10. Required architecture outputs

Before implementation, Orchestra must have reviewed:
- Master system architecture and deployment topology.
- Product requirements and acceptance criteria.
- API contract with errors, idempotency and versioning.
- Database contract with constraints, indexes, RLS/access model and retention.
- Payment lifecycle, webhook and reconciliation contract.
- Referral attribution algorithm and edge cases.
- PDF generation, entitlement, retry and transient data strategy.
- Threat model, privacy map and security requirements.
- Integration plan and dependency owners.
- Master test plan and release checklist.
- Open decision register with owner decisions assigned.

## 11. Change control

A change request must include: current decision, proposed change, reason, benefits, risks, affected squads, financial/privacy/security impact, migration impact, test impact and recommendation. Orchestra records the proposal and recommends a disposition. Owner approval is required before the baseline changes.

## 12. Completion definition

A task is complete only when:
- Deliverable exists at the agreed path or is otherwise linked.
- Acceptance criteria are met.
- Required tests/evidence are attached.
- Cross-squad impact is reviewed.
- Open risks are recorded.
- Squad lead marks it DONE.
- Orchestra accepts the handoff where required.

## 13. Current status

- Phase: ARCHITECTURE LOCK.
- Implementation authorization: NOT GRANTED.
- Four squad architecture handoffs: PENDING.
- Shared API/database/payment/security contracts: PENDING.
- Owner architecture approval: PENDING.
- Repository code changes: NOT AUTHORIZED.
- This documentation branch: created for requested governance documents; it is not an implementation branch.

## 14. Required next action

Each squad must produce its architecture handoff using the matching assignment in this folder and submit its report in `task-reports/`. Orchestra then reconciles the reports and presents unresolved owner decisions. No implementation starts until the owner explicitly authorizes it.


# 15.1 OWNER CONFIRMATION & MASTER EXECUTION PLAN — VERSION 1.1

Recorded: 2026-11-30. The owner confirmed that VISION.md is ready and instructed Orchestra to read it, create the full plan, assign tasks to all squads, require reports after task completion, and notify the owner before squad execution. For planning, this is treated as the approved product direction. The original status line in VISION.md remains unchanged; this addendum records the subsequent owner confirmation.

## Current programme state
- Vision review: COMPLETE.
- Orchestra planning and assignment package: COMPLETE after this update.
- Four squad work packages: ASSIGNED / READY.
- Squad execution: NOT STARTED — awaiting the owner's explicit start instruction.
- Application implementation: NOT AUTHORIZED.
- Live payments and production deployment: NOT AUTHORIZED.

## Master execution sequence

### Stage 0 — Orchestra preparation (current; Orchestra-owned)
- ORC-001 Read VISION.md end-to-end and extract product, commercial, architecture, privacy, referral, payment, PDF, security, testing and pilot constraints.
- ORC-002 Inspect current repository state and record gaps against the vision.
- ORC-003 Assign work packages and stable task IDs to the four permanent squads.
- ORC-004 Define dependencies, parallel work, handoff format and report cadence.
- ORC-005 Publish the consolidated execution plan and common squad prompt.
Exit evidence: this document, four squad briefs and five report registers updated in the repository. No application code changed.

### Stage 1 — Four parallel architecture handoffs (owner start instruction required)
All four squads work in parallel within their domains. Deliverables are architecture/specification documents, not application implementation.

| Workstream | Task IDs | Accountable squad | Required handoff |
|---|---|---|---|
| Backend/data | BE-001 to BE-009 | Backend + Database | Current-state audit, target architecture, ERD, schema proposal, API contract, referral/order/commission/PDF contracts and test plan |
| Product experience | UI-001 to UI-009 | UI/UX | Existing UI audit, customer journeys, screen/state map, wireframes, preview/paywall proposal, API needs, accessibility and UI test plan |
| Payments | PAY-001 to PAY-010 | Payments | Merchant readiness evidence, payment sequence/state machine, verification/webhook contract, commission/refund/reconciliation rules and sandbox matrix |
| Security | SEC-001 to SEC-010 | Security | Threat model, trust boundaries, data classification, access matrix, privacy/retention controls, abuse cases and security test plan |

Parallelism:
- Backend and Payments jointly define order/payment/entitlement contracts.
- Backend and UI/UX jointly define frontend/API payloads and recovery UX.
- Security independently reviews all proposed flows.
- UI/UX may propose a preview boundary, but it remains OPEN until owner approval.
- A squad marks a task DONE only when its deliverable and evidence exist.

### Stage 2 — Orchestra integration and architecture reconciliation
- ORC-010 Review all four reports against task IDs and acceptance criteria.
- ORC-011 Reconcile API paths, schemas, names, state enums, errors and idempotency.
- ORC-012 Reconcile order/payment/refund/commission/entitlement transitions.
- ORC-013 Reconcile referral attribution, signed token and privacy/storage approach.
- ORC-014 Reconcile PDF generation, preview consistency, transient content and paid recovery.
- ORC-015 Reconcile customer, creator and admin authorization boundaries.
- ORC-016 Create ADRs and label decisions LOCKED / PROPOSED / OPEN / DEFERRED / REJECTED.
- ORC-017 Publish integrated architecture, dependency graph, risk register and implementation backlog.
- ORC-018 Present unresolved commercial/legal/hosting decisions to the owner.
Exit: contracts are consistent, open decisions are visible, and owner approves architecture and explicitly authorizes implementation.

### Stage 3 — Technical foundation
- Backend: FastAPI skeleton, environment/configuration, database connection and migrations, health endpoints, typed schemas, redacted logging and CI tests.
- UI/UX: frontend API client/configuration, routing and global loading/error/empty states.
- Payments: sandbox configuration and provider test fixtures; no live charges.
- Security: secrets, CORS, headers, rate limits, dependency scanning, RLS and baseline authorization review.
- Orchestra: integration review, test-environment readiness and migration/rollback review.
Exit: frontend/backend/database connect safely in non-production; tests and baseline security checks pass.

### Stage 4 — Core business engine
- Backend: affiliate records, referral resolution, order records, state transitions, commission ledger, admin API foundations and audit records.
- Payments: payment contracts, event model and reconciliation interface.
- UI/UX: customer flow and minimum pilot admin screens integrated against agreed contracts.
- Security: authorization, RLS, referral abuse and input validation review.
- Orchestra: integrated business-record review.
Exit: referral, order and commission rules can be tested without live payment.

### Stage 5 — Payment integration (sandbox only)
- Payments leads Razorpay sandbox order creation, checkout, signature verification, webhooks, duplicate/out-of-order handling, refund and reconciliation.
- Backend integrates payment states and atomic entitlement/commission boundaries.
- UI/UX integrates checkout, pending, failure, verified success and retry states.
- Security tests payment tampering, webhook spoof/replay, secret leakage and authorization.
- Orchestra reconciles provider and database evidence.
Exit: all payment sandbox scenarios pass; live payments remain disabled.

### Stage 6 — Paid PDF fulfilment
- Backend implements transient letter assembly, PDF generation, entitlement checks, streaming and secure retry.
- UI/UX removes/blocks the legacy client-side full-PDF bypass and delivers the paid journey.
- Payments verifies entitlement is granted only for captured/verified payment and handles refund implications.
- Security tests unpaid access, guessed IDs, cache leakage, replay, log leakage and temporary-data disposal.
- Orchestra validates the full customer journey.
Exit: paid PDF journey passes; unpaid/failed/refunded access is denied according to approved policy.

### Stage 7 — Affiliate and admin operations
- Backend implements creator lifecycle, attribution, commission ledger, admin operations and exports.
- Payments validates calculations, reversals and reconciliation.
- UI/UX completes minimum creator/admin experience; admin-generated statements are acceptable for the initial pilot.
- Security tests creator isolation and privileged admin operations.
- Orchestra verifies click-to-order-to-commission-to-payout traceability.
Exit: one eligible order creates at most one commission and financial records reconcile.

### Stage 8 — Integrated hardening and launch readiness
All squads complete unit, integration, end-to-end, responsive, accessibility, security, abuse, recovery, backup/restore, monitoring, support and operational tests. Orchestra runs the integrated acceptance matrix and publishes a release recommendation.
Exit: VISION release gates pass; no unresolved critical/high security issue; merchant/commercial/legal readiness is confirmed; owner explicitly approves production.

### Stage 9 — Controlled pilot
Owner approves pilot start; onboard 10 creators; run 14 days; target 100 verified paid PDFs (target, not guarantee or sole pass/fail criterion); reconcile payments, refunds, commissions and fulfilment; review conversion, creator quality and net contribution; Orchestra recommends continue, adjust or pause.

## Task and report discipline
1. Every task has one accountable squad and a stable ID.
2. Squad updates its own task-reports file after each task changes state; do not wait for the entire workstream.
3. Allowed statuses: NOT STARTED, IN PROGRESS, BLOCKED, DONE, PROPOSED, NEEDS REVIEW.
4. DONE requires evidence: file path/section, PR/commit, test output, diagram or reviewed decision.
5. Every report states remaining work and next owner/action.
6. A blocked task states the exact blocker, resolver and parallel work that can continue.
7. At workstream completion, submit a consolidated handoff in that squad's report.
8. Orchestra reviews each handoff as ACCEPTED, CHANGES REQUESTED or BLOCKED.
9. Preserve historical report entries; append dated updates.
10. No squad starts application implementation until Stage 2 exits and owner explicitly authorizes it.
11. No live payment, production secret, production deployment or real creator payout without separate owner authorization.
12. Never commit secrets, customer answers, recipient names, PDF contents or payment credentials to reports.

## Owner decision queue after squad analysis
Confirm production domain/support contact; Render/Supabase readiness; Razorpay merchant onboarding and actual fees; exact preview boundary; admin identity/roles; referral storage and consent; PDF recovery method; refund/cancellation policy; commission hold/minimum/payout schedule; Indian legal, privacy, consumer, tax and affiliate payout review.

## Orchestra completion boundary
Orchestra's current assignment is planning and documentation only. Once all ten documents are updated, this stage is complete and the owner can issue the common squad start prompt. Squad execution and implementation are separate gates. Orchestra will not claim either has started or completed without reports and evidence.


## 15.2 FOUR SQUAD HANDOFF INTAKE — 2026-11-30

The owner confirmed that all four squads have started. Orchestra has verified receipt of four open architecture pull requests:

| Squad | PR | Branch | Review state |
|---|---|---|---|
| Backend + Database | [#5](https://github.com/chandravadiyaDeep/TellThem/pull/5) | `squad/backend-architecture` | Received; Orchestra review in progress |
| UI/UX | [#4](https://github.com/chandravadiyaDeep/TellThem/pull/4) | `squad/uiux-architecture` | Received; Orchestra review in progress |
| Payments | [#2](https://github.com/chandravadiyaDeep/TellThem/pull/2) | `squad/payments-architecture` | Received; Orchestra review in progress |
| Security | [#3](https://github.com/chandravadiyaDeep/TellThem/pull/3) | `squad/security-architecture` | Received; Orchestra review in progress |

All submissions target `main`; all are open and unmerged. Changed-file inspection confirms architecture documentation and squad-report changes only. No application implementation or production action is authorized by this intake.

### Initial integration checkpoints
1. Preserve the locked INR 1,000 paise price and 350 paise gross commission; document TellThem remainder as 650 paise before costs.
2. Make Backend's `/api/v1` route set canonical; normalize shortened route references in Payments diagrams/specification.
3. Publish one canonical state vocabulary and provider mapping across order, payment attempt, entitlement, commission, refund, dispute, payout and webhook aggregates.
4. Adopt provider-confirmed captured payment as the only fulfilment trigger; checkout callbacks remain advisory and webhook/callback paths converge idempotently.
5. Remove browser-side full PDF generation/download/share from paid V1; server-side entitlement checks and no-store delivery are mandatory.
6. Resolve anonymous order capability transport with Security. Default GitHub Pages and Render origins create a cross-site cookie constraint; custom same-site domain or explicitly approved alternative is required.
7. Resolve content recovery without violating no-permanent-content-storage: IndexedDB and any encrypted temporary server store/TTL require Security and owner approval.
8. Keep exact preview boundary and editing behaviour OPEN until owner approval; first two Q&A pairs is a proposal only.
9. Keep Razorpay merchant readiness BLOCKED until owner supplies account/KYC/product approval and actual commercial/settlement evidence.
10. Treat all squad DONE labels as architecture deliverables only. They are not proof of implementation, executed tests, production readiness or Security sign-off.

### Orchestra review sequence
- Validate each task register against actual deliverables and report evidence.
- Reconcile canonical API paths, request/response schemas, IDs, state transitions, webhook event mapping, idempotency boundaries and transaction ownership.
- Reconcile schema/RLS/grants, admin/creator auth, anonymous capability, referral cookie, transient content and PDF delivery controls.
- Return targeted change requests to squads where contracts conflict or lack implementable detail.
- Publish integrated architecture and an explicit owner decision register.
- Do not merge the architecture submissions or authorize implementation/live payments/deployment until the required review and owner approval gates are satisfied.

Programme status: squad handoffs RECEIVED; Orchestra reconciliation IN PROGRESS; implementation NOT AUTHORIZED.


## 15.3 INTEGRATED ARCHITECTURE REVIEW — 2026-11-30

The owner delegated the architecture approval decision to Orchestra. Orchestra inspected all four squad PRs and the task reports/specifications. GitHub would not accept formal APPROVE reviews because the connected identity authored the PRs; substantive Orchestra review comments were recorded instead. Under the owner's explicit delegation, all four documentation-only PRs were accepted and squash-merged:

- Backend + Database PR #5 — `05e0c01889a6b7c3c2fd234084d07af54228b6a6`
- Payments PR #2 — `8ab5652c957bf7c1a75ff71ec51fa0f9151774bc`
- Security PR #3 — `098b75a0d327f16d632b11bb917d664a896ebf10`
- UI/UX PR #4 — `8ed4b3d56fe744aa4b3dcf082bd9c381a7dd86d9`

Canonical integrated design baseline: `docs/architecture/INTEGRATED_ARCHITECTURE.md`.

Acceptance is for architecture documentation only. Open product/operational decisions are explicitly listed in the integrated document. Squad DONE statuses do not constitute implementation evidence or test execution. No code, migration, live payment, production configuration or deployment was authorized or merged.

Programme status: squad architecture handoffs ACCEPTED AND MERGED; integrated architecture PUBLISHED; owner decision closure NEXT; implementation NOT AUTHORIZED.
