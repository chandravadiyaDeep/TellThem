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
