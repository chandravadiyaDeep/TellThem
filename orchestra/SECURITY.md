# SQUAD 4 — SECURITY
**Document ID:** TT-SQUAD-SEC-001 · **Version:** 1.0 · **Status:** Assignment / architecture handoff required

## Mission
Independently protect customers, romantic letter content, creators, payment transactions, commission balances, admin operations, credentials, database records and infrastructure throughout design, implementation and release.

## Ownership
- Threat modelling and trust-boundary analysis.
- Privacy, data classification, retention and deletion requirements.
- API authentication/authorization requirements.
- Admin and creator access-control requirements.
- Payment and webhook security review.
- Referral abuse and attribution manipulation controls.
- PDF entitlement and delivery security.
- Secrets, CORS, browser storage, logging and analytics security requirements.
- Security test plan, vulnerability triage and release security sign-off.

## Explicit non-ownership
- Product-wide business decisions.
- Payment provider implementation ownership.
- Database schema implementation ownership.
- Visual design implementation.
- Waiving security release gates without owner approval and documented risk acceptance.

## Assigned work packages

### Architecture lock
- SEC-001: Build system context, data-flow and trust-boundary diagrams based on VISION and current repository state.
- SEC-002: Threat-model customer flow, referral link, browser storage, API, database, Razorpay checkout/webhooks, PDF generation/delivery, creator access and admin operations.
- SEC-003: Define data classification for answers, recipient name, referral token, payment identifiers, financial records, creator data, admin audit records and analytics.
- SEC-004: Define transient letter-content handling, no-content logging, memory/disk/temp-file policy, cache headers and disposal expectations.
- SEC-005: Define admin authentication, creator authorization, least privilege, service-role key isolation and database RLS expectations.
- SEC-006: Define API validation, rate limiting, abuse controls, CORS, CSRF applicability, secure headers and dependency/secret management.
- SEC-007: Define payment attack scenarios: client-side success forgery, amount tampering, signature bypass, webhook spoofing, replay and event ordering.
- SEC-008: Define referral attack scenarios: token forgery, click injection, attribution overwrite, expiry abuse, self-referral and cookie restrictions.
- SEC-009: Define PDF threats: unpaid download, guessed identifiers, entitlement replay, cache leakage, path traversal and cross-customer access.
- SEC-010: Produce security test matrix, severity rules, remediation workflow and release gate.

### Later implementation/review (blocked until owner approval)
- SEC-011: Review implemented controls and database policies.
- SEC-012: Execute negative authorization and payment/PDF abuse tests.
- SEC-013: Review dependency and secret scans, deployment configuration and logs.
- SEC-014: Track findings to closure and issue security sign-off recommendation.

## Required contracts to coordinate
- Backend: trust boundaries, data minimization, RLS, service-role handling, API auth, audit events and retention.
- Payments: signature/webhook verification, event replay, amount/currency validation, refund event integrity and secret management.
- UI/UX: safe storage, privacy notices, analytics minimization, error disclosure and no client-side entitlement.
- Orchestra/owner: risk acceptance, privacy/legal review, production domain, support/incident owner and release authorization.

## Required handoff contents
1. Threat model and diagrams.
2. Asset/data classification.
3. Trust boundaries and attacker capabilities.
4. Threat register with severity, likelihood, impact and mitigations.
5. Authentication/authorization matrix.
6. Data retention and deletion requirements.
7. Payment/webhook security requirements.
8. Referral abuse controls.
9. PDF entitlement and delivery controls.
10. Logging/analytics/secret-management rules.
11. Security test plan and release gates.
12. Open risks, owner decisions and implementation plan.

