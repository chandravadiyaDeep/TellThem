# BE-002 — Backend Component Architecture and Deployment Topology

**Squad:** Backend + Database  
**Status:** PROPOSED — architecture lock deliverable  
**Date:** 2026-11-30  
**Baseline:** VISION.md v1.0; orchestra/ORCHESTRA.md; orchestra/BACKEND_DATABASE.md  
**Implementation:** Not started; no service, configuration or infrastructure changed.

## 1. Architecture decision proposal

Adopt a **modular monolith** for V1: one FastAPI application deployed as a stateless Render web service, backed by Supabase PostgreSQL. Keep provider-specific payment code behind the Payments-owned adapter contract. Keep PDF generation behind a dedicated backend module. Keep the existing React/Vite application as a static frontend on GitHub Pages unless Orchestra approves a hosting change.

This is a proposed implementation topology, not confirmation that Render, Supabase or Razorpay accounts/configuration are ready.

### Why a modular monolith

- V1 has one core purchase flow and a small set of closely related financial aggregates.
- Orders, verified payments, entitlement and commission creation need transactional coordination.
- A single deployment reduces operational and integration complexity during the pilot.
- Internal modules and explicit service interfaces preserve the option to extract services later.
- Microservices would introduce distributed transactions and additional operational burden without a demonstrated V1 need.

Do not split orders, commissions, PDF or affiliates into separate deployable services during V1 unless measured constraints or an approved ADR justify it.

## 2. System context

```mermaid
flowchart LR
  Customer[Customer browser]
  Creator[Creator audience / referral URL]
  Frontend[React 19 + Vite static frontend\nGitHub Pages — existing]
  API[FastAPI modular monolith\nRender — proposed]
  DB[(Supabase PostgreSQL\nproposed)]
  Payment[Razorpay provider\npreferred, readiness unconfirmed]
  Admin[Authenticated admin browser]
  CreatorPortal[Creator reporting surface]
  Temp[(Optional encrypted TTL store\nOPEN — only if approved)]
  Monitor[Logs / metrics / alerts]

  Customer --> Frontend
  Creator --> Frontend
  Frontend -->|HTTPS JSON / PDF| API
  Admin -->|HTTPS / privileged APIs| API
  CreatorPortal -->|HTTPS / scoped APIs| API
  API --> DB
  API -->|provider adapter| Payment
  Payment -->|verified provider event| API
  API -.-> Temp
  API --> Monitor
```

Trust assumptions:
- Browser inputs and callbacks are untrusted.
- FastAPI enforces business rules and authorization.
- PostgreSQL is the persistent source of truth for orders, payment references, entitlements, commissions, payouts and audit events.
- Razorpay is the external payment authority; Squad 3 defines provider-specific verification.
- No customer answer or PDF content is stored in financial tables.
- Optional temporary content persistence is a separate, Security-reviewed decision.

## 3. Component architecture

```mermaid
flowchart TB
  Router[FastAPI routers /api/v1]
  Middleware[Request ID · CORS · rate limits · auth context · redacted logging]
  Referral[Referral module]
  Letter[Letter / preview module]
  Orders[Orders module]
  Payments[Payment application service]
  Entitlement[Fulfilment entitlement module]
  PDF[PDF renderer / streaming]
  Commission[Commission + ledger module]
  Affiliate[Affiliate module]
  Payout[Payout module]
  Admin[Admin + audit module]
  Repos[Repository / transaction layer]
  DB[(PostgreSQL)]
  Provider[Squad 3 payment adapter interface]
  Temp[Optional TTL content store]

  Router --> Middleware
  Middleware --> Referral
  Middleware --> Letter
  Middleware --> Orders
  Middleware --> Payments
  Middleware --> Entitlement
  Middleware --> PDF
  Middleware --> Commission
  Middleware --> Affiliate
  Middleware --> Payout
  Middleware --> Admin
  Orders --> Provider
  Payments --> Provider
  PDF --> Entitlement
  PDF --> Letter
  Referral --> Repos
  Orders --> Repos
  Payments --> Repos
  Entitlement --> Repos
  Commission --> Repos
  Affiliate --> Repos
  Payout --> Repos
  Admin --> Repos
  Repos --> DB
  Letter -.-> Temp
  PDF -.-> Temp
```

### Module ownership and rules

