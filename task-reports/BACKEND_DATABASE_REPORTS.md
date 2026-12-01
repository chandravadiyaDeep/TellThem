# BACKEND + DATABASE — TASK REPORTS

**Squad:** Backend + Database  
**Report owner:** Squad 1  
**Status:** READY FOR ORCHESTRA REVIEW — ARCHITECTURE ONLY  
**Rule:** Append dated updates. Preserve earlier entries. Never mark DONE without evidence.

## Current task status

| Task ID | Assigned work | Status | Evidence | Blocker / next action |
|---|---|---|---|---|
| BE-001 | Current-state repository audit | DONE | docs/architecture/backend/BE-001_CURRENT_STATE_AUDIT.md | Exact Actions workflow path remains unverified |
| BE-002 | Backend/deployment architecture | DONE — PROPOSED | docs/architecture/backend/BE-002_BACKEND_ARCHITECTURE.md | Orchestra approval; hosting/domain decisions |
| BE-003 | ERD and data dictionary | DONE — PROPOSED | docs/architecture/backend/BE-003_DATABASE_SCHEMA.md | Payments/Security schema and RLS review |
| BE-004 | API contract | DONE — PROPOSED | docs/architecture/backend/BE-004_API_CONTRACT.md | UI/UX, Payments and Security contract reconciliation |
| BE-005 | Transactions/idempotency | DONE — PROPOSED | docs/architecture/backend/BE-005_TRANSACTIONS_AND_STATES.md | Squad 3 state/refund mapping; owner policy |
| BE-006 | Referral attribution design | DONE — PROPOSED | docs/architecture/backend/BE-006_REFERRAL_ATTRIBUTION.md | Security token/cookie review; owner domain/eligibility decisions |
| BE-007 | PDF transient processing/delivery | DONE — PROPOSED | docs/architecture/backend/BE-007_PDF_FULFILMENT_AND_PRIVACY.md | Security/owner approval of recovery store and TTL |
| BE-008 | Migration/backup/observability | DONE — PROPOSED | docs/architecture/backend/BE-008_OPERATIONS_BACKUP_AND_OBSERVABILITY.md | Confirm Render/Supabase plans, RPO/RTO and monitoring |
| BE-009 | Tests and implementation plan | DONE | docs/architecture/backend/BE-009_TEST_PLAN_AND_IMPLEMENTATION_ROADMAP.md | Cross-squad test contract and owner approval |

## Required first handoff
- Current-state audit and gap list.
- Architecture and deployment diagram.
- ERD/data dictionary and proposed schema.
- API contract.
- Referral algorithm and edge cases.
- Order/payment/entitlement state contract.
- PDF generation and data lifecycle.
- Security/access dependencies.
- Risks, open decisions, test plan and implementation sequence.

## Update template

### YYYY-MM-DD — Report version X.Y
- **Task ID(s):**
- **Status:** DONE / IN PROGRESS / BLOCKED / NOT STARTED / PROPOSED
- **Work completed:**
- **Evidence:** document paths, PR/commit, test output or review reference
- **Interfaces/data affected:**
- **Dependencies:**
- **Risks:**
- **Decisions required from Orchestra/owner:**
- **Next actions and owner:**
- **Implementation started?:** NO (until owner authorization)

## Orchestra review
- Reviewer:
- Review date:
- Result: ACCEPTED / CHANGES REQUESTED / BLOCKED
- Required corrections:
- Follow-up report reference:


# 2026-11-30 — Execution assignment status (Version 1.1)

Workstream: READY / ASSIGNED — awaiting owner start instruction. Application implementation: NOT AUTHORIZED.

Architecture handoff tasks are BE-001 through BE-009 in orchestra/BACKEND_DATABASE.md:
1. BE-001 repository audit and migration gap.
2. BE-002 backend/deployment architecture.
3. BE-003 ERD, data dictionary and schema proposal.
4. BE-004 REST API contract.
5. BE-005 transaction/idempotency and state contract.
6. BE-006 referral attribution design.
7. BE-007 transient PDF/entitlement/recovery design.
8. BE-008 environment, backup, restore and observability.
9. BE-009 tests, dependencies and implementation plan.

After every task completion or blocker, append a dated entry with task ID, status, deliverable path, evidence, affected interfaces, dependencies, decisions required and next action. Submit a consolidated handoff after all assigned tasks are addressed.

