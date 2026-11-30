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
