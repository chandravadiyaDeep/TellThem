# TellThem — Security Architecture & Threat Model

**Document ID:** TT-SEC-ARCH-001  
**Version:** 1.0  
**Status:** Architecture handoff — PROPOSED controls; not implementation evidence or production sign-off  
**Owner:** Squad 4 — SECURITY  
**Baseline reviewed:** 2026-11-30, latest main at review time  
**Tasks covered:** SEC-001 through SEC-010  
**Repository:** chandravadiyaDeep/TellThem

> This document is a security specification for Orchestra reconciliation. It does not authorize production implementation, migrations, live payments, deployment, or security sign-off. Locked VISION decisions are preserved. Recommendations and unresolved decisions are explicitly labelled.

---

## 0. Executive summary and review result

### 0.1 Product baseline preserved

The design below preserves the VISION baseline:

- Seven personalised romantic questions.
- Free creation and partial preview.
- ₹10 (1,000 paise) for the complete downloadable PDF.
- 35% gross commission (₹3.50 per eligible ₹10 purchase).
- Unique creator referral links; last eligible click within 30 days, same browser/device.
- No customer account requirement.
- Customer answers and PDF content are not permanently stored by default.
- Full PDF fulfilment only after server-side verified payment.
- React 19 + Vite / GitHub Pages, FastAPI / proposed Render, Supabase PostgreSQL, Razorpay preferred subject to merchant readiness.

No business rule is changed by this specification.

### 0.2 Current repository facts verified on main

The current repository is not yet the V1 paid architecture:

1. README.md describes a browser-only Vite + React app using jsPDF, sessionStorage and localStorage, with no application backend, database or authentication.
2. package.json includes React, React DOM and jsPDF; its scripts are dev, build and preview only. No test script is declared there.
3. src/App.jsx imports jsPDF and contains makePdf(), downloadPdf() and shareLetter(). Both downloadPdf() and shareLetter() generate a complete PDF in the browser without payment or backend entitlement.
4. The current preview displays the complete editable letter, and its download/share controls are available without a payment gate.
5. src/App.jsx stores recipient, questions and answers in sessionStorage under tellthem-session-v2. It stores recent question-set signatures, not answer text, in localStorage.
6. The current privacy screen says answers are processed in the browser and are not sent to an application server. This disclosure will become inaccurate when the V1 post-payment backend fulfilment flow is introduced and must be revised before launch.
7. The app loads GoatCounter only when VITE_GOATCOUNTER_URL is configured and calls its aggregate visit-count function. Security must preserve the rule that answer text, recipient name and PDF content are never analytics payloads.
8. vite.config.js sets the GitHub Pages project base to /TellThem/. The final production frontend origin and backend origin are not yet owner-confirmed.
9. No FastAPI backend, Supabase schema, RLS policies, payment integration or authentication implementation was found in the README/package manifest/current App.jsx inspection. This is a repository-state observation, not proof that no external service has been separately configured.

**Critical current-state finding:** The current client-side PDF export is a direct paid-content bypass if reused in the paid V1 flow. It must be removed or disabled from the paid production journey; hiding the button is not a security boundary.

### 0.3 Security disposition

**Architecture status: CONDITIONAL / READY FOR ORCHESTRA RECONCILIATION.**

The target architecture is viable if the mandatory controls in this document are adopted. The current repository is not production-ready for the paid V1 business model. No implementation controls have been tested, and no production security approval is issued.

---

# 1. SEC-001 — System context, data-flow and trust boundaries

## 1.1 System context

Actors and systems:

- Visitor/customer browser: creates answers, sees preview, starts checkout and receives PDF.
- Creator: distributes a unique referral link and may view only their own approved aggregate and commission information.
- Administrator: performs restricted affiliate, finance, support and security operations.
- React/Vite frontend: public, user-controlled code hosted on GitHub Pages or an owner-approved domain.
- FastAPI backend: proposed trusted business-rule and authorization authority.
- Supabase PostgreSQL: proposed persistent source of truth for orders, payments, attribution metadata, commissions, payouts and audit events.
- Razorpay: preferred external payment provider, subject to merchant onboarding and owner approval.
- PDF generation component: backend-side, transient fulfilment process.
- GoatCounter: aggregate analytics only, if retained and configured.
- Render: proposed backend hosting; hosting choice remains subject to the VISION/Orchestra decision process.

## 1.2 Target system context

~~~mermaid
flowchart TB
  C["Customer / Visitor Browser<br/>UNTRUSTED"]
  CR["Creator<br/>UNTRUSTED"]
  AD["Administrator<br/>PRIVILEGED HUMAN"]
  FE["React + Vite Frontend<br/>GitHub Pages / approved domain"]
  API["FastAPI API<br/>TRUSTED BUSINESS AUTHORITY"]
  DB[("Supabase PostgreSQL<br/>PERSISTENT BUSINESS RECORDS")]
  RP["Razorpay<br/>EXTERNAL PAYMENT PROVIDER"]
  WH["Webhook Receiver<br/>RAW BODY + SIGNATURE CHECK"]
  PDF["Transient PDF Fulfilment<br/>MEMORY / CONTROLLED TEMP"]
  GA["GoatCounter<br/>AGGREGATE ONLY"]

  C --> FE
  CR --> FE
  AD --> FE
  FE -->|"HTTPS, validated request"| API
  API -->|"least-privilege server credentials"| DB
  API -->|"server-created fixed-price order"| RP
  RP -->|"signed event"| WH
  WH --> API
  API -->|"verified paid entitlement + content"| PDF
  PDF -->|"private no-store response"| C
  FE -.->|"aggregate visit only; no content"| GA
~~~

## 1.3 Target data-flow sequence

~~~mermaid
sequenceDiagram
  participant V as Visitor Browser
  participant F as React Frontend
  participant B as FastAPI
  participant D as PostgreSQL
  participant R as Razorpay
  participant P as Transient PDF Service

  V->>F: Referral visit / create seven answers
  F->>B: Resolve referral slug
  B->>D: Validate active creator and record eligible click
  B-->>F: Opaque attribution capability (if eligible)
  V->>F: Complete answers and view partial preview
  F->>B: Create order (server fixes ₹10 / INR)
  B->>D: Persist pending internal order
  B->>R: Create provider order
  R-->>B: Provider order reference
  B-->>F: Checkout configuration
  F->>R: Customer checkout
  R-->>F: Browser checkout response (UNTRUSTED)
  F->>B: Submit checkout verification fields
  B->>R: Confirm provider payment state as needed
  R-->>B: Provider state
  R->>B: Signed webhook with raw body
  B->>B: Verify signature, event, order, amount and currency
  B->>D: Idempotently persist verified payment and entitlement
  B->>D: Create at most one eligible commission
  F->>B: Request fulfilment with order capability and answers
  B->>D: Verify paid entitlement and order capability
  B->>P: Generate PDF transiently
  P-->>F: PDF bytes with no-store headers
  B->>P: Dispose temporary content and file
~~~

The sequence is a target contract. Exact API paths, token transport, event ownership and ordering must be reconciled with Backend and Payments before implementation.

## 1.4 Trust boundaries

| Boundary | Untrusted input / risk | Required control |
|---|---|---|
| Browser → frontend | User controls browser, DOM, JS, storage and network | Treat all browser state and client code as attacker-controlled |
| Frontend → API | Modified JSON, replay, forged IDs, oversized payloads | HTTPS, strict schemas, limits, authorization, rate limits |
| Referral URL → API | Arbitrary slug, click injection, parameter overwrite | Resolve active slug server-side; record eligibility server-side |
| API → database | Privileged credential and query risk | Least privilege, parameterized SQL, RLS/grants, transaction integrity |
| API ↔ Razorpay | Forged client callback, wrong amount, spoofed/replayed webhook | Checkout signature and provider-state verification; raw-body webhook HMAC; event idempotency |
| API → PDF process | Content injection, memory/disk exposure, resource exhaustion | Validated inputs, isolated bounded process, no public file path, cleanup |
| Creator → API | Cross-creator IDOR and privilege escalation | Authenticated creator identity; derive scope from principal, never request ID |
| Admin → API | Account takeover and insider abuse | MFA, RBAC, step-up for financial actions, audit trail |
| API → analytics/logging | Accidental disclosure of intimate content | Allowlist metadata; redact request/response bodies and sensitive fields |