Current BE-001..BE-009 status: NOT STARTED. Next action: wait for the owner's common squad start prompt, then begin BE-001. Do not write code, create migrations or change deployment configuration during this architecture handoff.


### 2026-11-30 — BE-001 current-state repository audit (Version 1.2)
- **Task ID:** BE-001
- **Task description:** Inspect the current repository and document frontend-only architecture, browser storage, routes/stages, question bank, PDF generation, deployment evidence and the paid-PDF bypass.
- **Status:** DONE
- **Work completed:** Inspected README.md, package.json, src/main.jsx, src/App.jsx, src/data/questions.json, src/styles.css, index.html and vite.config.js from main. Documented current customer stages, seven-of-70 prompt selection, recipient interpolation, sessionStorage/localStorage behaviour, GoatCounter, three PDF themes, and the direct jsPDF download/share paths. Added a keep/modify/remove/replace matrix and migration implications.
- **Deliverable file paths:** `docs/architecture/backend/BE-001_CURRENT_STATE_AUDIT.md`
- **Technical decisions and rationale:** Preserve reusable frontend/question/theme assets; remove the browser-side full-PDF path from the paid journey because it bypasses payment; keep financial state server-side; do not claim exact deployment workflow details without a verified file path.
- **Tests or verification evidence:** GitHub main-branch file reads completed for all listed files. No application tests run because this is a documentation-only architecture task. The exact Actions workflow filename remains unverified.
- **Dependencies on other squads:** UI/UX preview and retry design; Payments verified-capture contract; Security browser storage, privacy, entitlement and cache review.
- **Risks and unresolved issues:** Current full-PDF bypass; sessionStorage cannot by itself support recovery after tab closure; privacy page currently describes browser-only processing; exact workflow file and repository-wide test inventory require a full tree listing.
- **Next actions:** BE-002 target architecture; continue BE-003..BE-009. No implementation started.
- **Implementation started?:** NO.


### 2026-11-30 — BE-002 backend architecture and deployment topology (Version 1.3)
- **Task ID:** BE-002
- **Task description:** Define FastAPI component boundaries and proposed Render/Supabase deployment topology.
- **Status:** DONE — proposed architecture; pending Orchestra reconciliation.
- **Work completed:** Defined modular-monolith rationale, module ownership/layering, system-context and component diagrams, deployment topology, environment separation, network requirements, health/readiness, graceful operation, configuration inventory and operational constraints.
- **Deliverable file paths:** `docs/architecture/backend/BE-002_BACKEND_ARCHITECTURE.md`
- **Technical decisions and rationale:** Keep V1 modular monolith for transactional simplicity; preserve React/Vite on GitHub Pages as existing deployment; Render and Supabase remain proposed, not verified as provisioned; isolate provider-specific Razorpay work behind Squad 3 adapter; use stateless backend instances.
- **Tests or verification evidence:** Cross-checked against VISION sections 6, 12 and 13, README, package.json and Squad 2/3/4 assignment contracts. Documentation/diagram review only; no infrastructure provisioned.
- **Dependencies on other squads:** Payments normalized provider events and canonical states; UI/UX preview and recovery requirements; Security RLS, token/cookie, CORS/CSRF and temporary-content review.
- **Risks and unresolved issues:** Production domain, Render/Supabase plans/regions, DB role and pooler, monitoring provider, RPO/RTO, admin identity and optional encrypted TTL store remain OPEN.
- **Next actions:** BE-003 schema/ERD; BE-004 API; BE-005 state/transaction contract. No implementation started.
- **Implementation started?:** NO.


