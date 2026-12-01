# TellThem V1 backend manual configuration guide

This guide is for the owner to use after the implementation PR is reviewed. It does not create or populate a real .env file and does not require sending secrets to ChatGPT or GitHub.

## 1. Provision the transient content store

The backend requires Redis because customer answers and letter content must not be written to the permanent financial database.

1. Create a private Redis-compatible instance (for example, Render Key Value) in the same region as the API/database where possible.
2. Require authentication and TLS for external connections.
3. Copy its private/internal connection URL into the backend service as `REDIS_URL`.
4. Do not expose Redis publicly if the hosting provider offers a private network URL.
5. Confirm persistence/backups are disabled or configured consistently with the short-lived-content policy. The current application uses a 24-hour TTL and does not need durable Redis backups for customer answers.
6. Test expiry and recovery before pilot.

## 2. Prepare server-side secrets

Generate secrets locally on your own Windows machine. Do not paste their output into chat or commit them.

From PowerShell in a Python 3.12 environment:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
python -c "import base64,secrets; print(base64.b64encode(secrets.token_bytes(32)).decode())"
```

Use the first output for `APP_SIGNING_SECRET` and the second for `CONTENT_ENCRYPTION_KEY`. Keep both in a password manager. If the encryption key is lost, existing encrypted temporary sessions cannot be decrypted.

## 3. Supabase backend connection

Use the dedicated TellThem `tellthem_app` role, not the postgres password and not the service-role key.

- In Supabase Dashboard → Connect, choose the Session Pooler connection.
- Use the exact connection string supplied by Supabase, with the role password and TLS required.
- Set it as `DATABASE_URL` in the Render backend service.
- Set `SUPABASE_URL` to the project URL.
- Set `SUPABASE_PUBLISHABLE_KEY` to the project's publishable key. It is used only to validate the owner-admin Supabase Auth session; it is not a database credential.
- Confirm the exact Supabase region in Project Settings → General and record it before production.

## 4. Razorpay test mode

1. Sign in to the TellThem Razorpay merchant account.
2. Confirm account onboarding/KYC status. Do not assume live payment activation.
3. Switch to **Test Mode**.
4. Copy the Test Key ID and Test Key Secret into the backend service environment as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
5. Add a webhook pointing to `https://YOUR_BACKEND_HOST/api/v1/webhooks/razorpay`.
6. Subscribe to at least `payment.captured` and `refund.processed`. If the dashboard supports `order.paid`, it may also be enabled; payment capture remains the fulfilment authority.
7. Generate a webhook secret and set it as `RAZORPAY_WEBHOOK_SECRET`. This is distinct from the Razorpay Key Secret.
8. Test successful payment, failed payment, duplicate webhook delivery and full refund in Test Mode.
9. Do not add live keys until Security and the owner approve a production pilot.

## 5. Render backend service

The repository contains a proposed `render.yaml` blueprint. Before creating the service, verify the Docker root directory/path against the current Render blueprint UI.

Required backend environment variables:

| Variable | Where it comes from | Secret? |
|---|---|---|
| `APP_ENV` | Set to `production` after testing | No |
| `DATABASE_URL` | Supabase Session Pooler, tellthem_app | **Yes** |
| `REDIS_URL` | Private Redis instance | **Yes** |
| `APP_SIGNING_SECRET` | Locally generated random value | **Yes** |
| `CONTENT_ENCRYPTION_KEY` | Locally generated base64 AES-256 key | **Yes** |
| `SUPABASE_URL` | Supabase project URL | No |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key | Public |
| `RAZORPAY_KEY_ID` | Razorpay Test Mode | Treat as configuration |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Mode | **Yes** |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook settings | **Yes** |
| `CORS_ORIGINS` | Exact frontend origin, no path | No |
| `CONTENT_TTL_SECONDS` | Default 86400 (24 hours) | No |
| `PREVIEW_ANSWER_COUNT` | Default 2; owner must confirm | No |

Do not use wildcard CORS origins. Do not put any backend secret in a `VITE_*` variable.

## 6. Frontend GitHub Actions variables

In GitHub repository Settings → Secrets and variables → Actions → Variables, set:

- `VITE_API_BASE_URL` — public HTTPS Render API origin, with no trailing slash.
- `VITE_SUPABASE_URL` — Supabase project URL.
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key.

These three are public frontend configuration values. Do not put database passwords, service-role keys, Razorpay Key Secret, webhook secret, signing secret or encryption key here.

## 7. Smoke test sequence — Test Mode only

1. Confirm `GET /api/v1/health/live` returns 200.
2. Confirm `GET /api/v1/health/ready` returns 200 only when database and Redis are reachable.
3. Sign in at the admin URL with the seeded owner-admin account.
4. Create a test affiliate, activate it and confirm its referral URL resolves.
5. Create a test letter, confirm only the partial preview is shown.
6. Complete a Razorpay Test Mode payment.
7. Confirm the backend verifies the payment and the PDF downloads.
8. Replay the same webhook; confirm no duplicate commission or entitlement is created.
9. Test a full refund; confirm entitlement is revoked and the commission is reversed.
10. Test payout preview, reservation, cancellation and manual settlement using test data only.
11. Confirm answers/PDF content do not appear in database tables, logs or analytics.

## 8. Do not launch until

- The order capability recovery issue after tab closure is fixed or Security explicitly approves an alternative.
- Preview and partial-refund policy are owner-approved.
- Rate limiting/abuse protection and legal/support pages are ready.
- Security review and restore/reconciliation tests are complete.
- The owner explicitly approves pilot/live mode.

No live credentials or production deployment are part of the current implementation branch.