## 1.5 Attacker capabilities and assumptions

Assume an attacker can:
- Modify all JavaScript, HTML, local/session storage, cookies accessible to their browser, URL parameters and request bodies.
- Call API endpoints directly without using the frontend.
- Replay, reorder and race requests.
- Create multiple browser profiles, devices, IP addresses and accounts.
- Inspect public frontend bundles and network traffic.
- Attempt IDOR using identifiers learned from their own requests.
- Submit malicious names, Unicode, control characters, oversized strings and malformed JSON.
- Trigger webhook retries and duplicate delivery through provider-supported test/replay paths.
- Attempt credential stuffing, XSS, CSRF where cookie-authenticated state changes exist, SQL injection and resource exhaustion.

Do not assume an attacker can:
- Forge a valid Razorpay signature without the webhook secret.
- Read server-only secrets if they are correctly isolated.
- Access another user's private database records when all authorization controls are correctly implemented.

Security controls must not rely on obscurity of frontend code or UUIDs alone.

---

# 2. SEC-002 — Threat model and risk register

## 2.1 Severity model

Severity is based on plausible impact and exploitability:

- **Critical (P0):** unauthorised money movement/financial ledger corruption, unpaid paid-product bypass at scale, privileged compromise, or material exposure of intimate customer content.
- **High (P1):** cross-customer/creator access, payment/referral abuse with material financial impact, sensitive metadata disclosure, or significant service disruption.
- **Medium (P2):** constrained abuse or limited metadata exposure with compensating controls.
- **Low (P3):** low-impact hardening or informational issue.

Likelihood labels: Low / Medium / High. Residual risk is the expected risk after the specified controls and is not a claim that controls already exist.

## 2.2 Threat register

| ID | Asset / actor | Threat scenario | Impact | Likelihood before controls | Initial severity | Mandatory mitigation | Residual target |
|---|---|---|---|---|---|---|---|
| T-01 | Paid PDF / customer | Invoke current client-side jsPDF export without paying | Product bypass, revenue loss | High | Critical | Remove paid export path; server generates PDF only after verified entitlement | Low |
| T-02 | Payment / attacker | Forge browser success callback | Unpaid fulfilment | High | Critical | Browser callback is advisory; backend signature/provider-state checks | Low |
| T-03 | Order / attacker | Change amount or currency in request | Underpayment / ledger mismatch | High | Critical | Server-fixed 1,000 paise INR; compare provider order/payment | Low |
| T-04 | Webhook / attacker | Fake webhook or alter payload | False paid state | Medium | Critical | HMAC-SHA256 on exact raw body; reject invalid signature before processing | Low |
| T-05 | Webhook / attacker | Replay same valid event | Duplicate commission/fulfilment | High | Critical | Unique provider event ID, transactional idempotency and unique order commission | Low |
| T-06 | Webhook / provider delivery | Events arrive out of order | State regression / incorrect entitlement | Medium | High | Monotonic transition rules; reconcile provider state; tolerate delayed event | Low |
| T-07 | Payment / attacker | Reuse payment ID against another internal order | Cross-order fulfilment | Medium | Critical | Bind provider order ID, payment ID, amount, currency and internal order | Low |
| T-08 | Commission / attacker | Trigger duplicate payment or race fulfilment requests | Duplicate commission | Medium | Critical | Unique constraint per eligible order; one DB transaction and idempotency key | Low |
| T-09 | Commission / fraudster | Refund/chargeback after commission approval/payout | Financial loss | Medium | High | Reversal/adjustment ledger entries and payout hold policy decision | Medium |
| T-10 | Referral / creator | Forge or edit affiliate identifier/token | Wrong creator credited | High | High | Server-issued opaque token; server-side attribution record and signature/lookup validation | Low |
| T-11 | Referral / fraudster | Click injection or automated fake clicks | Misleading analytics/attribution abuse | High | Medium | Rate limits, anomaly signals, deduplication and conversion-based commission only | Medium |
| T-12 | Referral / creator | Overwrite attribution outside last-eligible-click rule | Commission theft | Medium | High | Transactional server-side last eligible click; 30-day expiry; immutable order snapshot | Low |
| T-13 | Referral / affiliate | Self-referral or coordinated purchases | Unjustified commission | Medium | High | Eligibility policy, signals, review and reversal; avoid IP-only automatic rejection | Medium |
| T-14 | Creator data / affiliate | Change creator ID in dashboard API (IDOR) | Cross-creator financial disclosure | Medium | High | Principal-scoped queries and object authorization | Low |
| T-15 | Admin / attacker | Compromise admin credential | Financial and account control | Medium | Critical | MFA, least privilege, restricted onboarding, session control, alerts and audit | Medium |
| T-16 | Database / attacker | Missing RLS or broad grants expose tables | Financial/customer metadata disclosure | Medium | Critical | RLS plus grants, negative tests, no direct frontend financial access | Low |
| T-17 | Secrets / attacker | Supabase service key or Razorpay secret leaks to Vite bundle/repo/log | Database/payment compromise | Medium | Critical | Backend-only secret manager/environment, scanning, rotation procedure | Low |
| T-18 | API / attacker | SQL injection or unsafe dynamic query | Data exfiltration/corruption | Medium | High | Parameterized SQL, safe ORM use, schema validation and tests | Low |
| T-19 | API / attacker | Oversized or repeated PDF requests | Cost/availability exhaustion | High | High | Request size caps, per-order and IP/user quotas, timeouts, concurrency caps | Medium |
| T-20 | Customer content / attacker | Answers or PDF appear in logs, traces, analytics or crash reports | Intimate content exposure | Medium | Critical | Field allowlist logging; body capture disabled; scrub monitoring and analytics | Low |
| T-21 | PDF / attacker | Guess order ID or download URL | Unpaid/cross-customer download | Medium | Critical | High-entropy scoped capability plus paid-state authorization on every request | Low |
| T-22 | PDF / attacker | Reuse expired/consumed entitlement token | Repeated unauthorized delivery | Medium | High | Expiry, scope, revocation/rotation and controlled retry semantics | Low |
| T-23 | PDF / attacker | Shared cache/CDN/browser caches private PDF | Cross-user content exposure | Medium | Critical | Cache-Control no-store, private; no public storage/CDN caching | Low |
| T-24 | PDF / attacker | Path traversal or predictable temp filename | Read/write arbitrary files | Low | High | No user-controlled paths; random temp names; isolated directory and cleanup | Low |
| T-25 | Browser / attacker | XSS steals tokens or reads in-memory answers | Customer content / capability theft | Medium | High | Avoid unsafe HTML; output encoding; CSP where deployable; dependency review; short token lifetime | Medium |
| T-26 | Cookie/API / attacker | CSRF against cookie-authenticated state-changing endpoint | Unauthorized state change | Medium | High | SameSite policy, CSRF token/origin checks for unsafe methods, no state change on GET | Low |
| T-27 | Analytics / vendor | Analytics script or event payload receives content | Privacy disclosure | Low/Medium | High | Aggregate-only analytics; no form values, names, order capability or PDF events with content | Low |
| T-28 | Dependency / attacker | Vulnerable or compromised npm/Python package | Code execution/data compromise | Medium | High | Lockfiles, dependency scanning, updates, provenance and minimal dependencies | Medium |
| T-29 | Admin / insider | Finance/support admin reads or exports excessive data | Insider privacy/financial abuse | Medium | High | Separate roles, masked fields, reasoned access, audit and export restrictions | Medium |
| T-30 | Attribution / browser | Browser clears/rejects referral cookie or changes device | Legitimate creator loses attribution | High | Medium | Document same-browser/device limitation; robust approved first-party storage; no silent cross-device claim | Medium |