| Module | Owns | Must not do |
|---|---|---|
| referrals | Resolve active creator slug, record eligible click, issue/validate signed attribution capability | Accept frontend affiliate ID as authoritative |
| letters | Validate seven-question payload, canonical letter composition, partial preview | Persist answer text in business tables |
| orders | Fixed ₹10 order creation, order state and idempotency | Trust client amount or mark payment paid |
| payments application | Apply trusted normalized payment/refund events to internal records | Reimplement Razorpay signature logic owned by Squad 3 |
| entitlements | Grant/revoke paid fulfilment capability | Infer payment from browser callback |
| pdf | Render and stream the paid document, enforce entitlement and retry | Store permanent PDF content |
| commissions | Calculate 35% gross commission and append ledger effects | Duplicate commission on replay |
| affiliates | Creator lifecycle and creator-scoped reads | Expose customer letter content |
| payouts | Preview, reserve, record and reconcile creator payout allocations | Claim a transfer succeeded without external evidence |
| admin/audit | Privileged operations and append audit evidence | Allow unaudited financial mutation |

### Layering rules

1. Routers validate transport concerns and call application services.
2. Application services enforce business rules and own transaction boundaries.
3. Repositories encapsulate SQL and are called with an explicit transaction/session.
4. Database constraints remain the final guard for uniqueness and financial invariants.
5. Provider adapters normalize external events before application services consume them.
6. PDF/letter modules receive transient payloads; repositories do not expose answer/PDF persistence methods.
7. No router directly mutates commission, payment or entitlement tables.

## 4. Deployment topology

| Component | Proposed deployment | State |
|---|---|---|
| React/Vite frontend | GitHub Pages | Existing |
| FastAPI | Render web service | Proposed by VISION |
| PostgreSQL | Supabase managed PostgreSQL | Proposed by VISION |
| Payment provider | Razorpay | Preferred; merchant readiness unverified |
| Temporary content store | Managed encrypted TTL store, only if required | OPEN |
| Monitoring | Render/platform logs plus structured application telemetry | Design requirement; provider TBD |
| CI | GitHub Actions | Existing frontend workflow stated by README; backend workflow TBD |

```mermaid
flowchart TB
  subgraph Browser
    React[React app]
  end
  subgraph GitHub
    Actions[GitHub Actions CI / Pages deploy]
    Repo[Git repository]
  end
  subgraph Render["Render — proposed"]
    API[FastAPI web service]
  end
  subgraph Supabase["Supabase — proposed"]
    PG[(PostgreSQL)]
  end
  subgraph External
    Razorpay[Razorpay]
    Alerts[Monitoring / alert destination]
  end
  React -->|HTTPS| API
  Repo --> Actions
  Actions -->|Frontend build| React
  API -->|TLS PostgreSQL connection| PG
  API <--> Razorpay
  API --> Alerts
```

The diagram is logical, not a claim that the services have been provisioned.

## 5. Network and environment requirements

### Frontend-to-backend
- Use HTTPS only.
- Frontend API origin must be supplied through a build-time environment variable, not hard-coded to a developer machine.
- CORS allowlist must contain exact approved frontend origins; do not use wildcard origins with credentials.
- CORS is not authentication and does not replace CSRF controls where cookie authentication is used.
- Never expose database connection strings, Supabase service-role keys, Razorpay secrets or signing keys in Vite `VITE_*` variables.
- Frontend may receive only public provider checkout identifiers and public checkout configuration required by Squad 3.

### Backend-to-database
- Use TLS.
- Store database credentials only in Render environment/secret configuration.
- Prefer a restricted application DB role over a broad owner role.
- Connection pooling and Supabase connection mode must be selected based on Render runtime and Supabase guidance.
- Avoid long-lived idle transactions; configure bounded pool size, connect timeout and statement timeout.
- Never connect to production from local development by default.

### Environment separation

| Environment | Frontend | Backend | Database | Payments |
|---|---|---|---|---|
| local | localhost/Vite | local FastAPI | local or isolated Supabase dev DB | mocked provider or sandbox |
| test/preview | preview origin | non-production Render service | isolated test project/schema | sandbox only |
| production | approved TellThem domain/GitHub Pages | production Render service | production Supabase project | live only after separate owner approval |

Production and non-production credentials/projects must be separate. No live payment or production deployment is authorized by this architecture handoff.

## 6. API surface proposal

All application APIs use `/api/v1`. Initial route groups:

- `/health/live`, `/health/ready`
- `/referrals/resolve`
- `/letters/preview`
- `/orders`
- `/orders/{public_id}/status`
- `/orders/{public_id}/fulfilment`
- `/payments/verify` (joint contract; provider verification owned by Squad 3)
- `/webhooks/razorpay` (verification owned by Squad 3; business event application owned by Squad 1)
- `/creator/me`, `/creator/me/commissions`
- `/admin/affiliates`, `/admin/orders`, `/admin/commissions`, `/admin/payouts`

