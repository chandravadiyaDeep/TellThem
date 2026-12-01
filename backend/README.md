# TellThem FastAPI backend

This is the V1 backend foundation. It uses the dedicated Supabase PostgreSQL project through the least-privilege `tellthem_app` login and encrypted Redis TTL storage for temporary letter content.

## Runtime requirements

- Python 3.12+
- Supabase PostgreSQL Session Pooler URL (TLS required)
- Redis-compatible transient store
- Razorpay test-mode credentials
- Supabase Auth project URL and publishable key for owner-admin verification

## Local setup

1. Create a local `.env` from `.env.example`; do not commit it.
2. Generate a 32+ byte `APP_SIGNING_SECRET`.
3. Generate a random 32-byte AES key and base64-encode it for `CONTENT_ENCRYPTION_KEY`.
4. Use the dedicated TellThem `tellthem_app` database role, never the postgres or service-role credential.
5. Install requirements and run `uvicorn app.main:app --reload` from this directory.

The backend refuses to start if required settings are missing. No credentials are embedded in source.

## Current endpoints

- `GET /api/v1/health/live`
- `GET /api/v1/health/ready`
- `POST /api/v1/referrals/resolve`
- `POST /api/v1/letters/preview`
- `POST /api/v1/orders`
- `GET /api/v1/orders/{public_id}/status`
- `POST /api/v1/payments/verify`
- `POST /api/v1/webhooks/razorpay`
- `GET /api/v1/orders/{public_id}/pdf`
- Admin overview, affiliate management, order/commission review and manual payout endpoints

## Important implementation boundaries

- The browser never supplies the order amount, commission rate, payment state or entitlement.
- The preview is intentionally partial. The default boundary is two non-empty Q&A pairs; this remains an owner/Orchestra policy decision and is configurable.
- Customer answers are AES-256-GCM encrypted in Redis with a TTL; they are not written to PostgreSQL or logs.
- PDFs are generated in memory and streamed with no-store headers.
- A verified Razorpay captured payment is required before PDF generation.
- The current transient content TTL is 24 hours by default. The order access capability is held in sessionStorage; closing the tab loses the retry credential. Both limitations require an approved recovery design before pilot.
- Refund and chargeback policy, payout threshold/hold/schedule, same-site order-token transport, and complete creator self-service remain release-gate decisions.
- Security review and executable integration tests are still required. This code is not production approval.

## Deploy

Follow [BACKEND_MANUAL_CONFIGURATION.md](../docs/setup/BACKEND_MANUAL_CONFIGURATION.md) for Redis, Supabase, Razorpay, Render and GitHub Actions variables. Use the repository's `render.yaml` blueprint only after verifying its Docker path in the current Render UI. Keep all secrets in Render Environment settings, never in the frontend or GitHub.