## 2.3 Abuse-case handling principles

- A valid payment is not proof that the customer is the cardholder for all fraud purposes; follow provider status and dispute signals.
- An IP address is a weak shared-network signal and must not alone establish self-referral.
- A UUID is not an authorization mechanism.
- A signed token is not a substitute for checking order state, expiry, scope and revocation.
- A valid webhook signature proves the payload was signed by the provider secret holder; it does not remove the need to validate event type, entity relationships, amount, currency and current state.
- Logs and observability platforms are separate data processors and must be included in the privacy threat model.

---

# 3. SEC-003 — Data classification, purpose and retention

## 3.1 Classification levels

- **C0 Public:** intended for public display.
- **C1 Internal:** ordinary operational metadata.
- **C2 Confidential:** account, referral and transaction metadata.
- **C3 Sensitive:** personal or financial information requiring strict access.
- **C4 Highly sensitive content / credentials:** romantic answers, recipient name when linked to a letter, PDF bytes, authentication/payment secrets.

## 3.2 Data inventory and lifecycle

| Data element | Class | Purpose | Permitted readers | Persistence / retention requirement |
|---|---|---|---|---|
| Public question bank | C0 | Build the letter flow | Public | Repository |
| Recipient type | C1 | Personalisation | Browser; transient fulfilment only if needed | Browser session; do not persist in business DB |
| Recipient name | C4 when linked to letter | Address PDF | Customer browser; transient PDF process only | No permanent storage; dispose after fulfilment |
| Question answers | C4 | Compose letter | Customer browser; transient fulfilment process | No permanent storage by default; no logs/analytics |
| Complete letter text | C4 | PDF generation | Browser before purchase as customer draft; transient fulfilment process | No persistent business record |
| PDF bytes | C4 | Download | Entitled customer only | Stream; no permanent object storage by default |
| Referral slug | C1 | Resolve creator link | Public / backend | Creator record lifecycle |
| Referral click record | C2 | Attribution and abuse review | Backend; restricted admin | Retain minimum necessary; proposed 90 days after attribution expiry, owner/privacy review required |
| Attribution capability/token | C3 | Same-browser attribution | Browser/API only | 30-day maximum attribution window; revoke/expire |
| Internal order ID | C2 | Transaction reference | Customer capability scope, backend, authorized admin | Financial/business retention schedule; legal/accounting review |
| Provider order/payment ID | C2 | Reconciliation | Backend, finance admin | Financial retention schedule |
| Amount/currency/payment state | C2 | Accounting and fulfilment | Backend, finance admin | Financial retention schedule |
| Payment instrument details | C3 | Not needed by TellThem | Razorpay only | Do not collect/store card/bank credentials |
| Commission ledger | C2 | Creator payable accounting | Finance admin; creator own summary | Financial retention schedule; append-only corrections |
| Payout/bank details | C3 | Creator payment | Finance-restricted personnel/provider | Avoid storing where provider transfer workflow can be used; encrypt/mask if storage approved |
| Creator profile/contact | C2/C3 | Partner operations | Creator own profile; authorized admin | Contract/partner retention schedule |
| Admin identity/session | C3 | Privileged access | Identity provider/admin security | Identity provider policy; short sessions |
| Admin audit events | C2/C3 | Accountability | Security/admin restricted | Retain under approved security/accounting schedule |
| Request ID, route, status, latency | C1 | Operations | Operators | Proposed 30 days; no content fields |
| IP / abuse signal | C2 | Rate limiting/fraud | Restricted security/operations | Minimize and expire; proposed 30 days unless incident/legal hold |
| Aggregate visit count | C0/C1 | Site measurement | Public aggregate | Vendor policy; no answer/name payload |

Retention periods marked proposed are not locked VISION decisions. Orchestra/owner and legal review must approve exact periods and applicable obligations.

## 3.3 Database separation

Persistent database tables must contain only business and financial metadata required by V1. Do not add columns for recipient_name, answers, letter_text, PDF_blob, PDF_url or raw checkout/webhook body.

Recommended logical separation:
- Persistent business schema: affiliates, referral_attributions (minimal metadata), orders, payments, commissions, payouts, webhook_events (minimal verified metadata), admin_audit_logs.
- Transient processing memory/workspace: recipient name, answers, rendered letter, PDF bytes.
- External provider: payment instrument and regulated payment data handled by Razorpay.

If a temporary content job table is proposed, it is a change to the no-permanent-content baseline and requires explicit Security and owner approval.

---

# 4. SEC-004 — Transient content, logging, cache and disposal

## 4.1 Required content lifecycle

1. During free creation, answer data remains in browser memory/session as currently implemented, subject to UI/UX review of session persistence and clear controls.
2. Browser may build the approved partial preview locally. The exact preview boundary is OPEN in VISION and requires owner approval.
3. After verified payment, the customer submits only the content needed for PDF generation.
4. Backend validates the paid entitlement and order capability before accepting content.
5. Backend validates schema, field lengths, character encoding and total request size.
6. PDF is generated in memory where practical.
7. If disk is unavoidable, use an isolated private temporary directory, random server-generated filename, restrictive permissions, bounded file size, no static-file serving, cleanup in finally/exception/shutdown paths and short TTL cleanup.
8. Stream the PDF directly to the entitled customer.
9. Clear references and temporary files as soon as fulfilment is complete.
10. Do not persist content to database, object storage, backups, analytics, logs, traces, crash reports or support exports.

## 4.2 Memory and disk expectations

- Prefer in-memory buffers for both document assembly and PDF generation.
- Bound worker memory, payload size, execution time and concurrent generation.
- Do not use user-supplied filenames or filesystem paths.
- Do not write to a public web root or shared public bucket.
- Do not place content in job queues or dead-letter queues unless an approved architecture change explicitly defines encryption, access, TTL and deletion.
- Do not assume container ephemeral storage is automatically erased at a specific time; explicitly clean up and avoid unnecessary disk writes.
- Never include content in exception messages or diagnostic dumps.
- Do not persist request bodies in APM or reverse-proxy logs.

## 4.3 Logging allowlist

Allowed operational fields:
- request_id / correlation_id
- route template (not raw query containing tokens)
- internal order reference where access-controlled
- provider event identifier
- event type
- processing state
- status code
- duration
- safe error category
- deployment/version identifier
- authenticated actor ID for privileged actions

Prohibited fields:
- recipient name
- question text paired with answers
- answer text
- full letter
- PDF bytes or extracted text
- raw request/response bodies for fulfilment endpoints
- cookies, bearer tokens, attribution capabilities or download capabilities
- Razorpay secret, webhook secret, Supabase service key
- card, UPI PIN, CVV, bank credentials or other payment authentication data

Logging must use an explicit field allowlist, not a denylist alone. Configure exception handlers and tracing instrumentation to avoid serializing Pydantic request models containing letter content.

## 4.4 Analytics rules

- GoatCounter may count aggregate page visits only if configured.
- Never send answers, recipient name, letter text, PDF content, raw referral token, order capability or payment credential to analytics.
- Do not put sensitive values in URL query strings, page titles, custom event names or referrers.
- Do not instrument textarea values or DOM snapshots.
- Disable session replay and form capture for all customer-content screens unless a future privacy-reviewed opt-in design is approved.
- Verify analytics network requests in browser tests using synthetic content.

