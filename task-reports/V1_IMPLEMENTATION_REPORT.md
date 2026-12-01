# TellThem V1 Implementation Report

**Date:** 2026-12-02  
**Branch:** `implementation/v1`  
**Scope:** Owner-authorized move from architecture/setup into V1 implementation, excluding creation/population of the real `.env` file.  
**Status:** **IMPLEMENTATION IN PROGRESS — NOT PRODUCTION READY**

## 1. Owner-provided Supabase status

The owner reports that a dedicated TellThem Supabase project was created; SQL 000, 001, 002 and 003 all executed successfully; and the remaining manual setup checklist was completed. The exact region is not yet recorded: owner described it as “Mumbai or another region”. The live project has not been independently inspected. See [SUPABASE_OWNER_CONFIRMATION.md](../docs/setup/SUPABASE_OWNER_CONFIRMATION.md).

## 2. Work committed in this branch

### Backend foundation
- FastAPI service with health/readiness endpoints.
- Runtime configuration that refuses to start without required server-side settings.
- Async PostgreSQL pool using the dedicated backend login.
- HMAC-signed preview/referral capabilities and hashed order access tokens.
- AES-256-GCM encrypted temporary content in Redis with configurable TTL.
- Canonical question validation and deterministic letter composition.
- In-memory PDF renderer and no-store download response.
- Fixed ₹10 / INR Razorpay order creation.
- Checkout signature verification plus provider-side payment status/amount/currency check.
- Raw-body Razorpay webhook signature verification and duplicate event handling.
- Transactional paid entitlement and one-per-order 35% commission creation.
- Full-refund entitlement revocation and commission reversal.
- Supabase Auth-backed owner-admin verification.
- Initial admin endpoints for overview, affiliate creation/status, orders, commission approval/reversal and manual payout preparation/settlement.

### Frontend
- Removed jsPDF and the client-side full-PDF export bypass.
- Replaced unrestricted preview/download with a server-generated partial preview and ₹10 checkout.
- Frontend requests server-side payment verification before requesting the PDF.
- Added paid download retry for the same browser tab/session.
- Updated privacy copy to explain temporary encrypted backend processing.

### Operations and documentation
- Added backend requirements, runtime example, Dockerfile, Render blueprint and backend unit tests.
- Added CI workflow for frontend build and backend unit tests.
- Added the Supabase manual setup runbook, four SQL files and Redis/Razorpay/Render/GitHub variable configuration guide to this branch.
- Added owner-reported Supabase completion record and this report.

## 3. Locked V1 business rules preserved

- Customer price: ₹10 (1,000 paise).
- Creator commission: 35% of gross (350 paise / ₹3.50).
- Seven selected questions per letter.
- No customer login.
- Last eligible creator click within 30 days, same browser token.
- Full PDF only after backend-verified captured payment.
- No customer answers or PDF bytes in permanent financial PostgreSQL tables.
- No automatic creator payout; payout recording remains admin-operated.

## 4. Important implementation limitations

These are not silently marked complete:

1. **Supabase live verification:** Owner-reported only; no live connection from this implementation process.
2. **Region:** Exact region not recorded.
3. **Preview boundary:** Two non-empty Q&A pairs are the configurable implementation default; owner/Orchestra confirmation is still required.
4. **Transient content recovery:** Encrypted Redis TTL defaults to 24 hours. Redis provider, availability, key rotation, deletion evidence and operational monitoring need configuration and tests.
5. **Order capability:** Held in sessionStorage. Same-tab refresh is supported, but closing the tab loses the retry credential. A same-site secure cookie/custom-domain or independently Security-approved recovery design is required before pilot.
6. **Razorpay merchant readiness:** No dashboard access, KYC evidence, test keys, sandbox payment or live activation has been verified.
7. **Refunds:** Full refund is handled; partial refund is recorded as partially refunded and requires manual review until commission/entitlement policy is locked. Chargeback/dispute recovery is not complete.
8. ****Admin and creator UX:** Initial owner-admin console and backend API exist; creator portal/self-service reporting is not implemented. Admin browser E2E tests and role/permission review remain outstanding.
9. **Rate limits/abuse controls:** Distributed rate limiting, bot controls, anti-abuse review and monitoring remain incomplete.
10. **Legal/support pages:** Terms, privacy, refund/cancellation, affiliate disclosure, support contact and India-specific tax/legal review remain release blockers.
11. **Automated evidence:** GitHub Actions CI passed on commit 4c821bb960b649f5a72e528a6bcb06b00ae0ccf7: frontend production build, Python compileall, FastAPI app import and backend unit tests. No live database, Redis, Razorpay sandbox, browser E2E, concurrency/replay, refund or restore test has run.
12. **Deployment:** No Render service or production frontend deployment was created. No real `.env` was created. Only `.env.example` exists.

## 5. Manual configuration deliberately not performed

The real `.env` file was not created. No password, Supabase credential, Razorpay secret, webhook secret, signing secret or encryption key was requested or committed.

After code review, the owner will need to configure secrets in the local ignored `.env` and/or Render Environment settings. The frontend production build also needs the non-secret `VITE_API_BASE_URL` GitHub Actions repository variable.

## 6. Required gates before V1 pilot

- CI passes on this branch.
- Confirm exact Supabase region and independently verify 13 tables, RLS, role flags and grants.
- Provision and test Redis TTL/encryption.
- Resolve secure paid-order recovery and custom domain/CORS.
- Lock preview boundary and partial-refund/chargeback policy.
- Complete Razorpay test-mode order, payment, duplicate webhook, refund and reconciliation tests.
- Complete admin UX, operational runbooks and creator payout controls.
- Add rate limiting and abuse protections.
- Complete privacy/terms/refund/affiliate disclosures and support contact.
- Squad 4 performs independent security review and records findings.
- Orchestra reconciles squad contracts; owner authorizes production/pilot separately.

## 7. Final disposition

This branch contains a meaningful initial implementation and removes the critical client-side free-PDF bypass. It does **not** constitute a complete, tested, secure or deployable V1 yet. The remaining gates above are explicit and must not be hidden by calling the work complete.