### 2026-11-30 — BE-003 ERD and schema proposal (Version 1.4)
- **Task ID:** BE-003
- **Task description:** Define the relational model, data dictionary, financial constraints, indexes, RLS requirements, retention and migration strategy.
- **Status:** DONE — schema proposal pending Orchestra, Payments and Security review.
- **Work completed:** Produced ERD and data dictionary for affiliates, referral attributions, orders, payment attempts, fulfilment entitlements, commissions, append-only commission ledger, refunds, payouts, payout items, webhook events and admin audit logs. Specified integer paise, INR, UUIDs, UTC timestamps, uniqueness, foreign keys, indexes, access/retention matrix, RLS boundaries and migration strategy.
- **Deliverable file paths:** `docs/architecture/backend/BE-003_DATABASE_SCHEMA.md`
- **Technical decisions and rationale:** Keep the eight VISION core entities and add supporting records needed for paid entitlement, immutable compensating ledger, payout allocation and refund traceability. Use unique order_id for commission and unique provider/event references for replay safety. No answer text or PDF bytes in persistent business tables. Supabase CLI SQL migrations proposed as the single future migration authority.
- **Tests or verification evidence:** Schema consistency review against VISION sections 7, 8 and 14 and the Squad 1/3/4 assignments. ERD and constraint checklist reviewed as documentation; no SQL executed and no database provisioned.
- **Dependencies on other squads:** Payments must confirm payment/refund fields and state vocabulary; Security must approve RLS/runtime role/auth mapping and data retention; UI/UX must consume public identifier/entitlement contract.
- **Risks and unresolved issues:** Affiliate vs influencer naming; optional supporting tables; admin auth FK; Supabase service-role vs restricted runtime role; partial refunds and post-payout recovery; payout allocation model; retention durations; migration authority all require review/owner decisions.
- **Next actions:** BE-004 API contracts; BE-005 transaction/state model; BE-006 attribution and BE-007 fulfilment detail. No implementation started.
- **Implementation started?:** NO.


### 2026-11-30 — BE-004 REST API contract (Version 1.5)
- **Task ID:** BE-004
- **Task description:** Define /api/v1 endpoints for referral resolution, letter preview/session strategy, order creation, payment status/verification, PDF fulfilment, creator/admin and health.
- **Status:** DONE — proposed contract pending cross-squad reconciliation.
- **Work completed:** Added endpoint catalogue with methods, paths, ownership and auth; request/response examples; order capability model; preview-token/content-fingerprint concept; creator/admin APIs; PDF streaming headers; common error envelope/status map; pagination and idempotency conventions.
- **Deliverable file paths:** `docs/architecture/backend/BE-004_API_CONTRACT.md`
- **Technical decisions and rationale:** Use POST for referral resolution because it records a click and updates attribution. Server assigns ₹1,000 paise. Preview token binds content fingerprint without storing answers. Public order ID is not authorization. Squad 3 verifies provider signatures/status; Squad 1 applies trusted normalized payment events.
- **Tests or verification evidence:** Contract reviewed against VISION customer flow and Squad 2/3/4 assignment boundaries. Request/response and error matrix reviewed as documentation; no API implementation or live provider request executed.
- **Dependencies on other squads:** UI/UX must finalize preview boundary, editable letter and recovery UX; Payments must finalize adapter/event/payment/refund states; Security must approve order capability, cookies/CORS/CSRF, preview token, auth and rate limits.
- **Risks and unresolved issues:** Cross-site GitHub Pages/Render cookie restrictions; order capability delivery; preview boundary owner decision; question bank/versioning source; payment vocabulary; refund and entitlement semantics; admin identity.
- **Next actions:** BE-005 transaction/state design; BE-006 referral contract; BE-007 PDF retry/recovery. No implementation started.
- **Implementation started?:** NO.


### 2026-11-30 — BE-005 transactions, idempotency and state model (Version 1.6)
- **Task ID:** BE-005
- **Task description:** Define transaction boundaries, unique constraints, idempotency keys, event deduplication, state transitions and concurrency handling.
- **Status:** DONE — canonical payment/refund enums pending Squad 3 reconciliation.
- **Work completed:** Documented separate order/payment/entitlement/commission/payout/webhook state machines; atomic payment-capture + entitlement + commission transaction; refund/chargeback compensating entries; replay/out-of-order handling; idempotency matrix; row/advisory locking; payout allocation concurrency and reconciliation.
- **Deliverable file paths:** `docs/architecture/backend/BE-005_TRANSACTIONS_AND_STATES.md`
- **Technical decisions and rationale:** Payment capture is distinct from authorization. Provider verification occurs before the DB transaction; all internal financial effects commit atomically. Unique provider event/payment IDs, one entitlement per order, one commission per order and ledger idempotency keys protect retries. No provider network call or PDF rendering inside a financial transaction.
- **Tests or verification evidence:** State/transaction consistency review against VISION locked financial rules and Squad 3 payment/refund assignment. Documentation review only; no DB transaction or provider test executed.
- **Dependencies on other squads:** Payments to finalize canonical states, event allowlist, refund and dispute semantics; Security to review internal trusted event boundary; Orchestra/owner to decide partial refunds, chargeback recovery and payout policies.
- **Risks and unresolved issues:** Partial refund commission formula; post-payout recovery accounting; event receipt/acknowledgement model; provider order idempotency support; payout item release history; dispute entitlement treatment.
- **Next actions:** Refine BE-003 payout_items allocation-state constraint; BE-006 referral algorithm; BE-007 transient PDF/recovery.
- **Implementation started?:** NO.