## 4.5 HTTP and browser cache rules

PDF and content-bearing fulfilment responses must include:
- Cache-Control: no-store, private
- Pragma: no-cache (compatibility)
- X-Content-Type-Options: nosniff
- Content-Type: application/pdf
- Content-Disposition: attachment with a server-sanitized filename

Do not rely on cache headers alone to prevent a customer from saving a downloaded PDF. The privacy promise is that TellThem does not retain the content by default, not that the recipient cannot retain the file after delivery.

Do not place private PDF responses behind a shared cache/CDN. Ensure reverse proxy and host logging do not capture content.

## 4.6 Privacy disclosure requirement

The current privacy page says the app processes answers only in the browser and uses no application server. This statement must be updated before the paid flow launches. The notice must clearly state:
- Answers remain in the browser during creation.
- After payment verification, the required letter content is sent to TellThem's backend to generate the PDF.
- The content is processed temporarily and is not permanently stored by default.
- Payment provider processes payment data; TellThem retains only necessary payment references/status and financial metadata.
- Analytics receives aggregate visit data only and not letter content.
- Creators do not receive customer identity, answers or PDF.
- Contact route for privacy requests and applicable retention exceptions.

Legal review of the final notice and applicable Indian privacy/consumer obligations remains required.

---

# 5. SEC-005 — Authentication, authorization, roles and RLS

## 5.1 Authentication model

- Customer accounts remain out of V1.
- Customer access to an order/PDF therefore requires an unguessable, scoped order capability or an equivalent recovery mechanism.
- Creator dashboard access requires an authenticated creator identity. A referral slug is not authentication.
- Admin access requires an approved identity provider or secure authentication system with MFA; do not implement ad hoc password storage without an approved design.
- Service-to-service and webhook trust use separate credentials/signatures and must not reuse human sessions.

## 5.2 Anonymous customer order capability

Recommended pattern:
- Generate at least 256 bits of cryptographically secure randomness.
- Bind capability to one internal order and only the operations required (status and fulfilment retry).
- Store only a hash of the capability server-side.
- Enforce expiry, revocation and rate limits.
- Do not expose capability in analytics, logs, third-party URLs or referrer headers.
- Prefer a Secure, HttpOnly, SameSite cookie on an approved same-site API domain where deployment allows it.
- If browser storage is required, document XSS exposure and use short-lived access plus a deliberate recovery design.
- Never use sequential order IDs, email/name, payment ID or UUID secrecy alone as the capability.

No-account recovery after the browser closes is an OPEN contract: VISION requires retry after payment but no customer account. Orchestra/owner must choose a privacy-compatible recovery method. Do not silently introduce email collection or a customer account.

## 5.3 Role and permission matrix

Legend: **Own** = own record only; **Scoped** = only fields/records required for role; **No** = denied; **System** = backend service authority after validating event/state.

| Resource / action | Anonymous customer | Authenticated creator | Support admin | Finance admin | Security admin | Super admin | Backend/payment worker |
|---|---|---|---|---|---|---|---|
| Public questions / public content | Read | Read | Read | Read | Read | Read | Read |
| Create order | Own capability | No | No | No | No | No | System |
| Read order status | Own capability | No | Scoped metadata | Scoped metadata | Scoped metadata | Scoped metadata | System |
| Read payment instrument data | No | No | No | Provider only; no raw credentials | No | No | No raw credentials |
| Read payment status/reference | Own capability | No | Scoped | Yes | Scoped | Yes | System |
| Submit letter content for fulfilment | Own paid capability | No | No | No | No | No by default | Transient only |
| Read answers / PDF content | Own browser/delivery | No | No by default | No | No by default | No by default | Transient fulfilment only |
| Read creator profile | No | Own | Scoped | Scoped | Scoped | Yes | System |
| Read referral aggregate | No | Own | Scoped | Scoped | Scoped | Yes | System |
| Read commission ledger | No | Own summary only | No by default | Yes | Read for investigation | Yes | System |
| Modify commission ledger | No | No | No | Controlled adjustment via compensating entry | No | Dual-control/approved workflow | System |
| Request payout | No | Own | No | No | No | No | System |
| Approve/record payout | No | No | No | Yes, with step-up | Review/audit | Restricted | System |
| Manage creator status | No | No | No | No | No | Yes | System |
| Read audit logs | No | No | No | Finance subset | Yes | Restricted | System |
| Change roles/secrets/security settings | No | No | No | No | Security-approved | Restricted dual control | System |

Admin role assignment and emergency access require an explicit owner-approved identity/role policy. Support admins must not gain letter-content access as a convenience.

## 5.4 API authorization requirements

- Deny by default.
- Every non-public endpoint must declare its required principal, role, resource scope and permitted action.
- Derive creator identity from the authenticated session; never accept a creator_id supplied by the client as the authorization source.
- Derive order ownership from the scoped capability; do not trust an order_id alone.
- Every order/payment/PDF operation must verify the internal order ↔ provider order ↔ provider payment relationship.
- Admin endpoints require role and action-level authorization, not merely “is logged in”.
- Sensitive financial actions require reauthentication/step-up and an audit reason.
- Never allow frontend users to write payment, commission, payout, webhook or audit tables directly.

## 5.5 RLS and database grant requirements

RLS is defence in depth, not a substitute for API authorization. Since the target architecture routes business access through FastAPI, the frontend should have no direct privileges on financial tables.

Required controls for exposed schemas:
- Enable RLS on all tables in exposed schemas.
- Apply explicit grants that match each role; RLS does not itself revoke SQL privileges.
- Revoke unnecessary anon/authenticated SELECT/INSERT/UPDATE/DELETE privileges.
- Use a private schema for internal tables where practical.
- Use a narrowly privileged backend database role where supported; avoid making the general-purpose service role the default for every operation.
- Keep service-role/secret keys on the server only. Supabase documents that service-role/secret access bypasses RLS.
- If service-role is required, isolate it in backend secret storage, limit code paths, never pass user-supplied JWT context without understanding the effective role, and enforce explicit application authorization before every query.
- Test both permitted and denied access for anon, authenticated creator and each admin role.
- Review views, functions, triggers and RPC separately; a privileged SECURITY DEFINER function must have a safe fixed search_path, schema-qualified references, minimal grants and tests.
- Financial mutations should occur in a transaction and through narrow functions/queries with invariant checks.
- Prevent creator/customer roles from writing commission amounts, payment state, payout state or attribution ownership.

Table-level requirements (exact schema remains Backend-owned):

| Table | Browser anon/auth grants | Creator access | Admin access | Security requirement |
|---|---|---|---|---|
| affiliates | None | Own safe profile only via API | Super-admin scoped | No public listing of private creator details |
| referral_attributions | None | None | Restricted aggregate/finance | Token hashes only; no raw capability |
| orders | None | None | Scoped metadata | No letter content columns |
| payments | None | None | Finance | Unique provider payment ID; no instrument credentials |
| commissions | None | Own summary via API only | Finance | Unique eligible order; ledger corrections append-only |
| payouts | None | Own status via API only | Finance | Bank details masked/restricted |
| webhook_events | None | None | Security/finance restricted | Unique provider event ID; no raw sensitive body |
| admin_audit_logs | None | None | Security restricted | Append-only/protected; no content |

## 5.6 Required negative authorization tests

- Anonymous SELECT/INSERT/UPDATE/DELETE against each financial table is denied.
- Creator A cannot read or mutate Creator B profile, clicks, orders, commissions or payout records by changing path/body IDs.
- Creator cannot update its own commission amount or status.
- Customer capability for order A cannot read order B or download B's PDF.
- Customer cannot mark payment captured or create commission.
- Support admin cannot access answer/PDF content or approve payout.
- Finance admin cannot alter admin roles or read romantic content.
- Security admin can inspect security metadata but not routine letter content.
- A service-role code path still enforces application authorization and does not return unrestricted rows to callers.

