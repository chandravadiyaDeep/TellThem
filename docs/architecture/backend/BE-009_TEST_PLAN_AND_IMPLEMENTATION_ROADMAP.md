# BE-009 — Backend Test Matrix, Dependencies and Implementation Roadmap

**Squad:** Backend + Database  
**Status:** DONE — architecture test/implementation plan; execution not authorized  
**Date:** 2026-11-30  
**Implementation:** Not started

## 1. Testing objectives

Demonstrate that TellThem's paid customer journey is correct, auditable, privacy-preserving and recoverable:

Referral/direct visit → seven answers → partial preview → ₹10 order → verified captured payment → active entitlement → backend PDF → exactly one eligible commission → refund/reconciliation → creator payout record.

The backend test strategy must prove negative cases as strongly as success cases. A frontend success screen, valid public order ID or provider event body without verified authenticity must never unlock a PDF.

## 2. Test environments and fixtures

### Environments
- Unit: no network; deterministic clock/randomness and mocked provider adapter.
- Database integration: disposable PostgreSQL matching Supabase/PostgreSQL version and extensions.
- API integration: isolated FastAPI service + test database + mock verified-event adapter.
- Payment sandbox: Squad 3-owned provider sandbox; never live transactions in architecture phase.
- End-to-end: isolated frontend/API/database/sandbox with synthetic accounts and test data.
- Security: isolated negative authorization, replay and abuse tests.

### Synthetic fixtures
- Active, paused, suspended and rejected affiliates.
- Two browser tokens and two referral clicks.
- Direct and attributed orders.
- Payment attempts in created/pending/authorized/captured/failed/refunded/disputed states.
- Duplicate and out-of-order webhook event IDs.
- Commissions pending/approved/paid/reversed.
- Payouts draft/processing/paid/failed and released/settled allocations.
- Seven prompt IDs from a versioned test question bank.
- Synthetic recipient names and answer strings; no real romantic content.

## 3. Unit test matrix

| ID | Area | Scenario | Expected |
|---|---|---|---|
| BE-T001 | Pricing | Create order without client amount | Server amount is 1000 paise INR |
| BE-T002 | Pricing | Client submits 1 paise / ₹100 / alternate currency | Client amount/currency ignored or request rejected; order remains 1000 paise INR |
| BE-T003 | Commission | Eligible captured ₹10 attributed order | Exactly 350 paise commission |
| BE-T004 | Commission | Direct paid order | No commission |
| BE-T005 | Commission | Failed/abandoned payment | No commission |
| BE-T006 | Commission | Commission calculation integer arithmetic | No float rounding |
| BE-T007 | Referral | A click then B click in same browser | B is current |
| BE-T008 | Referral | Click expiry boundary | expires_at <= now is expired |
| BE-T009 | Referral | Invalid/inactive slug | No eligible attribution |
| BE-T010 | Referral | No browser token/direct visit | No attribution |
| BE-T011 | Letter | Exactly seven unique valid prompts | Accepted |
| BE-T012 | Letter | Six/eight/duplicate/unknown prompt IDs | Rejected |
| BE-T013 | Letter | Unknown answer key | Rejected |
| BE-T014 | Letter | Empty answer | Omitted according to canonical composition rules |
| BE-T015 | Letter | Recipient interpolation | Exact approved name placement |
| BE-T016 | Preview | Preview request | Returns only approved partial content |
| BE-T017 | Preview | Token expired or payload fingerprint differs | Rejected |
| BE-T018 | PDF | Invalid template/oversized answer/control chars | Rejected safely |
| BE-T019 | PDF | Long text/non-Latin/emoji | Renderer handles or returns safe validation error |
| BE-T020 | Error | Provider timeout | State remains pending/unknown, not falsely failed |

## 4. Database and transaction tests