### 2026-11-30 — BE-006 referral attribution (Version 1.7)
- **Task ID:** BE-006
- **Task description:** Define last-eligible-click attribution, 30-day same-browser/device behaviour, token signing, inactive creator, self-referral and privacy cases.
- **Status:** DONE — token/cookie and eligibility timing require Security/owner review.
- **Work completed:** Specified referral resolution, signed random browser token, HttpOnly cookie proposal, server-side hashing, last-click transaction algorithm, immutable order snapshot, expiry semantics, edge-case matrix, privacy/retention and anti-fraud limitations.
- **Deliverable file paths:** `docs/architecture/backend/BE-006_REFERRAL_ATTRIBUTION.md`
- **Technical decisions and rationale:** Use a 256-bit random browser nonce inside a versioned HMAC-signed token; persist only a hash. Record each eligible click and serialize concurrent last-click updates with advisory lock + partial unique index. Do not use invasive fingerprinting. Prefer same-site custom frontend/API domain for reliable first-party cookie handling.
- **Tests or verification evidence:** Reviewed against VISION locked attribution rules and Squad 4 threat-model assignment. Algorithm and edge cases reviewed as documentation; no cookie or live referral endpoint implemented.
- **Dependencies on other squads:** Security must approve token/cookie, CORS/CSRF, consent, rotation and self-referral controls; UI/UX must preserve referral slug and handle unavailable storage; Payments must consume immutable order attribution; Orchestra/owner must decide inactive-after-click treatment and domain.
- **Risks and unresolved issues:** Existing GitHub Pages and proposed Render default origins are cross-site; third-party cookies may be blocked. Cookie consent and retention are open. Self-referral cannot be perfectly detected without disproportionate data collection. Affiliate suspension timing is unresolved.
- **Next actions:** BE-007 PDF transient processing/recovery; BE-008 backup/restore/observability; update BE-003 payout allocation refinement.
- **Implementation started?:** NO.


### 2026-11-30 — BE-007 PDF fulfilment and transient content lifecycle (Version 1.8)
- **Task ID:** BE-007
- **Task description:** Define backend PDF generation, preview/full consistency, transient answer handling, streaming/cache policy and paid retry/recovery.
- **Status:** DONE — temporary recovery architecture pending Security/owner approval.
- **Work completed:** Defined canonical composition/versioning, preview token/fingerprint, removal of client jsPDF full-PDF path, entitlement-checked PDF stream, no-store headers, ReportLab renderer proposal, validation/escaping, browser-local draft plus encrypted TTL recovery-store proposal, retry matrix and failure limitations.
- **Deliverable file paths:** `docs/architecture/backend/BE-007_PDF_FULFILMENT_AND_PRIVACY.md`
- **Technical decisions and rationale:** PDF generation must be backend-only after verified capture. Entitlement is durable and not consumed by a download. Recommend IndexedDB local draft plus encrypted server-side temporary content with a proposed 24-hour TTL to support retries after tab closure/network loss without permanent answer/PDF storage. Do not rely on Render process memory or local disk for durable recovery.
- **Tests or verification evidence:** Fulfilment/recovery flows reviewed against VISION paid entitlement and privacy requirements and Squad 2/3/4 responsibilities. Documentation review only; no renderer or temporary store implemented/tested.
- **Dependencies on other squads:** UI/UX preview boundary, letter editor decision and local draft UX; Payments captured/refund event semantics; Security approval of IndexedDB, token, temporary store, TTL, encryption, cache and log redaction; owner approval of preview and recovery policies.
- **Risks and unresolved issues:** Content recovery is impossible if browser data is cleared before the first fulfilment payload reaches server; temporary storage is not yet approved/provider-selected; entitlement expiry, partial refund treatment and preview boundary remain OPEN.
- **Next actions:** BE-008 migration/backup/restore/observability; BE-009 test matrix and phased implementation. No implementation started.
- **Implementation started?:** NO.