---

# 6. SEC-006 — API, browser, infrastructure and secret baseline

## 6.1 Input validation

- Use strict typed request schemas.
- Reject unknown fields on sensitive endpoints unless an explicit compatibility requirement exists.
- Validate recipient name length and allowed control characters; preserve legitimate Unicode.
- Bound each answer and total answer payload. Current UI max is 1,200 characters per answer; Backend/UI must reconcile server limits with this UI limit.
- Bound question count to exactly seven and validate question IDs against the current allowed question set; do not accept arbitrary HTML or server template instructions.
- Normalize only where semantically safe; do not mutate user prose unexpectedly.
- Reject path separators and control characters in filenames; generate filenames server-side.
- Limit request body size, JSON depth, PDF generation time, memory and concurrency.
- Use parameterized queries; never concatenate user input into SQL, shell commands, file paths or template source.
- Treat letter text as untrusted text; escape when rendering HTML and avoid unsafe HTML injection.

## 6.2 Rate limits and abuse controls

Starting limits for load/security testing, not locked product limits:

| Operation | Initial proposed limit | Additional control |
|---|---:|---|
| Referral resolution/click | 30 requests/minute/IP | Deduplicate repeated same token/session signals; bot anomaly review |
| Order creation | 5 requests/minute/IP and 3 active attempts/session | Server idempotency key; one intended order flow |
| Checkout verification | 10 requests/minute/order | Bind to internal order; no state mutation on invalid signature |
| PDF fulfilment | 3 attempts/order per short window | Per-order concurrency lock; retry policy for genuine failures |
| Creator login | 5 failed attempts/15 minutes/account | MFA where supported; progressive delay |
| Admin login | 5 failed attempts/15 minutes/account | MFA, alerting, account recovery restrictions |
| Admin sensitive action | Per-user business quota | Step-up auth and audit |

Tune after observed legitimate traffic. Use distributed rate limiting if backend runs multiple instances. IP-only controls are insufficient; combine principal, order, device/session and endpoint-specific quotas without invasive fingerprinting.

## 6.3 CORS and CSRF

- Allow only exact approved frontend origins; no wildcard with credentials.
- Confirm the final GitHub Pages/custom domain and backend host before setting allowlist.
- CORS is not authentication; direct non-browser API calls remain possible.
- If cookie credentials are used cross-origin, explicitly configure allowed origin, credentials and preflight methods/headers.
- If frontend and backend are cross-site (e.g. GitHub Pages origin and a Render host), SameSite=None; Secure may be required for cookies, but browser third-party-cookie restrictions can still break attribution/session persistence. Prefer an owner-approved custom frontend domain with API on the same registrable site where feasible.
- For cookie-authenticated state-changing requests, use CSRF protection appropriate to the chosen deployment: SameSite, Origin/Referer validation and/or CSRF token. Never mutate state via GET.
- Webhook endpoint is authenticated by provider signature, not browser CORS.

## 6.4 Browser security

- No secrets in Vite env variables; VITE_* values are compiled into public bundles.
- Do not put service keys, private signing keys, Razorpay key secret or webhook secret in frontend code.
- Use output encoding and avoid dangerouslySetInnerHTML.
- Define a Content Security Policy compatible with approved payment checkout and font/analytics origins; avoid unsafe-inline/unsafe-eval where practical and use nonces/hashes if needed.
- Add appropriate security headers at hosting/CDN/backend layer: HSTS after HTTPS readiness, X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin or stricter, frame-ancestors via CSP, and a restrictive Permissions-Policy.
- Keep third-party scripts to the minimum. Review GoatCounter and external font loading as third-party dependencies.
- Do not store payment or fulfilment bearer tokens in localStorage if an HttpOnly same-site cookie design is available.
- Clear answer state on explicit reset; document sessionStorage behavior and consider inactivity expiry. Do not claim that tab storage is server-side persistence.

## 6.5 Secrets and key management

| Secret | Location | Prohibited location |
|---|---|---|
| Razorpay key secret | Backend secret store/environment | Browser bundle, repo, client logs |
| Razorpay webhook secret | Backend secret store/environment | Browser bundle, repo, request logs |
| Supabase service-role/secret key | Backend only, least-use path | VITE_* env, public GitHub Pages |
| Database password | Backend secret store | Source, report, frontend |
| JWT/capability signing key if used | Backend secret store with rotation plan | Browser/repo |
| Admin identity-provider client secret | Backend secret store | Frontend |
| Monitoring DSN if sensitive | Backend/approved build config | Do not assume all DSNs are secret; classify provider guidance |

Rules:
- Separate development, test/sandbox and production secrets.
- Use least privilege and restrict who can view/change production secrets.
- Rotate immediately after suspected exposure.
- Do not print secrets during startup or diagnostics.
- Scan commits and built bundles for secret patterns.
- Revoke old credentials after rotation.
- Document recovery/rotation owner and incident contact.
- Use a dedicated webhook secret; rotate it using provider-supported procedures and account for retries/replays signed with an old secret according to provider guidance.

## 6.6 Dependency and deployment security

- Commit npm and Python dependency lockfiles.
- Run dependency vulnerability scanning on PR and scheduled cadence.
- Pin or constrain dependencies and review breaking upgrades.
- Minimize runtime dependencies, especially PDF, auth and payment libraries.
- Use protected GitHub branches and review requirements for release-critical changes.
- Separate test/sandbox from production.
- Do not deploy debug mode or interactive docs publicly unless access is restricted and approved.
- Restrict admin routes and operations at application level; hidden frontend navigation is not protection.
- Monitor backend health and payment/webhook processing without content logging.
- Define backup/restore and incident response for financial records.
- Do not put secrets or sample customer content in GitHub Actions logs/artifacts.

---

# 7. SEC-007 — Payment and webhook threat analysis

## 7.1 Payment invariants

1. Server fixes price to INR 1,000 paise for the V1 product.
2. Client-provided amount/currency is ignored or rejected.
3. Internal order ID and provider order ID are bound one-to-one.
4. Checkout success callback is untrusted input.
5. Payment signature verification occurs server-side.
6. Provider payment must be in the required captured/settled state defined by Payments; authorization alone must not unlock fulfilment if capture is required.
7. Amount, currency, provider order reference and payment state must match the internal order.
8. A payment ID cannot be reused against a different order.
9. Webhook signature is checked against the exact raw request bytes before JSON parsing or business mutation.
10. Provider event ID is stored under a unique constraint; duplicate delivery is a no-op after verification.
11. State transitions are monotonic/validated; out-of-order events cannot regress a paid/refunded order.
12. Payment, entitlement and commission side effects are transactional/idempotent.
13. Refunds and chargebacks create compensating financial ledger entries; no silent edits.
14. Reconciliation compares provider records with internal records.

## 7.2 Attack matrix

| Attack | Example | Required defence | Test evidence |
|---|---|---|---|
| Fake success | Call frontend success endpoint with invented payment ID | Verify signature and provider state | Fake IDs rejected; no entitlement |
| Amount tampering | Change ₹10 to ₹1 or ₹0.01 | Backend constant/price lookup; compare amount in paise | Request tampering cannot alter provider order |
| Currency tampering | Change INR to another currency | Server fixes INR | Non-INR rejected |
| Checkout signature bypass | Send malformed/forged signature | Constant-time HMAC compare with provider-defined payload | Invalid signature rejected |
| Wrong provider order | Payment from order X supplied for order Y | Bind order/payment/provider IDs | Cross-order verification rejected |
| Webhook spoof | Send event without valid signature | Raw-body HMAC verification | Invalid signature receives no state change |
| Webhook replay | Re-send valid event | Unique event ID and idempotent transaction | Same event processed once |
| Out-of-order event | Captured before authorized event is processed | State machine + provider reconciliation | No regression / no duplicate effect |
| Duplicate capture | Multiple payment events or callbacks | Unique payment ID/order commission constraint | One paid state and one commission |
| Refund replay | Duplicate refund event | Event idempotency and cumulative refund validation | One reversal per refund |
| Chargeback | Dispute after payout | Dispute state and compensating ledger adjustment | Correct negative balance/hold behavior |
| Webhook secret rotation | Delayed event signed with previous secret | Documented overlap/recovery procedure | Old/new secret behavior tested |