| ID | Area | Scenario | Expected |
|---|---|---|---|
| BE-D001 | Constraints | Duplicate commission order_id | Second insert rejected/no-op |
| BE-D002 | Constraints | Duplicate provider event ID | Unique conflict; no second effect |
| BE-D003 | Constraints | Duplicate provider payment ID | Rejected |
| BE-D004 | Constraints | Duplicate active attribution token | Rejected by partial unique index |
| BE-D005 | Constraints | Order amount != 1000 | Rejected |
| BE-D006 | Constraints | Currency != INR | Rejected |
| BE-D007 | Constraints | Refund total exceeds captured amount | Transaction rejected |
| BE-D008 | Constraints | Payout item already reserved/settled | Second active allocation rejected |
| BE-D009 | Transaction | Failure after payment update before commission insert | Entire financial transaction rolls back |
| BE-D010 | Transaction | Entitlement insert race | One entitlement per order |
| BE-D011 | Transaction | Two capture events concurrent | One paid transition and one commission |
| BE-D012 | Transaction | Two payout batches select same commission | Only one active allocation |
| BE-D013 | Transaction | Failed payout release and reallocation | Historical row retained; new allocation permitted after release |
| BE-D014 | Ledger | Reversal after payout | Original paid entries remain; compensating recovery recorded |
| BE-D015 | RLS | Anonymous table access | Denied |
| BE-D016 | RLS | Creator A queries Creator B data | Denied at API and database policy layer as designed |
| BE-D017 | Audit | Admin financial mutation | Audit entry committed with same operation |

## 5. API integration tests

| ID | Endpoint | Scenario | Expected |
|---|---|---|---|
| BE-A001 | health/live | Process alive | 200 minimal response |
| BE-A002 | health/ready | Database unavailable | 503 without secret leakage |
| BE-A003 | referrals/resolve | Valid active slug | Attribution recorded and expiry returned |
| BE-A004 | referrals/resolve | Inactive slug | Generic ineligible response |
| BE-A005 | letters/preview | Valid seven-answer payload | Partial preview and signed fingerprint token |
| BE-A006 | letters/preview | Oversized/malformed payload | 422/413; no body logging |
| BE-A007 | orders | Valid preview token | 1000-paise order and provider checkout reference |
| BE-A008 | orders | Same key and same body | Same operation result |
| BE-A009 | orders | Same key and different body | 409 idempotency conflict |
| BE-A010 | orders | Forged affiliate ID/price/payment state fields | Ignored/rejected; server state authoritative |
| BE-A011 | payments/verify | Invalid signature | No paid order/entitlement |
| BE-A012 | payments/verify | Valid signature but not captured | Pending/no entitlement |
| BE-A013 | webhooks | Invalid signature | Rejected; no business mutation |
| BE-A014 | webhooks | Duplicate verified event | Idempotent 2xx; one financial effect |
| BE-A015 | webhooks | Out-of-order failure after capture | Captured state not downgraded |
| BE-A016 | orders/status | Missing/invalid capability | No order data; no IDOR |
| BE-A017 | fulfilment | Unpaid order | 403; no PDF bytes |
| BE-A018 | fulfilment | Paid active entitlement | application/pdf with no-store headers |
| BE-A019 | fulfilment | PDF render failure | Paid state preserved; retryable response |
| BE-A020 | creator/me | Creator A token | Only A's profile/aggregate |
| BE-A021 | admin | Non-admin token | 403 |
| BE-A022 | admin/reverse | Missing reason | Rejected |
| BE-A023 | admin/payout | Preview request | Read-only; no funds marked paid |
| BE-A024 | admin/mark-paid | Missing transfer evidence | Rejected |

## 6. End-to-end scenarios