### 2026-11-30 — BE-005 schema refinement and BE-008 operations design (Version 1.9)
- **Task ID(s):** BE-005 refinement; BE-008
- **Task description:** Refine payout allocation retry history; define migrations, environments, backup/restore, observability and operational data lifecycle.
- **Status:** BE-005 refinement DONE; BE-008 DONE — provider capabilities and operational targets pending owner confirmation.
- **Work completed:** Updated BE-003 payout_items proposal to use reserved/settled/released allocation history and a partial unique active-allocation constraint. Defined environment separation, secrets/configuration, Supabase CLI migration workflow, backup and restore procedure, financial reconciliation, structured logs, metrics, alerts, runbooks, CI gates and lifecycle operations.
- **Deliverable file paths:** `docs/architecture/backend/BE-003_DATABASE_SCHEMA.md`; `docs/architecture/backend/BE-008_OPERATIONS_BACKUP_AND_OBSERVABILITY.md`
- **Technical decisions and rationale:** Avoid unconditional payout-item uniqueness that would block retry after a released failed transfer; preserve allocation history and allow only one active reservation/settlement. Treat Render instances as stateless. Do not assume Supabase backup/PITR features without plan verification. A backup is valid only after restore test.
- **Tests or verification evidence:** Documentation reviewed against VISION operational readiness, maintainability and security requirements. BE-003 payout constraint amendment reviewed against BE-005 concurrency model. No migrations, infrastructure, monitoring or restore operations executed.
- **Dependencies on other squads:** Payments reconciliation and payout evidence; Security secret/RLS/log/retention review; Orchestra/owner domain, hosting, RPO/RTO, backup retention, incident owner and monitoring provider decisions.
- **Risks and unresolved issues:** Supabase backup/PITR depends on selected plan; RPO/RTO unknown; exact deployment workflow filename unverified; no monitoring/alert provider confirmed; no production credentials or infrastructure inspected.
- **Next actions:** BE-009 testing matrix, dependency plan and phased implementation roadmap. No implementation started.
- **Implementation started?:** NO.


### 2026-11-30 — BE-009 test matrix and implementation roadmap (Version 2.0)
- **Task ID:** BE-009
- **Task description:** Produce backend test matrix, dependencies, phased implementation plan and acceptance criteria.
- **Status:** DONE — architecture test plan ready for Orchestra review.
- **Work completed:** Defined unit, database/constraint, API, end-to-end, security/privacy, concurrency, replay, refund, PDF recovery, backup/restore and reconciliation tests. Mapped dependencies and future implementation tasks BE-010 through BE-014 to Orchestra stages.
- **Deliverable file paths:** `docs/architecture/backend/BE-009_TEST_PLAN_AND_IMPLEMENTATION_ROADMAP.md`
- **Technical decisions and rationale:** Require negative-path and concurrency tests alongside happy paths. Use synthetic fixtures. Treat architecture completion, implementation completion and production/pilot as separate gates. Do not run live payments or deployment during architecture lock.
- **Tests or verification evidence:** Test matrix cross-checked against VISION sections 5, 12, 13, 14 and 15 and Squad 1/2/3/4 acceptance requirements. Documentation consistency review only; no executable test suite run because implementation is not authorized.
- **Dependencies on other squads:** UI/UX preview/editor/recovery contracts; Payments canonical payment/refund events and sandbox fixtures; Security threat tests/RLS/auth/temporary data review; Orchestra/owner policy and release gates.
- **Risks and unresolved issues:** Preview/editor decision, cookie/domain, transient store, partial refund/recovery, payout policy, admin identity, RPO/RTO, backup/monitoring provider remain OPEN.
- **Next actions:** Consolidate index and final handoff; verify all deliverables/report; open PR for Orchestra review. No implementation started.
- **Implementation started?:** NO.


