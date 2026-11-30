# TellThem — Squad 1 Backend Architecture Pack

**Squad:** Backend + Database  
**Version:** 1.0  
**Date:** 2026-11-30  
**Status:** Submitted for Orchestra review; not implementation authorization

This directory contains Squad 1's architecture-lock deliverables for BE-001 through BE-009. The documents are proposals subordinate to VISION.md, orchestra/ORCHESTRA.md and owner decisions. They do not authorize code, migrations, production configuration, live payments or deployment.

## Deliverables

| Task | Document | Scope |
|---|---|---|
| BE-001 | [Current-state repository audit](BE-001_CURRENT_STATE_AUDIT.md) | Existing React/Vite/jsPDF/storage/deployment baseline; paid-PDF bypass; keep/modify/remove/replace |
| BE-002 | [Backend architecture](BE-002_BACKEND_ARCHITECTURE.md) | Modular monolith, FastAPI boundaries, Render/Supabase topology, environments and configuration |
| BE-003 | [Database schema and ERD](BE-003_DATABASE_SCHEMA.md) | ERD, data dictionary, constraints, indexes, RLS, retention and migration strategy |
| BE-004 | [API contract](BE-004_API_CONTRACT.md) | /api/v1 catalogue, request/response, auth, errors, idempotency and cross-squad interfaces |
| BE-005 | [Transactions and state machines](BE-005_TRANSACTIONS_AND_STATES.md) | Order/payment/entitlement/commission/payout/webhook states, transactions and concurrency |
| BE-006 | [Referral attribution](BE-006_REFERRAL_ATTRIBUTION.md) | Last eligible click, 30-day browser token, expiry, privacy and edge cases |
| BE-007 | [PDF fulfilment and privacy](BE-007_PDF_FULFILMENT_AND_PRIVACY.md) | Preview consistency, transient answers, PDF stream, paid retry/recovery |
| BE-008 | [Operations, backup and observability](BE-008_OPERATIONS_BACKUP_AND_OBSERVABILITY.md) | Environments, secrets, migrations, backup/restore, metrics, alerts and runbooks |
| BE-009 | [Test plan and roadmap](BE-009_TEST_PLAN_AND_IMPLEMENTATION_ROADMAP.md) | Unit/DB/API/E2E/security/recovery tests and BE-010..BE-014 sequence |
| — | [Squad 1 architecture handoff](SQUAD_1_ARCHITECTURE_HANDOFF.md) | Consolidated decisions, dependencies, open questions, risks and acceptance |

## Governing source documents read from main

- [VISION.md](../../../VISION.md)
- [ORCHESTRA.md](../../../orchestra/ORCHESTRA.md)
- [BACKEND_DATABASE.md](../../../orchestra/BACKEND_DATABASE.md)
- [PAYMENTS.md](../../../orchestra/PAYMENTS.md)
- [UI_UX.md](../../../orchestra/UI_UX.md)
- [SECURITY.md](../../../orchestra/SECURITY.md)
- [BACKEND_DATABASE_REPORTS.md](../../../task-reports/BACKEND_DATABASE_REPORTS.md)

## Status

- BE-001..BE-009: architecture documentation completed.
- Cross-squad contract reconciliation: pending.
- Orchestra acceptance: pending.
- Owner authorization for implementation: not granted.
- Application code/database migrations/deployment: not started.

## Important review notes

1. Preview boundary and whether full-letter editing remains are owner/UI decisions.
2. Payment/refund/dispute states and normalized verified event are joint with Squad 3.
3. Signed attribution cookie, order capability, RLS, admin auth, temporary content store and retention require Squad 4 review.
4. Render/Supabase/Razorpay readiness is not assumed.
5. The exact current GitHub Actions workflow filename was not confirmed during the available read-only file inspection.