| ID | Journey | Expected result |
|---|---|---|
| BE-E001 | Direct visit → answer → preview → ₹10 checkout → verified capture → PDF | PDF delivered; no commission |
| BE-E002 | Creator A click → order → captured payment | A receives one ₹3.50 commission |
| BE-E003 | Creator A then Creator B click → order → capture | B receives commission; A does not |
| BE-E004 | Referral expires before order | Direct order; no commission |
| BE-E005 | Invalid/inactive creator link | No commission |
| BE-E006 | Customer closes browser after payment | Paid entitlement persists; same-browser recovery path works subject to content retention decision |
| BE-E007 | Network drops during PDF response | Retry does not require another payment |
| BE-E008 | Duplicate webhook and verify callback | One commission and one entitlement |
| BE-E009 | Full refund before commission approval | Commission reversed; entitlement follows approved refund rule |
| BE-E010 | Chargeback after payout | Historical payout preserved; recovery adjustment recorded |
| BE-E011 | Creator attempts cross-creator data access | Denied |
| BE-E012 | Admin approves/reverses commission | Audited, idempotent, reason captured |
| BE-E013 | Temporary content TTL expires | Content inaccessible/deleted; financial entitlement state remains correct |
| BE-E014 | Browser storage cleared before first fulfilment submission | Entitlement persists; content cannot be reconstructed without resubmission; support limitation disclosed |

## 7. Security and privacy tests (joint with Squad 4)

- Browser cannot set amount, currency, affiliate ID, commission amount or paid status.
- Forged checkout success cannot grant entitlement.
- Webhook signature is checked against raw bytes.
- Duplicate/replayed provider events cannot duplicate financial effects.
- Out-of-order events cannot downgrade capture.
- Order ID enumeration does not disclose order status or PDF.
- Invalid/expired order capability is rejected.
- Cross-creator and non-admin access is denied.
- SQL injection and malformed JSON are safely handled.
- Referral token forgery, expiry extension and replay are rejected.
- Self-referral signals are handled according to approved policy without invasive fingerprinting.
- PDF path traversal, malicious markup and filename injection are blocked.
- PDF responses are not cacheable/shared.
- Answers/recipient names/PDF content do not appear in logs, traces, analytics, audit snapshots or creator reports.
- Secrets are absent from frontend bundle and Git history.
- RLS and API authorization are tested independently.
- Temporary content encryption/TTL/deletion is verified if the store is approved.

Security severity classification and release sign-off belong to Squad 4; this test plan is not security approval.

## 8. Reliability and recovery tests

- Database unavailable during order creation.
- Database unavailable after provider capture but before state commit; provider retry/reconciliation recovers.
- Duplicate webhook after successful transaction.
- Worker/process restart during PDF generation.
- Temporary store unavailable or expired.
- PDF renderer timeout and memory limit.
- Database connection pool exhaustion.
- Backup restore into isolated environment.
- Payment reconciliation detects provider capture missing internally.
- Refund reconciliation detects provider refund missing internally.
- Payout transfer timeout does not mark payout paid without evidence.
- Migration failure and forward-fix/restore procedure.
- Retry of serialization/deadlock transaction using same idempotency key.

## 9. Acceptance gates

### Architecture handoff gate
- BE-001..BE-009 documents exist and are linked.
- Cross-squad contracts and owner decisions are labelled.
- No implementation has started.
- Test matrix and implementation sequence are reviewable.

### Implementation completion gate (future)
- All applicable unit/database/API/integration tests pass in CI.
- No duplicate financial effects under concurrency/replay.
- All critical end-to-end journeys pass.
- No unresolved critical/high security finding unless owner explicitly accepts documented exception after Security recommendation.
- Backup restore and financial reconciliation evidence exists.
- No answer/PDF content leakage.
- Paid retry works within approved recovery policy.

### Production/pilot gate (future)
- Payment sandbox evidence complete.
- Merchant readiness and fees verified by Payments/owner.
- Production secrets/domain/config reviewed.
- Legal/privacy/refund/affiliate terms reviewed.
- Security sign-off recommendation recorded by Squad 4.
- Orchestra integration review accepted.
- Project owner explicitly authorizes production/pilot.

## 10. Implementation roadmap after authorization