### 2026-11-30 — Consolidated Squad 1 architecture handoff (Version 2.1)
- **Task ID(s):** BE-001 through BE-009
- **Task description:** Complete the assigned architecture-lock work packages, verify deliverables, maintain this report and submit the consolidated handoff for Orchestra review.
- **Status:** DONE — READY FOR ORCHESTRA REVIEW. Cross-squad acceptance and owner decisions remain pending.
- **Work completed:** All nine task deliverables completed. Added architecture pack index and consolidated Squad 1 handoff. Updated this report's task-status table. Read the current main-branch VISION, ORCHESTRA, Squad 1 assignment/report and Squad 2/3/4 assignment documents before designing. Work is on the separate squad/backend-architecture branch.
- **Deliverable file paths:** `docs/architecture/backend/README.md`; `docs/architecture/backend/SQUAD_1_ARCHITECTURE_HANDOFF.md`; `docs/architecture/backend/BE-001_CURRENT_STATE_AUDIT.md`; `docs/architecture/backend/BE-002_BACKEND_ARCHITECTURE.md`; `docs/architecture/backend/BE-003_DATABASE_SCHEMA.md`; `docs/architecture/backend/BE-004_API_CONTRACT.md`; `docs/architecture/backend/BE-005_TRANSACTIONS_AND_STATES.md`; `docs/architecture/backend/BE-006_REFERRAL_ATTRIBUTION.md`; `docs/architecture/backend/BE-007_PDF_FULFILMENT_AND_PRIVACY.md`; `docs/architecture/backend/BE-008_OPERATIONS_BACKUP_AND_OBSERVABILITY.md`; `docs/architecture/backend/BE-009_TEST_PLAN_AND_IMPLEMENTATION_ROADMAP.md`.
- **Technical decisions and rationale:** V1 modular monolith; existing React/Vite retained subject to hosting approval; FastAPI on proposed Render; Supabase PostgreSQL; server-side fixed ₹10 order; 35% gross commission; last eligible click/30-day same-browser attribution; verified capture before entitlement; backend-only PDF; no permanent answer/PDF storage; append-only financial adjustments and idempotent event handling. Proposals and open decisions are labelled in documents.
- **Tests or verification evidence:** Read-only source audit and document cross-check completed. Deliverable file existence and report will be verified on the squad branch before PR. No executable application tests, SQL migrations, database operations, production changes, live payment or deployment performed because this is architecture-only.
- **Dependencies on other squads:** Squad 2 preview boundary/editor/recovery and UI contract; Squad 3 payment states/verified event/refund/reconciliation; Squad 4 RLS/auth/token/cookie/temporary content/security review; Orchestra/owner decisions recorded in consolidated handoff.
- **Risks and unresolved issues:** Client-side PDF bypass must be removed during authorized implementation; cross-site cookie issue; temporary content store/TTL approval; partial refund and post-payout recovery policy; payout threshold/hold/schedule; admin identity; RPO/RTO and Supabase backup plan; production domain and legal review remain open.
- **Next actions:** Orchestra reviews PR, reconciles all four squad contracts and records ADRs/owner decisions. Squad 1 makes requested documentation revisions on this branch/approved follow-up branch. Implementation remains blocked until owner explicitly authorizes it.
- **Implementation started?:** NO.
- **Squad readiness:** READY FOR ORCHESTRA REVIEW; NOT READY FOR IMPLEMENTATION AUTHORIZATION.


### 2026-11-30 — Pull request submission and repository verification (Version 2.2)
- **Task ID(s):** BE-001 through BE-009 consolidated handoff
- **Task description:** Verify deliverables on the squad branch and submit the architecture pack for Orchestra review.
- **Status:** DONE — PR OPEN; Orchestra review pending.
- **Work completed:** Verified that the architecture index, consolidated handoff, all nine BE task documents and this report exist on squad/backend-architecture. Compared branch against main: comparison reports 12 changed files, all architecture documentation and the squad report; no application source, configuration, migration or deployment files are included. Opened PR #5 targeting main.
- **Deliverable file paths:** PR https://github.com/chandravadiyaDeep/TellThem/pull/5; report https://github.com/chandravadiyaDeep/TellThem/blob/squad/backend-architecture/task-reports/BACKEND_DATABASE_REPORTS.md; handoff docs/architecture/backend/SQUAD_1_ARCHITECTURE_HANDOFF.md.
- **Technical decisions and rationale:** Submit documentation through a separate squad branch and PR; do not merge into main. All task deliverables are documentation-only.
- **Tests or verification evidence:** GitHub file reads verified 12 paths on the branch; GitHub compare main...squad/backend-architecture verified that the 12 changed paths are documentation/report files only. No application tests run because no application code changed.
- **Dependencies on other squads:** PR review and contract reconciliation from UI/UX, Payments and Security; Orchestra must accept/revise the handoff.
- **Risks and unresolved issues:** PR is open and not merged. Cross-squad/owner decisions remain open as listed in the consolidated handoff. No security sign-off or implementation authorization is claimed.
- **Next actions:** Orchestra reviews PR #5, records requested changes/acceptance and reconciles the four squad submissions. Squad 1 awaits review feedback.
- **Implementation started?:** NO.
- **PR:** https://github.com/chandravadiyaDeep/TellThem/pull/5
- **Report:** https://github.com/chandravadiyaDeep/TellThem/blob/squad/backend-architecture/task-reports/BACKEND_DATABASE_REPORTS.md