Exact methods, schemas and authorization are specified in BE-004. The route names are proposed until reconciled with other squads.

## 7. Health, readiness and graceful operation

- Liveness checks that the process/event loop can serve requests; it must not fail merely because an external provider is temporarily unavailable.
- Readiness checks required dependencies such as database connectivity and migration compatibility using bounded timeouts.
- Do not expose secrets, connection strings, SQL errors or detailed dependency metadata in public health responses.
- Startup must fail clearly when required configuration is absent or invalid.
- Shutdown should stop accepting new work, finish bounded in-flight requests and close DB pools.
- Payment webhooks must acknowledge only after durable receipt or durable processing according to the agreed event contract; retries must be safe.
- Long PDF work needs request timeouts, size limits and concurrency limits.

## 8. Operational constraints

- Render service must be stateless across restarts; do not rely on local filesystem for durable orders, content recovery or PDF delivery.
- Do not write PDFs or customer answers to container disk unless a reviewed temporary-file design requires it; use restrictive permissions and guaranteed cleanup.
- Use bounded DB pools and provider HTTP timeouts.
- Apply per-IP and per-order rate limits to referral, order, status and PDF endpoints.
- Add request IDs and structured, redacted logs.
- Never log answer bodies, recipient names, raw referral tokens, cookies, payment signatures, credentials or PDF bytes.
- Make background work durable only where the business needs it; V1 should avoid a general job platform unless PDF/provider retries require one.
- Reconciliation jobs must be safe to repeat and must not independently create a second commission.

## 9. Configuration inventory (names are proposals)

| Variable | Scope | Secret? | Notes |
|---|---|---:|---|
| `APP_ENV` | backend | No | local/test/production |
| `API_PUBLIC_BASE_URL` | backend | No | canonical API origin |
| `FRONTEND_ALLOWED_ORIGINS` | backend | No | comma-separated exact origins |
| `DATABASE_URL` | backend | Yes | restricted DB role / TLS |
| `DATABASE_POOL_SIZE` | backend | No | bounded by deployment plan |
| `DATABASE_CONNECT_TIMEOUT_SECONDS` | backend | No | bounded |
| `ATTRIBUTION_SIGNING_KEY` | backend | Yes | independent secret; rotation plan required |
| `ORDER_TOKEN_PEPPER` | backend | Yes | hash capability tokens; rotate carefully |
| `PAYMENT_PROVIDER` | backend | No | razorpay when approved |
| `PDF_MAX_ANSWER_CHARS` | backend | No | server-side validation |
| `TEMP_CONTENT_TTL_SECONDS` | backend | No | only if temporary store approved |
| `TEMP_CONTENT_STORE_URL` | backend | Yes | optional, only if approved |
| `LOG_LEVEL` | backend | No | avoid debug body logging in production |
| `VITE_API_BASE_URL` | frontend build | No | public API URL only |
| `VITE_GOATCOUNTER_URL` | frontend build | No | aggregate analytics endpoint; existing |

No values or credentials are included in this document.

## 10. Decisions and dependencies

### Proposed
- Modular monolith.
- FastAPI on Render and Supabase PostgreSQL, subject to account/plan confirmation.
- Existing static frontend remains on GitHub Pages unless approved otherwise.
- Provider adapter boundary isolates Razorpay details.
- Stateless backend instances; database is persistent financial source of truth.

### OPEN
- Production domain and exact CORS origins.
- Render service plan, region and instance sizing.
- Supabase project/region, connection pooler and backup capabilities.
- Admin identity provider and role assignment.
- Whether temporary encrypted TTL content storage is required and which service is approved.
- Monitoring/alert provider and on-call owner.
- RPO/RTO targets and restore-test cadence.
- Whether GitHub Actions backend CI is introduced in this architecture phase or implementation foundation.

### Dependencies
- Payments: normalized provider event and canonical payment/refund states.
- UI/UX: exact preview, status refresh and fulfilment API needs.
- Security: DB role/RLS model, token/cookie design, CORS/CSRF, temporary content and logging.
- Orchestra/owner: domain, hosting readiness, support/incident owner and approval of temporary processing.

## 11. Acceptance criteria for BE-002

- Modular component boundaries and ownership are explicit.
- Deployment topology distinguishes existing, proposed and unverified components.
- Browser is explicitly untrusted.
- FastAPI is the business-rule authority; PostgreSQL is the financial record.
- Payment-provider-specific verification is isolated to Squad 3.
- PDF and letter content are transient by default.
- Environment, network, secrets and health requirements are specified.
- No live provider, production secret or deployment action is implied.