No dates are promised before dependency estimates. This sequence aligns with Orchestra stages and Squad 1 implementation tasks.

| Step | Squad 1 implementation task | Deliverables | Dependencies |
|---|---|---|---|
| 1 | BE-010 Backend foundation | FastAPI skeleton, typed config, DB connection, migration setup, health, redacted logging, CI | Architecture approval; Security baseline |
| 2 | BE-011 Business persistence interfaces | Affiliate/referral/order/payment-state/commission persistence and transaction boundaries | Payments state/event contract; Security RLS |
| 3 | BE-012 PDF/entitlement fulfilment | Canonical letter composer, paid entitlement check, PDF stream, transient recovery | UI preview contract; Payments capture/refund; Security privacy |
| 4 | BE-013 Creator/admin operations | Creator APIs, admin APIs, payout preview/records, audit, reconciliation exports | Admin identity; payout policy; Payments reconciliation |
| 5 | BE-014 Integration/recovery tests | DB/API/E2E/concurrency/replay/refund/PDF/recovery test suite | All squad implementations available |

Cross-squad implementation sequence:
1. Orchestra reconciles and approves architecture/contracts.
2. Owner explicitly authorizes implementation.
3. Backend foundation and Security baseline can proceed.
4. Backend + Payments integrate order/payment event contracts.
5. UI/UX integrates preview, checkout and recovery states.
6. Backend implements PDF entitlement/fulfilment with Security review.
7. Backend + Payments reconcile commissions/refunds/payouts.
8. All squads run integrated hardening and acceptance.
9. Orchestra recommends; owner authorizes pilot.

## 11. Dependency register

| Dependency | Producer | Consumer | Required evidence |
|---|---|---|---|
| Preview boundary and editable-letter decision | UI/UX + owner | Backend | Approved payload/composition rules |
| Checkout and payment state mapping | Payments | Backend/UI | State table and sandbox fixtures |
| Verified normalized event | Payments | Backend | Typed trusted interface and replay semantics |
| Refund/chargeback semantics | Payments + owner | Backend | Full/partial/dispute policy |
| Attribution token/cookie controls | Security | Backend/UI | Approved threat/mitigation decision |
| RLS/auth/admin role | Security | Backend | Access matrix and policy review |
| Transient content store | Security + owner | Backend | Approved provider, TTL, encryption and deletion |
| Payout hold/minimum/schedule | Owner + Payments | Backend | Approved commercial policy |
| Domain/hosting/backup/monitoring | Owner/Orchestra | All | Confirmed operational settings |
| Legal/privacy/tax review | Owner + qualified professionals | All | Review outcomes and public disclosures |

## 12. Risks and unresolved decisions

- The exact preview boundary is OPEN.
- Whether full-letter freeform editing remains is OPEN.
- Cookie delivery across current GitHub Pages and proposed Render origins is a risk.
- Transient answer recovery store and TTL require approval.
- Browser storage deletion can destroy the only local draft before first fulfilment submission.
- Payment/refund/dispute state vocabulary requires Squad 3.
- Partial refund commission formula and post-payout recovery require owner/legal/accounting decision.
- Commission hold, ₹100 minimum and monthly payout are proposals, not locked.
- Admin identity provider and RLS runtime role require Security.
- Supabase backup/PITR features, RPO/RTO, restore cadence and monitoring owner are unconfirmed.
- Exact existing GitHub Actions workflow path and repository-wide tests need full tree access/verification.

## 13. Acceptance criteria for BE-009

- Unit, DB, API, E2E, security, concurrency and recovery tests are specified.
- Critical happy-path and negative-path scenarios are included.
- Test fixtures are synthetic and privacy-safe.
- Cross-squad dependencies have owners and evidence.
- Implementation phases map to BE-010..BE-014 and Orchestra stages.
- Owner/security/legal decisions are not silently assumed.
- No code, migration, live payment or deployment is performed.