## Minimum security acceptance criteria
- No known unresolved critical/high security finding at pilot release unless owner explicitly accepts a documented exception.
- Browser cannot authoritatively mark an order paid or grant PDF entitlement.
- Every full-PDF request checks server-side entitlement.
- Webhook authenticity and replay safety are specified and tested.
- Creator can access only their own approved aggregate/performance and commission data.
- Admin operations require privileged authentication and are auditable.
- Customer answer/PDF content is excluded from logs, analytics, affiliate and admin sales reporting by default.
- Secrets are never committed to repository or exposed to frontend bundles.
- Database policies and API authorization are tested for both allowed and denied access.
- Referral attribution token cannot be forged or extended by client-side tampering.
- PDF responses have safe cache/access behaviour.
- Incident, vulnerability and release escalation paths are documented.

## Risks / open questions
- Current client-side PDF generation is an immediate paid-content bypass risk if retained unchanged after introducing payment.
- No backend currently exists according to repository README; trust boundaries and production controls need implementation.
- Browser-only referral persistence may be blocked or cleared; privacy and attribution trade-offs need owner decision.
- Need exact admin identity provider and role model.
- Need hosting configuration, public domain and operational access details.
- Privacy and consumer-law disclosures need qualified legal review.

## Handoff status
**Required:** submit `task-reports/SECURITY_REPORTS.md` with task IDs, status, evidence, blockers, decisions requested and next actions. No implementation or security sign-off during architecture lock.


# Execution Plan Addendum — Owner-controlled start
Planning version 1.1 · 2026-11-30  
State: ASSIGNED / READY — awaiting owner start instruction. Independent architecture/security review only; no production sign-off.

## Ordered work
1. SEC-001: Review VISION.md, README and repository architecture. Draw system context, data-flow and trust-boundary diagrams for visitor/browser/frontend/FastAPI/Supabase/Razorpay/webhook/PDF/creator/admin. Include the existing client-side jsPDF bypass risk.
2. SEC-002: Threat-model customer answers, recipient name, referral links/tokens, order/payment identifiers, creator balances, admin actions, webhooks, PDF delivery and secrets.
3. SEC-003: Classify data and define purpose, sensitivity, permitted readers, storage, retention and deletion.
4. SEC-004: Specify transient answer/PDF processing, memory/temp-file controls, redacted logs, analytics minimization, cache headers and disposal.
5. SEC-005: Define customer/creator/admin/service access matrix, authentication, least privilege, RLS and negative authorization cases.
6. SEC-006: Define validation, rate limiting, abuse controls, CORS, CSRF applicability, headers, dependency scanning, secret handling and deployment controls.
7. SEC-007: Model forged checkout success, amount tampering, signature bypass, fake/replayed/out-of-order webhooks and refund manipulation.
8. SEC-008: Model referral forgery, click injection, overwrite, expiry, inactive creator, self-referral, token theft and browser-storage limits.
9. SEC-009: Model unpaid PDF access, guessed IDs, cross-customer access, replay, cache leakage, path traversal and temporary-file exposure.
10. SEC-010: Define severity/triage, security test matrix, remediation evidence and release gates.

## Required deliverables
System/data-flow/trust-boundary diagrams; threat register with attacker/asset/scenario/impact/likelihood/mitigation/residual risk; data classification/retention map; authorization matrix; payment and referral abuse matrices; PDF delivery controls; logging/analytics/secrets/infrastructure requirements; security tests; release gates; owner decisions.

## Dependencies
SEC-001 precedes detailed threat analysis. SEC-002/003 can run in parallel. SEC-004/005 need Backend data/access proposals. SEC-007 needs Payments state/webhook design. SEC-008 needs Backend attribution proposal. SEC-009 needs Backend PDF/entitlement and UI flow. SEC-010 consolidates. Security must challenge unsafe assumptions independently.

## Reporting
Update task-reports/SECURITY_REPORTS.md after each task or finding. Final handoff lists SEC-001..SEC-010, diagrams, tests and unresolved critical/high findings. No release sign-off before implemented controls are verified.

## Stop conditions
Escalate permanent storage of letter content by default, frontend payment authority, cross-creator data access, secret leakage and unpaid PDF access. No implementation or production sign-off until Orchestra reconciles handoffs and owner authorizes the next phase.
