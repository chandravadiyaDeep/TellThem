# SECURITY — TASK REPORTS

**Squad:** 4 — SECURITY  
**Report owner:** Squad 4  
**Status:** HANDOFF READY FOR ORCHESTRA REVIEW  
**Report version:** 1.0  
**Updated:** 2026-11-30  
**Rule:** Append dated updates; preserve the original assignment snapshot and never mark implementation work DONE without evidence.

## Current task status

| Task ID | Assigned work | Status | Evidence | Remaining blocker / next action |
|---|---|---|---|---|
| SEC-001 | System/data-flow/trust-boundary diagrams and repository inspection | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §§0–1 | Orchestra review; implementation topology remains to be agreed |
| SEC-002 | Threat model | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §2 | Risk ratings to be revisited against implemented controls |
| SEC-003 | Data classification and retention | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §3 | Owner/legal approval of exact retention periods |
| SEC-004 | Transient content, logging, cache and disposal | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §4 | Backend/UI implementation and privacy notice review |
| SEC-005 | Authentication, authorization and RLS | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §5 | Backend schema/grants and owner identity/recovery decisions |
| SEC-006 | API/browser/deployment security | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §6 | Domain/hosting decision and implementation verification |
| SEC-007 | Payment/webhook threats | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §7 | Payments contract and sandbox evidence |
| SEC-008 | Referral abuse threats | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §8 | Owner domain/storage and eligibility decisions |
| SEC-009 | PDF entitlement/delivery threats | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §9 | Backend/UI implementation and negative tests |
| SEC-010 | Security test matrix/release gate | DONE — architecture documentation | security/SECURITY_ARCHITECTURE.md §10 | Execute tests after implementation; no security sign-off yet |

**Important status meaning:** DONE means the assigned architecture deliverable is documented and reviewed against the repository baseline. It does not mean a security control is implemented or production-tested.

## Original assignment snapshot (preserved)

The original report initialized SEC-001 through SEC-010 as NOT STARTED and instructed the squad to wait for the owner's common start prompt. The subsequent owner execution instruction authorized architecture documentation execution. The original assignment's implementation boundary remains in force: no production code, database policies/migrations, live payment configuration, deployment or security sign-off.

## Required handoff contents

- System context, data-flow and trust-boundary diagrams.
- Threat register and mitigations.
- Data classification and retention map.
- Customer/creator/admin/backend permission matrix.
- RLS and database grant requirements.
- Payment/webhook attack scenarios.
- Referral manipulation scenarios.
- PDF entitlement/delivery threat analysis.
- Logging, analytics, secrets and deployment rules.
- Security test plan, severity workflow and release criteria.
- Cross-squad dependencies, owner decisions and unresolved risks.

## 2026-11-30 — Architecture execution report

### SEC-001 — System context, current-state inspection and trust boundaries
- **Status:** DONE — architecture documentation.
- **Work completed:** Read VISION.md, ORCHESTRA.md, SECURITY.md and the initial report from main. Inspected README.md, package.json, src/App.jsx, src/main.jsx, index.html and vite.config.js. Documented actors, system context, data-flow sequence, trust boundaries and repository mismatch.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §§0–1.
- **Technical decisions:** Browser and client-controlled state are untrusted; FastAPI is the intended business authority; PostgreSQL stores persistent business/financial metadata; PDF processing is transient.
- **Verification:** Static GitHub source inspection. README and package manifest describe a frontend-only app with no backend/database/auth dependency. No runtime test.
- **Dependencies:** Backend API/schema; Payments lifecycle; UI customer flow; Orchestra domain topology.
- **Risks:** Current repository is not yet the paid V1 architecture; production frontend/API origins are unconfirmed.
- **Next action:** Orchestra reconciles target boundaries; squads align concrete contracts.

### SEC-002 — Threat model
- **Status:** DONE — architecture documentation.
- **Work completed:** Defined attacker profiles/capabilities and 30 threats covering payment, webhooks, referrals, IDOR, database, secrets, admin, privacy, PDF, XSS/CSRF, analytics and availability.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §2.
- **Technical decisions:** P0/P1/P2/P3 severity model; browser-supplied values are attacker-controlled; UUID secrecy is not authorization.
- **Verification:** Threat-model review against VISION flows and inspected source. No exploit testing executed.
- **Dependencies:** All squads; detailed endpoint-level mapping depends on Backend and Payments contracts.
- **Risks:** Likelihood/residual ratings are qualitative until controls and telemetry exist.
- **Next action:** Orchestra accepts severity taxonomy; squads map controls to implementation.