### 2026-12-02 — V1 implementation authorization and initial backend/web integration
- **Task ID(s):** BE-010 initial foundation; V1 integration baseline
- **Status:** IN PROGRESS — code committed on `implementation/v1`; not production-ready.
- **Owner confirmation:** Project owner reports that a dedicated Supabase project was created and SQL 000, 001, 002 and 003 all executed successfully. This is owner-reported evidence; the backend squad has not accessed the database or independently verified the live project. Region was described as “Mumbai or another region” and is not yet recorded precisely.
- **Work completed:** Added FastAPI backend foundation, typed runtime configuration, async PostgreSQL pool, signed capabilities, AES-256-GCM encrypted Redis TTL content store, canonical question/letter composer, in-memory PDF renderer, fixed ₹10 Razorpay order creation, checkout signature + provider status verification, raw-body webhook HMAC verification, idempotent capture/entitlement/commission transaction, full-refund reversal, admin authentication through Supabase Auth, initial affiliate/order/commission/payout APIs, deployment blueprint, and backend unit tests.
- **Frontend changes:** Removed jsPDF and all client-side PDF export. Replaced the free-download path with a backend-generated partial preview, ₹10 checkout, server verification and entitlement-gated PDF download. The frontend now sends no answer data to analytics and discloses transient processing.
- **Supabase files:** Added the owner-operated SQL runbook and the four provisioning/verification SQL files to the implementation branch for traceability. No SQL was run by this implementation process.
- **Verification evidence:** Source changes and test definitions committed. Automated GitHub Actions CI passed on the current branch head at the time of this report (frontend build, Python compileall, FastAPI app import and backend unit tests). No live Supabase connection, Redis instance, Razorpay sandbox call, browser E2E, refund simulation, restore test or deployment has been executed.
- **Known blockers:** Complete owner/security review of preview boundary; custom-domain/order-capability transport and paid recovery after tab closure; partial refund and chargeback recovery; admin identity and MFA; payout hold/minimum/schedule; legal/refund/privacy terms; rate limiting/abuse controls; Redis provider/backup/TTL operational evidence; production domain/CORS; Razorpay merchant readiness. Current order access capability is held in sessionStorage, so closing the tab loses the customer's retry credential. This must be fixed before pilot.
- **Important incident-prevention behaviour:** If Razorpay order creation times out after the provider may have accepted it, the API does not blindly create a second provider order. The internal order is left for reconciliation and the customer is directed to support.
- **Implementation started?:** YES.
- **Production deployment:** NO.
- **Security sign-off:** NOT CLAIMED.


### 2026-12-02 — Admin console and CI verification update
- **Status:** Initial admin console added at the frontend URL with query parameter `?admin=1`.
- **Admin functions:** Supabase Auth password sign-in, dashboard metrics, affiliate creation/activation/pause, order list, commission approval/reversal, payout preview/reservation/manual settlement/cancellation.
- **Authorization:** Backend revalidates the Supabase user on every request; read-only role cannot mutate; owner-admin role is required for commission reversal and payout actions. Admin token remains in page memory only.
- **CI:** Passed on commit `4c821bb960b649f5a72e528a6bcb06b00ae0ccf7`. Frontend build, Python syntax compilation, FastAPI application import and backend unit tests passed.
- **Not covered by CI:** Live Supabase/Redis/Razorpay, end-to-end browser flows, payout/refund financial reconciliation, security penetration testing, restore and production deployment.