## 7.3 Webhook processing algorithm requirements

1. Read raw request bytes without re-serializing JSON.
2. Read provider signature header and unique event ID.
3. Validate HMAC-SHA256 using the configured webhook secret and provider-specified encoding.
4. Reject invalid signature before parsing/processing.
5. Parse verified payload.
6. Validate supported event type and required fields.
7. Begin database transaction.
8. Insert event ID into webhook_events with unique constraint; if already present and completed, acknowledge as duplicate without repeating side effects.
9. Lock/re-read related order/payment state.
10. Verify provider order/payment IDs, amount, currency and permissible transition.
11. Apply payment/order state transition and any idempotent entitlement/commission effect.
12. Mark event processed in the same transaction or use a robust processing state with retry/recovery semantics.
13. Commit, then return successful acknowledgement.
14. Alert on invalid signatures, repeated failures, mismatches and stuck events without logging raw content or secrets.

The webhook handler must tolerate duplicates and out-of-order events. Razorpay documentation explicitly describes unique x-razorpay-event-id and non-guaranteed event ordering.

## 7.4 Commission boundary

- Commission is computed server-side from the locked gross price: 35% × ₹10 = ₹3.50.
- Use integer paise for all arithmetic: ₹350 commission on ₹1,000 paid amount.
- Commission eligibility requires a verified eligible payment and valid attribution snapshot.
- Enforce one commission per eligible order with a database unique constraint.
- Store the applied rate and amount as a transaction snapshot so later rate changes cannot rewrite history.
- Failed/abandoned payments create no commission.
- Refund/chargeback creates reversal/adjustment entries linked to the original commission and provider event.
- Payout and hold-period policy remains OPEN; the proposed seven-day hold is not locked.
- Commission balance is derived from immutable ledger entries, not a client-writable balance field.

---

# 8. SEC-008 — Referral and creator fraud analysis

## 8.1 Attribution invariants

- Unique creator slug maps to one creator record.
- Only active creators are eligible.
- A browser-supplied creator ID is never authoritative.
- Last eligible click wins within the locked 30-day window, same browser/device.
- Attribution is recorded server-side with timestamp and expiry.
- Order captures an immutable reference to the attribution that won at order creation/eligibility time.
- A direct visit with no eligible attribution earns no commission.
- A later eligible click may replace an earlier attribution before the order according to the VISION rule.
- After order creation, attribution snapshot must not be overwritten by later clicks.
- Attribution token is a capability, not proof of human identity and not an anti-fraud guarantee.

## 8.2 Token recommendation

Preferred design is an opaque, high-entropy token issued by the backend and bound to a server-side attribution record. The server stores a hash of the token (or a keyed digest) and metadata such as creator ID, issued_at, expires_at, last_eligible_click_at and status. If a signed structured token is selected instead, sign with a backend-only key, include issuer/audience/purpose/issued-at/expiry and a unique ID, and still validate the server-side attribution record and status.

Do not encode mutable commission amounts or allow the browser to supply a creator ID as proof. Do not accept a token beyond the 30-day window or after creator suspension where the eligibility rule says inactive creators cannot receive credit.

## 8.3 Cookie and browser storage

Preferred when frontend/backend deployment supports same-site cookies:
- Server-set Secure, HttpOnly, SameSite cookie.
- Narrow Path and host scope; consider __Host- prefix where same-host constraints apply.
- Max-Age no greater than the approved 30-day attribution window.
- Token is opaque and carries no customer answer or financial data.
- CORS credentials are exact-origin allowlisted if cross-origin.
- CSRF/origin controls apply to state-changing endpoints.

Deployment issue: GitHub Pages project domain and a Render API domain are normally different sites. A cross-site cookie may require SameSite=None; Secure, and browser third-party-cookie restrictions can block it. This may undermine the locked same-browser/device attribution promise. Orchestra/owner must choose an approved custom domain/API topology or a privacy-reviewed browser storage alternative. Do not assume cookie persistence works across all browsers.

If a JS-readable browser token is unavoidable, it is exposed to XSS. Keep it opaque, limited to attribution only (never order/PDF access), validate server-side, avoid localStorage if a safer mechanism is available, and document the trade-off.

## 8.4 Fraud scenarios and controls

| Scenario | Control |
|---|---|
| Fake slug | Backend lookup; unknown/inactive slug yields no attribution |
| Token forgery | Random unguessable token and server-side lookup or HMAC verification |
| Token expiry extension | Server-owned expiry; ignore client timestamps |
| Click injection | Validate real referral route; deduplicate noisy repeated events; anomaly review |
| Attribution overwrite | Atomic last-eligible-click update and immutable order snapshot |
| Self-referral | Policy + risk signals; manual review where uncertain |
| Cookie tampering | Opaque token lookup/signature; server determines creator and expiry |
| Creator suspended after click | Eligibility rule and status check at defined attribution/order time; Orchestra must lock exact timing |
| Cross-device attribution | Explicitly unsupported by current VISION; do not promise it |
| Dashboard IDOR | Creator identity from auth principal; scoped DB/API queries |
| Commission manipulation | Creator cannot write ledger; append-only backend ledger |
| Fake click volume | Rate limits, deduplication, bot signals; clicks alone never earn commission |

## 8.5 Open attribution policy questions

Orchestra/owner must define:
- Whether creator must remain active at click time, order time, or both.
- How suspected self-referrals are investigated and what evidence is retained.
- Whether a click is “eligible” only after a valid human navigation or after additional bot checks.
- How cookie clearing, private browsing and browser restrictions are explained.
- Whether attribution is first-party cookie, opaque browser storage or custom-domain API cookie.

No IP-only self-referral rejection and no cross-device attribution are recommended for V1.

---

# 9. SEC-009 — PDF entitlement and delivery security

## 9.1 Required entitlement rule

A full PDF can be generated only when all conditions hold:
- Internal order exists.
- Order is associated with the correct provider order/payment.
- Payment is verified in the required captured state.
- Amount equals 1,000 paise and currency is INR.
- Order is not cancelled/refunded/charged back in a state that revokes fulfilment under the approved policy.
- Request possesses valid order capability or another approved authorization.
- Fulfilment retry policy permits the request.

Every PDF generation and download/retry request re-checks entitlement. A frontend route guard is not sufficient.

## 9.2 Current paid-content bypass

The current App.jsx calls jsPDF directly:
- makePdf(letter, name, template) returns a complete document.
- downloadPdf() calls pdf.save() with no payment state.
- shareLetter() builds a PDF Blob and invokes the share sheet with no payment state.
- The full letter is already present in the preview textarea.

This is a confirmed source-code observation. The V1 paid path must remove direct full-PDF export from the browser. Do not merely hide controls, check a localStorage flag, or obfuscate the jsPDF call.

## 9.3 Download capability

- Use at least 256-bit cryptographically secure random capability.
- Bind capability to one order and a limited set of operations.
- Store only hash/digest server-side.
- Enforce expiry, revocation, attempt limits and concurrency.
- Never expose capability in analytics, referrer, public logs or predictable URL path.
- Prefer Authorization header or HttpOnly cookie; if a link token is unavoidable, set Referrer-Policy and ensure it is short-lived and single-purpose.
- A download token must not grant access to the customer answers or unrelated order data.
- Paid recovery must work after a browser close; the precise no-account recovery channel is an OPEN decision.