### SEC-003 — Data classification and retention
- **Status:** DONE — architecture documentation.
- **Work completed:** Classified answers, recipient name, letter/PDF bytes, referral tokens, payment metadata, commission, payout, admin audit, logs and analytics; defined purpose, readers and proposed retention.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §3.
- **Technical decisions:** No permanent romantic content in business database by default; retain only minimum financial and attribution metadata; proposed retention durations are not locked.
- **Verification:** Reviewed against VISION privacy and data architecture sections. No database schema exists in the inspected baseline to validate.
- **Dependencies:** Backend schema; Payments financial records; UI browser storage/analytics; owner/legal retention decisions.
- **Risks:** Exact statutory, accounting and security retention periods require qualified review.
- **Next action:** Backend excludes content from persistent schema; owner approves retention schedule after legal/accounting review.

### SEC-004 — Transient content, logging, cache and disposal
- **Status:** DONE — architecture documentation.
- **Work completed:** Specified post-payment content transmission, memory-first PDF generation, bounded temporary disk fallback, cleanup, log allowlist, analytics prohibitions, cache headers and privacy notice changes.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §4.
- **Technical decisions:** No answer/PDF content in logs, APM, analytics, queues, business database or public storage; PDF responses use Cache-Control: no-store, private.
- **Verification:** Static inspection confirmed current sessionStorage contains answers and the privacy screen claims browser-only processing. No production log/analytics test run.
- **Dependencies:** Backend PDF/logging; UI privacy copy/storage; analytics configuration; owner/legal notice approval.
- **Risks:** Temporary filesystem/container snapshots and third-party telemetry require deployment-level validation.
- **Next action:** Backend demonstrates disposal; UI updates privacy notice; Security runs synthetic-content log/analytics scans after implementation.

### SEC-005 — Authentication, authorization, roles and RLS
- **Status:** DONE — architecture documentation.
- **Work completed:** Defined anonymous customer order capability, creator/admin authentication, role matrix, endpoint authorization, RLS/grant requirements, privileged function rules and negative access tests.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §5.
- **Technical decisions:** Customer accounts remain out of V1; creators are authenticated; admin MFA/RBAC; no direct frontend financial-table access; RLS plus least-privilege grants; service-role credentials backend-only.
- **Verification:** Architecture-level policy matrix only. No RLS policies created and no database tests run, consistent with scope.
- **Dependencies:** Backend schema/identity model; owner selects admin identity provider and anonymous recovery; Payments defines privileged event writers.
- **Risks:** No-account recovery and least-privilege backend DB role need cross-squad design.
- **Next action:** Backend supplies schema/grants and endpoint scopes; Orchestra decides recovery/identity provider; Security reviews implemented policies later.

### SEC-006 — API, browser, infrastructure and secret baseline
- **Status:** DONE — architecture documentation.
- **Work completed:** Specified strict validation, request/body limits, endpoint rate limits, CORS, CSRF applicability, browser security, headers, secret isolation/rotation, dependency scanning and deployment controls.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §6.
- **Technical decisions:** No private VITE_* secrets; exact-origin CORS; cookie-authenticated state-changing endpoints require CSRF controls; separate environments and dependency lock/scanning.
- **Verification:** Reviewed current package manifest and Vite config. No dynamic security-header test or dependency scan executed.
- **Dependencies:** Backend deployment/endpoints; UI domain; Orchestra hosting/domain decision.
- **Risks:** GitHub Pages-to-Render cross-site cookies may be blocked; CSP allowlist depends on payment and external assets.
- **Next action:** Orchestra confirms domains; Backend implements after authorization; UI inventories third-party scripts.

### SEC-007 — Payment and webhook attack analysis
- **Status:** DONE — architecture documentation.
- **Work completed:** Specified fixed INR 1,000 paise amount, order/payment binding, server verification, raw-body HMAC, event uniqueness, out-of-order handling, idempotent commission and refund/chargeback adjustments.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §7.
- **Technical decisions:** Browser callback is advisory only; verify signature and provider state; use x-razorpay-event-id uniqueness; one commission per eligible order; money in integer paise.
- **Verification:** Reviewed official Razorpay webhook guidance for raw-body signature, duplicate event ID and event-order caveat. No sandbox tests run.
- **Dependencies:** Payments owns provider lifecycle/signature/event contract; Backend owns transactional persistence; Security independently retests.
- **Risks:** Capture semantics, refund/dispute events and secret rotation need Payments specification.
- **Next action:** Payments delivers state machine and sandbox matrix; Backend aligns idempotency; negative tests follow implementation.

