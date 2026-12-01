# TellThem

TellThem helps someone turn seven personalised romantic answers into a polished downloadable letter.

## V1 product flow

Creator referral or direct visit → choose recipient → answer seven questions → see a partial preview → pay ₹10 through Razorpay → server verifies captured payment → backend generates and delivers the complete PDF. Eligible creator referrals earn 35% (₹3.50) of the gross ₹10 purchase.

## Repository

- `src/` — React 19 + Vite customer frontend.
- `backend/` — FastAPI service, Supabase PostgreSQL access, transient encrypted content handling, Razorpay integration and PDF fulfilment.
- `docs/architecture/` — system and squad contracts.
- `docs/setup/` — owner-operated Supabase setup, SQL verification and backend configuration guide.
- `task-reports/` — squad and implementation reports.
- `render.yaml` — proposed Render backend service blueprint.

## Local development

Frontend:
```bash
npm install
npm run dev
```

Set `VITE_API_BASE_URL` to the backend URL. Local Vite development defaults to `http://localhost:8000`; production builds do not silently fall back to localhost.

Backend setup and configuration are documented in [backend/README.md](backend/README.md). Copy `backend/.env.example` to a local `.env` only when ready to configure credentials. The real `.env` is not committed and must never be shared.

## Security boundaries

- The browser cannot set the order amount, payment state, commission rate or PDF entitlement.
- Backend price is fixed at ₹10 (1,000 paise); eligible creator commission is ₹3.50 (350 paise).
- Full PDF generation occurs on the backend only after verified captured payment.
- Customer answers are encrypted in a TTL store and are not written to permanent financial PostgreSQL tables.
- The Supabase `private` schema is not exposed through the Data API; FastAPI uses the dedicated `tellthem_app` login.
- Razorpay, Supabase and encryption secrets belong only in server-side environment settings.

## Current status

The `implementation/v1` branch contains the initial paid-flow implementation and report. It is not yet production-ready: CI, real Supabase/Redis connectivity, Razorpay sandbox tests, browser end-to-end tests, independent Security review, legal/policy review and production configuration remain required. See [V1_IMPLEMENTATION_REPORT.md](task-reports/V1_IMPLEMENTATION_REPORT.md).