## 9.4 PDF generation and response

- Server-generated PDF only for paid fulfilment.
- No permanent public object storage by default.
- Direct stream with Cache-Control: no-store, private and Pragma: no-cache.
- Sanitize Content-Disposition filename; do not include raw path or unsafe characters.
- X-Content-Type-Options: nosniff.
- Do not include internal database IDs, tokens or payment identifiers in PDF metadata.
- Ensure Unicode/font support and multi-page pagination through QA.
- Protect against request concurrency causing multiple PDF jobs or unbounded memory use.
- Avoid writing content to shared temporary paths.
- Do not allow user-controlled file paths or arbitrary template imports.

## 9.5 PDF abuse test cases

- Unpaid order cannot generate/download.
- Pending/authorized-only payment cannot generate/download if capture is required.
- Failed/cancelled/refunded order denied per policy.
- Guessing a sequential order ID returns no data.
- Order A capability cannot access order B.
- Expired/revoked capability denied.
- Replay is limited to approved retry count/period.
- Duplicate concurrent requests do not corrupt state or multiply commission.
- Shared cache does not retain response.
- Filename payload containing ../, CRLF, control characters or Unicode edge cases is safely handled.
- Temporary file is not reachable through static hosting and is cleaned after success/failure.
- Customer content does not appear in logs, traces or error messages.

---

# 10. SEC-010 — Security verification, severity workflow and release gate

## 10.1 Required test matrix

| Test ID | Area | Test | Expected result / evidence |
|---|---|---|---|
| ST-001 | Payment | Change amount/currency in browser request | Backend enforces INR 1,000 paise |
| ST-002 | Payment | Fake payment ID / forged checkout signature | Rejected; no paid state or PDF |
| ST-003 | Payment | Valid signature but wrong provider order mapping | Rejected |
| ST-004 | Webhook | Invalid signature and modified raw body | Rejected; no DB side effect |
| ST-005 | Webhook | Duplicate x-razorpay-event-id | One event effect only |
| ST-006 | Webhook | Out-of-order authorized/captured/refund events | State does not regress; reconciliation works |
| ST-007 | Commission | Race two captured notifications | One commission per order |
| ST-008 | Refund | Duplicate refund/chargeback event | One correct compensating adjustment |
| ST-009 | Referral | Forge/alter referral token | No attribution |
| ST-010 | Referral | 30-day expiry and last-click sequence | Correct server-side winner/expiry |
| ST-011 | Referral | Inactive creator and self-referral cases | Eligibility policy enforced |
| ST-012 | Creator auth | Creator A requests Creator B data | Denied |
| ST-013 | Admin auth | Admin without MFA/role invokes payout action | Denied |
| ST-014 | RLS | anon/authenticated direct table operations | Denied unless explicitly approved |
| ST-015 | RLS | Creator tries to update commission amount | Denied |
| ST-016 | Secrets | Search source, built bundle and logs | No private secrets |
| ST-017 | API | SQL injection and unknown/oversized fields | Rejected/parameterized; no query mutation |
| ST-018 | API | Rate-limit and concurrent request tests | Quotas and backpressure work |
| ST-019 | CSRF/CORS | Unapproved Origin and forged state-changing request | Browser policy and server controls reject |
| ST-020 | PDF | Unpaid, wrong-order, expired and refunded entitlement | Denied |
| ST-021 | PDF | Cache and temporary file inspection | No shared cache; temp cleanup proven |
| ST-022 | Privacy | Synthetic unique answer string searched in logs/APM | No occurrence |
| ST-023 | Analytics | Inspect analytics requests while entering synthetic content | No answer/name/token content |
| ST-024 | XSS | Inject HTML/script in name and answer | Rendered as text; no script execution |
| ST-025 | Recovery | Close/reopen browser after payment | Approved recovery mechanism restores paid fulfilment |
| ST-026 | Dependency | npm/Python dependency scan | No unresolved critical/high exploitable issue without disposition |
| ST-027 | Audit | Financial/admin changes and denied access | Actor/action/time/target recorded without content |
| ST-028 | Operational | Backup restore and payment reconciliation | Evidence of successful restore and balanced records |

Tests must use synthetic content only. Do not put real romantic answers or payment credentials in test fixtures.

## 10.2 Severity and remediation workflow

1. Record finding ID, affected asset/endpoint, evidence, reproduction steps, impact and severity.
2. Notify the owning squad and Orchestra for Critical/High findings immediately.
3. Critical findings block the affected milestone/release. High findings block pilot unless owner accepts a documented exception after Security recommendation and compensating controls.
4. Assign a remediation owner and due milestone.
5. Fix on the owning squad's branch; Security does not silently modify another squad's code.
6. Require regression test evidence and independent retest.
7. Close only when reproduction no longer succeeds and evidence is attached.
8. Preserve accepted residual risk, approver, rationale, expiry/review date and mitigation in the risk register.
9. Escalate any suspected secret leak, customer content exposure, payment integrity failure or unauthorized financial action immediately under incident response.

## 10.3 Release gate

### Absolute blockers (no waiver by squad)

- Browser can authoritatively mark an order paid or unlock PDF.
- Full PDF can be generated through the current client-side path without verified payment.
- Webhook signature is absent/incorrectly checked or replay causes duplicate financial effects.
- A customer/creator can access another party's protected data.
- A private secret is exposed in source/bundle/log.
- Customer answer/PDF content is routinely logged or sent to analytics.
- Public/guessable PDF access exists.
- Admin financial action has no effective authentication/authorization/audit.
- Financial records can be silently altered by an unauthorized principal.

### Pilot acceptance criteria

- No unresolved Critical finding.
- No unresolved High finding unless project owner explicitly accepts a documented exception after Security recommendation; exceptions must identify scope, compensating controls, owner and expiry.
- Payment verification, webhook replay and event-order tests pass.
- One eligible order creates at most one commission.
- Refund/chargeback adjustments are reconciled.
- RLS and API authorization negative tests pass.
- Creator A cannot read Creator B data.
- Admin MFA and role tests pass.
- Unpaid, wrong-order, expired and revoked PDF access is denied.
- PDF response cache policy and transient cleanup are evidenced.
- Synthetic answer text is absent from logs, analytics and APM.
- Secrets scan and dependency scan reviewed.
- Incident contact, support recovery and backup restore evidence exist.
- Privacy notice accurately describes post-payment backend processing.
- Owner explicitly authorizes production/pilot release.

**Security sign-off is issued only after implemented controls and evidence are independently reviewed. This architecture document is not a security sign-off.**

---

# 11. Squad interfaces and required changes

## 11.1 Backend + Database (Squad 1)

Required contract changes:
- Backend-only order amount and payment/entitlement authority.
- Anonymous order capability design and recovery flow.
- API-level object authorization and principal-scoped creator queries.
- No customer content columns in persistent business schema.
- RLS plus least-privilege grants; no direct frontend financial table access.
- Unique webhook event ID and provider payment ID constraints.
- Unique commission per eligible order.
- Append-only commission and payout adjustments.
- Transient PDF processing and disposal.
- Allowlist-based redacted logging.
- Audit event schema and protected writes.
- API payload limits, idempotency and concurrency handling.

Required evidence: schema/ERD, grants/RLS plan, API auth matrix, transaction invariants, PDF lifecycle and tests.

## 11.2 UI/UX (Squad 2)