### SEC-008 — Referral and creator fraud analysis
- **Status:** DONE — architecture documentation.
- **Work completed:** Defined server-side last-eligible-click attribution, opaque token design, expiry, immutable order snapshot, cookie attributes, self-referral/click-injection controls and dashboard isolation.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §8.
- **Technical decisions:** Preserve locked 30-day same-browser/device rule; creator slug/client token are never authoritative; no IP-only self-referral rejection.
- **Verification:** Architecture threat analysis only; no browser matrix or fraud test run.
- **Dependencies:** Backend attribution contract; UI browser storage; owner/domain topology and eligibility timing decisions.
- **Risks:** GitHub Pages and Render are cross-site; third-party-cookie restrictions may break persistence; active-creator timing is open.
- **Next action:** Orchestra chooses domain/storage approach and eligibility timing; Backend designs attribution record.

### SEC-009 — PDF entitlement and delivery threats
- **Status:** DONE — architecture documentation.
- **Work completed:** Specified server-side paid entitlement, scoped high-entropy capability, expiry/revocation/retry, no-store streaming, filename safety, temporary file controls and abuse tests.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §9.
- **Technical decisions:** Remove direct client-side jsPDF export/share from paid flow; hiding controls or using localStorage flags is not security; re-check entitlement on every generation/retry.
- **Verification:** Static source inspection confirmed makePdf(), downloadPdf() and shareLetter() generate and deliver a complete PDF client-side without payment. No code changed and no runtime abuse test performed.
- **Dependencies:** Backend owns PDF generator/entitlement; UI removes client export and defines retry; Payments defines captured state.
- **Risks:** No-account recovery and loss of browser-held answers after payment require a coherent flow.
- **Next action:** UI/Backend propose fulfilment handoff; Security retests unpaid/cross-order/expired-token cases after implementation.

### SEC-010 — Security test matrix, severity workflow and release gate
- **Status:** DONE — architecture documentation.
- **Work completed:** Defined 28 security tests, P0/P1 severity and escalation workflow, absolute blockers, pilot acceptance criteria and implementation boundary.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md §10.
- **Technical decisions:** No release with unresolved Critical finding; High requires documented owner risk acceptance; security sign-off only after independent implementation verification.
- **Verification:** Test cases are specified but not executed; inspected main baseline has no backend/payment/database implementation to test.
- **Dependencies:** All squads provide evidence; Orchestra coordinates integrated gate; owner authorizes pilot.
- **Risks:** Security approval remains withheld until test evidence exists.
- **Next action:** Orchestra reviews consolidated handoff; SEC-011–SEC-014 remain later implementation/review tasks.

## Consolidated Squad 4 handoff — 2026-11-30

- **Task IDs:** SEC-001 through SEC-010 — all architecture documentation tasks DONE.
- **Deliverable:** security/SECURITY_ARCHITECTURE.md.
- **Branch:** squad/security-architecture.
- **PR:** #3 — https://github.com/chandravadiyaDeep/TellThem/pull/3 (OPEN; not merged).
- **Implementation status:** NOT AUTHORIZED / NOT PERFORMED.
- **Verification status:** Architecture and source inspection only; no runtime, backend, database, Razorpay sandbox, RLS or penetration tests executed.
- **Critical finding:** Current src/App.jsx creates, downloads and shares the full PDF client-side without payment. Paid V1 must remove this path and implement server-side verified entitlement before pilot.
- **Owner decisions:** Production frontend/API domain; anonymous paid-order recovery; exact preview boundary; referral persistence and creator active-status timing; admin identity provider/roles; retention schedule; commission hold/payout policy; incident/support owner; legal/privacy review.
- **Orchestra review requested:** ACCEPTED / CHANGES REQUESTED / BLOCKED decision against this handoff and cross-squad contracts.
- **Security sign-off:** NO. Implementation verification remains later work under SEC-011–SEC-014.

## Orchestra review

- **Reviewer:** Pending Orchestra
- **Review date:** Pending
- **Result:** Pending — ACCEPTED / CHANGES REQUESTED / BLOCKED
- **Required corrections:** To be recorded by Orchestra
- **Follow-up report reference:** This report, version 1.0