Required contract changes:
- Remove direct client-side jsPDF download/share from the paid production flow.
- Preserve free creation and approved partial preview; do not expose a full PDF export before payment.
- Treat checkout callback as pending/unverified until backend confirms.
- Show pending, failed, verified paid, fulfilment and retry states.
- Keep answers out of analytics, session replay and third-party scripts.
- Update privacy wording to describe temporary post-payment backend processing.
- Do not expose tokens in URLs or page analytics.
- Provide secure no-account recovery UX consistent with approved capability model.
- Make answer/session clearing and expiry understandable.

Required evidence: updated journey/state map, browser storage inventory, analytics payload review, accessibility and mobile tests.

## 11.3 Payments (Squad 3)

Required contract changes:
- Server-fixed amount/currency and provider-order binding.
- Checkout signature verification.
- Raw-body webhook signature verification.
- Unique provider event ID and idempotent processing.
- Out-of-order event handling and reconciliation.
- Captured/verified payment semantics for fulfilment.
- Refund/chargeback reversal events.
- Atomic payment-to-entitlement/commission handoff.
- Secret rotation and webhook recovery procedure.

Required evidence: payment state machine, webhook contract, sandbox test matrix and refund/reconciliation rules.

## 11.4 Orchestra / owner

Decisions required:
1. Confirm production frontend domain and API domain; cookie feasibility depends on same-site topology.
2. Choose anonymous paid-order recovery mechanism without silently adding customer accounts.
3. Approve exact preview boundary and confirm no full client PDF export pre-payment.
4. Define attribution persistence strategy that preserves same-browser/device 30-day rule under actual browser restrictions.
5. Define creator eligibility timing for inactive/suspended creator.
6. Approve commission hold, payout minimum/schedule and refund/chargeback loss allocation (current proposals remain open).
7. Approve admin identity provider and exact role owners.
8. Approve data retention periods for referral/security/audit/payment metadata after legal/accounting review.
9. Confirm incident response owner and support contact.
10. Confirm legal/privacy/consumer/tax/affiliate disclosures review before pilot.

---

# 12. Unresolved risks and decisions register

| ID | Decision / risk | Impact | Recommendation | Owner |
|---|---|---|---|---|
| ORC-SEC-01 | Frontend/API domain topology unknown | Referral cookie and session behaviour | Prefer custom frontend domain with API on same registrable site; test browser matrix | Owner + Orchestra |
| ORC-SEC-02 | No-account order recovery not specified | Paid user may lose fulfilment capability after closing browser | Approve HttpOnly capability cookie/recovery link or another privacy-reviewed flow; no silent account/email addition | Owner + UI/Backend |
| ORC-SEC-03 | Preview boundary OPEN | Full content may be revealed before payment; UX and bypass risk | Owner defines exact visible excerpt; backend still owns PDF entitlement | Owner + UI |
| ORC-SEC-04 | Browser session answer lifecycle | Content may be lost after payment before submission | Design payment/fulfilment sequence and recovery; do not persist permanently by default | Backend + UI |
| ORC-SEC-05 | Attribution cookie blocked/cleared | Legitimate creator attribution lost | Test actual deployment/browser behaviour; approve first-party storage alternative if needed | Owner + Backend |
| ORC-SEC-06 | Creator active-status timing | Disputes over commission eligibility | Lock click-time/order-time/both semantics | Owner + Payments |
| ORC-SEC-07 | Commission hold and payout rules | Refund/chargeback exposure | 7-day hold is proposal only; obtain accounting/legal review | Owner + Payments |
| ORC-SEC-08 | Admin identity provider/roles | Admin takeover/privilege abuse | Select provider, require MFA, separate finance/support/security roles | Owner + Backend |
| ORC-SEC-09 | Retention schedule | Legal compliance and data minimization | Approve exact metadata retention after qualified legal/accounting review | Owner |
| ORC-SEC-10 | Incident/support owner | Delayed response to content/secret/payment incident | Name primary/backup incident contact and escalation channel | Owner |
| ORC-SEC-11 | No backend/security controls currently present in repo | Paid product cannot be securely launched on current frontend-only architecture | Backend and Payments must design/implement under later authorized phase; Security verifies | Orchestra + Squads |
| ORC-SEC-12 | Current client PDF path | Confirmed free export/share bypass | Remove paid export path from V1 flow before pilot; no client-only gate | UI/UX + Backend |

---

# 13. Task completion traceability

| Task | Required output | Evidence in this document | Architecture status |
|---|---|---|---|
| SEC-001 | System context, data-flow and trust-boundary diagrams; current repo inspection | Sections 0, 1 | DONE — documentation evidence only |
| SEC-002 | Threat model, actors, threat register and mitigations | Sections 1, 2 | DONE — architecture specification |
| SEC-003 | Data classification, purpose, readers, retention | Section 3 | DONE — proposed retention periods flagged |
| SEC-004 | Transient content, memory/disk, logs, cache, disposal | Section 4 | DONE — implementation not tested |
| SEC-005 | Authentication, role matrix, API authorization, RLS | Section 5 | DONE — policies not implemented |
| SEC-006 | Validation, rate limits, CORS/CSRF, headers, secrets, dependencies | Section 6 | DONE — controls not implemented |
| SEC-007 | Payment and webhook threat analysis | Section 7 | DONE — requires Payments contract and sandbox tests |
| SEC-008 | Referral abuse and cookie/storage analysis | Section 8 | DONE — owner/deployment decisions open |
| SEC-009 | PDF entitlement and delivery threat analysis | Section 9 | DONE — current bypass confirmed; remediation not implemented |
| SEC-010 | Test matrix, severity workflow and release gate | Section 10 | DONE — no tests executed against a backend |

“DONE” here means the assigned architecture deliverable is documented. It does not mean application controls exist or have passed tests.

---

# 14. External technical references

Technical requirements were checked against the following primary references on 2026-11-30:

1. Razorpay — Validate and Test Webhooks: https://razorpay.com/docs/webhooks/validate-test/  
   Raw request body must be used for signature verification; x-razorpay-event-id supports duplicate detection; webhook event order is not guaranteed.
2. Supabase — Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security  
   Enable RLS on exposed tables, align grants with intended access, test allow/deny behaviour, and keep secret/service-role keys out of browsers because they bypass RLS.
3. MDN — Set-Cookie: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie  
   HttpOnly, Secure and SameSite attributes and cross-origin credential behaviour must be selected based on the actual deployment topology.
4. OWASP API Security Top 10: https://owasp.org/API-Security/  
   Use as an API authorization and abuse-review baseline.
5. OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/  
   Use for authentication, authorization, logging, secrets, input validation and file handling implementation reviews.

External references inform controls; VISION and owner-approved decisions remain authoritative for product behaviour.

---

# 15. Handoff and implementation boundary

**Squad 4 — SECURITY architecture handoff is ready for Orchestra review.**

- SEC-001 through SEC-010 architecture deliverables are documented.
- Current repository state and the client-side PDF bypass are recorded.
- Cross-squad contracts and owner decisions are explicit.
- No production code, database migration, RLS policy, live Razorpay configuration or deployment has been performed.
- No implemented security control has been certified.
- SEC-011 through SEC-014 remain later implementation/review tasks and are not part of this architecture assignment.

**Requested Orchestra action:** reconcile this document with Backend, UI/UX and Payments submissions; resolve shared contracts and owner decisions; then obtain explicit owner authorization for the next phase.

**Security recommendation:** do not launch the paid V1 flow until the client-side PDF bypass is removed, backend payment/entitlement authority exists, private PDF delivery is tested, creator/admin isolation is proven, and privacy controls pass independent verification.

**SQUAD 4 — ARCHITECTURE HANDOFF**  
Threat model · Security controls · Trust boundaries · RLS/access requirements · Payment risks · Referral fraud · Privacy/retention · Cross-squad changes · Unresolved risks · Owner decisions · Security acceptance criteria.

**Final status: READY FOR ORCHESTRA REVIEW — NOT PRODUCTION SECURITY APPROVED.**
