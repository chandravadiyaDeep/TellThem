# BE-004 — REST API Contract Proposal

**Squad:** Backend + Database  
**Status:** PROPOSED — joint contract; pending UI/UX, Payments, Security and Orchestra reconciliation  
**Date:** 2026-11-30  
**Base path:** /api/v1  
**Format:** JSON over HTTPS; PDF endpoint returns application/pdf  
**Money:** integer paise; V1 currency INR  
**Time:** ISO 8601 UTC  
**API implementation:** not started

## 1. Contract principles

- The browser is untrusted. The backend assigns price, affiliate attribution, order state and fulfilment entitlement.
- No customer account is required.
- Every endpoint has explicit authentication/capability requirements.
- No answer text, recipient name, preview text or PDF bytes may appear in URLs, analytics or logs.
- Payment provider signature verification is owned by Squad 3; Squad 1 applies trusted normalized events to business records.
- All mutating financial operations are idempotent.
- Unknown fields should be rejected for sensitive/financial requests unless a versioned extension is explicitly supported.
- Use typed request/response models and a stable error envelope.
- API contracts are proposed until cross-squad review; route naming and state enums must be reconciled.

## 2. Authentication and capability vocabulary

| Scheme | Purpose | Notes |
|---|---|---|
| Public | Public question/preview/referral endpoints | Rate limited; no financial writes based on browser claims |
| Order capability | Anonymous customer access to one order | Random high-entropy token; only hash stored; exact cookie/header delivery OPEN with Security |
| Creator bearer | Authenticated creator identity | Supabase Auth or other owner-approved identity; claims mapped server-side |
| Admin bearer | Privileged admin identity and role | Role verified server-side; all sensitive operations audited |
| Internal trusted call | Normalized provider event from Squad 3 | Must not be exposed as a public caller-controlled "verified=true" field |

### Anonymous order capability

At order creation, issue a random capability with sufficient entropy. Persist only a cryptographic hash. Bind it to one order and limit its scope to status/fulfilment/recovery operations. Do not use the public order ID alone as authorization.

Preferred transport if a same-site custom domain is available: Secure, HttpOnly, SameSite cookie with narrow path and expiry. If frontend and API remain cross-site on github.io/onrender.com origins, browser cookie behaviour and CORS credentials become a material constraint; Security must select an approved alternative. A JavaScript-readable bearer token increases XSS exposure and must not be chosen silently.

## 3. Endpoint catalogue

| Method | Path | Auth | Owner | Idempotency |
|---|---|---|---|---|
| GET | /health/live | Public, minimal | Squad 1 | N/A |
| GET | /health/ready | Public, minimal | Squad 1 | N/A |
| POST | /referrals/resolve | Public + browser token | Squad 1 | Click request ID / dedupe policy |
| POST | /letters/preview | Public, rate limited | Squad 1 + UI/UX | Content fingerprint |
| POST | /orders | Public + preview token | Squad 1; Squad 3 provider order adapter | Idempotency-Key |
| GET | /orders/{public_id}/status | Order capability | Squad 1 | Read |
| POST | /payments/verify | Order capability + Squad 3 verifier | Joint Squad 1/3 | Provider payment ID |
| POST | /webhooks/razorpay | Provider signature; Squad 3 verifies | Squad 3 verifies; Squad 1 applies | Provider event ID |
| POST | /orders/{public_id}/fulfilment | Order capability | Squad 1 | Fulfilment attempt key |
| GET | /creator/me | Creator bearer | Squad 1 | Read |
| GET | /creator/me/commissions | Creator bearer | Squad 1 | Read |
| GET | /creator/me/payouts | Creator bearer | Squad 1 | Read |
| GET | /admin/affiliates | Admin bearer | Squad 1 | Read |
| POST | /admin/affiliates | Admin bearer | Squad 1 | Idempotency-Key |
| PATCH | /admin/affiliates/{id}/status | Admin bearer | Squad 1 | Idempotency-Key |
| GET | /admin/orders | Admin bearer | Squad 1 | Read |
| GET | /admin/orders/{id} | Admin bearer | Squad 1 | Read |
| GET | /admin/commissions | Admin bearer | Squad 1 | Read |
| POST | /admin/commissions/{id}/approve | Admin bearer | Squad 1 | Idempotency-Key |
| POST | /admin/commissions/{id}/reverse | Admin bearer + reason | Squad 1 + Payments policy | Idempotency-Key |
| GET | /admin/payouts | Admin bearer | Squad 1 | Read |
| POST | /admin/payouts/preview | Admin bearer | Squad 1 | Read-only calculation |
| POST | /admin/payouts | Admin bearer | Squad 1 | Idempotency-Key |
| POST | /admin/payouts/{id}/mark-paid | Admin bearer + transfer evidence | Squad 1 | Idempotency-Key |

Route aliases such as /affiliates/me may be adopted if Orchestra standardizes "affiliate" over "creator". This document uses /creator for product language and affiliates for the data entity.

## 4. Health endpoints

### GET /api/v1/health/live

Response 200:
    {
      "status": "ok"
    }

Liveness only confirms the process can respond. It must not expose dependency details or fail because Razorpay is unavailable.

### GET /api/v1/health/ready

Response 200:
    {
      "status": "ready",
      "dependencies": {
        "database": "ok"
      }
    }

Response 503 when a required dependency or migration compatibility check fails. Public response must not include hostnames, credentials, SQL details or internal error messages.

## 5. Referral resolution

### POST /api/v1/referrals/resolve

Request:
    {
      "referral_slug": "creator-slug"
    }

Backend behaviour:
1. Validate normalized slug and lookup.
2. Require affiliate status active at click time.
3. Resolve or create a first-party opaque browser token.
4. Verify token signature/format and hash it server-side.
5. Supersede the previous current eligible click for that token.
6. Insert the new attribution with server timestamp and 30-day expiry.
7. Return non-sensitive attribution status and expiry.
8. Set/update the browser token using the Security-approved transport.

Response 200:
    {
      "eligible": true,
      "attribution_expires_at": "2026-12-30T12:00:00Z"
    }

Invalid/inactive creator response should not reveal internal affiliate status details:
    {
      "eligible": false,
      "reason": "referral_unavailable"
    }

Do not return affiliate internal IDs or accept an affiliate ID in later order creation. Last eligible click wins. Exact browser token/cookie contract is specified in BE-006 and requires Security approval.

## 6. Letter preview

### POST /api/v1/letters/preview

Purpose: validate the selected seven prompts and produce only the approved partial preview. The preview boundary (e.g. first two Q&A pairs) is not locked; VISION identifies it as an owner decision.

Request proposal:
    {
      "recipient_type": "partner",
      "recipient_name": "Alex",
      "template_id": "classic",
      "question_bank_version": "v1",
      "question_ids": ["love-001", "love-014", "love-021", "love-032", "love-041", "love-055", "love-063"],
      "answers": {
        "love-001": "A sample answer",
        "love-014": "Another answer"
      }
    }

Validation:
- Exactly seven distinct question IDs.
- Each ID exists in the approved question bank version.
- Recipient type is an allowlisted V1 option.
- Recipient name is trimmed, bounded, and rejects control characters.
- Each answer is bounded (proposed max 1,200 characters to match current UI; owner/UI may revise).
- Only answers for selected question IDs are accepted.
- Unknown fields and invalid template IDs are rejected.
- Do not log request body.

Response 200:
    {
      "preview": {
        "template_id": "classic",
        "recipient_display_name": "Alex",
        "blocks": [
          {"type": "greeting", "text": "Dear Alex,"},
          {"type": "question_answer", "question_id": "love-001", "question": "...", "answer": "A sample answer"}
        ],
        "is_partial": true
      },
      "preview_token": "opaque-signed-token",
      "content_fingerprint": "sha256-hex",
      "expires_at": "2026-11-30T12:30:00Z"
    }

The response must not include the complete paid letter. The signed preview token binds a canonical content fingerprint, question-bank version, template and expiry without embedding raw answers. It is not an order entitlement. Client cannot use it to retrieve content without resubmitting the payload.

### Preview consistency

Backend letter composition rules are canonical. Frontend preview must use the same versioned rules or render backend-provided preview blocks. Final PDF uses the same canonical composition version and payload. If UI supports editing the assembled letter text, UI/UX must define how the edit is represented; an optional edited-text field is not approved until reviewed for content validation and preview consistency.

## 7. Order creation

### POST /api/v1/orders

Headers:
- Idempotency-Key: random client operation identifier (required).

Request:
    {
      "preview_token": "opaque-signed-token"
    }

Do not accept amount, currency, affiliate ID, payment status, commission rate or provider payment ID from the client.

Backend:
1. Verify preview token signature, expiry and content fingerprint.
2. Resolve current server-validated attribution token and expiry.
3. Snapshot attribution and affiliate on the order (or NULL for direct visit).
4. Set amount to 1000 paise and currency INR.
5. Create internal order idempotently.
6. Call Squad 3 payment adapter to create provider order.
7. Persist provider order reference and return only approved checkout data.
8. If provider creation times out, reconcile/retry using a stable operation key; do not create a second customer charge or duplicate internal order.

Response 201:
    {
      "order": {
        "public_id": "ord_public_random",
        "amount_paise": 1000,
        "currency": "INR",
        "status": "payment_pending"
      },
      "checkout": {
        "provider": "razorpay",
        "provider_order_id": "order_provider_id",
        "key_id": "public_checkout_key"
      },
      "order_access": {
        "delivery": "security_approved_cookie_or_capability",
        "expires_at": "2026-12-07T12:00:00Z"
      }
    }

The example key and IDs are placeholders, not real credentials. Provider checkout fields are finalized by Squad 3. Store only a hash of the order capability. Repeated identical key/body returns the original order/checkout mapping; same key with a different fingerprint returns 409.

## 8. Payment verification and webhook interface

### POST /api/v1/payments/verify

Joint contract. Squad 3 owns signature verification and trusted provider status confirmation. Squad 1 owns applying the verified result to order/payment/entitlement/commission records.

Browser request proposal:
    {
      "provider_order_id": "order_provider_id",
      "provider_payment_id": "pay_provider_id",
      "provider_signature": "checkout_signature"
    }

Order capability binds the request to one internal order. The server passes the original values to the Squad 3 verifier. The response from that verifier must be a typed internal result bound to the expected order, provider, payment, amount, currency and captured state. Never accept a browser field named verified=true as evidence.

Response 200:
    {
      "order": {
        "public_id": "ord_public_random",
        "status": "paid",
        "amount_paise": 1000,
        "currency": "INR"
      },
      "fulfilment": {
        "available": true
      }
    }

Pending verification should return 202 or a 200 pending state according to the Payments/UI contract; it must not grant entitlement.

### POST /api/v1/webhooks/razorpay

Public provider endpoint. Squad 3:
- Reads raw request bytes.
- Verifies signature using server-side webhook secret.
- Rejects invalid signature.
- Parses only allowlisted event types.
- Normalizes the event.

Squad 1:
- Deduplicates provider event ID.
- Validates order/payment mapping, amount, currency and transition.
- Applies state change in a transaction.
- Creates/reverses commission and entitlement effects once.
- Records processing result.

The normalized internal event is an in-process trusted interface, not a public JSON contract that accepts caller-controlled verification flags.

Webhook response:
- 2xx after durable receipt/processing according to agreed retry design.
- Non-2xx for invalid signature or unavailable durable processing where provider retry is desired.
- Duplicate verified event returns 2xx without repeating financial effects.

Exact event allowlist, raw-body signature algorithm, provider status mapping and retry codes are owned by Squad 3.

## 9. Order status

### GET /api/v1/orders/{public_id}/status

Auth: order capability.

Response 200:
    {
      "order": {
        "public_id": "ord_public_random",
        "status": "paid",
        "amount_paise": 1000,
        "currency": "INR",
        "created_at": "2026-11-30T10:00:00Z",
        "paid_at": "2026-11-30T10:02:00Z"
      },
      "payment": {
        "status": "captured"
      },
      "fulfilment": {
        "status": "active",
        "available": true
      }
    }

Do not reveal affiliate identity, internal payment data or other customers' information. Return pending until provider evidence is verified. Unknown order and invalid capability should not enable ID enumeration.

## 10. PDF fulfilment

### POST /api/v1/orders/{public_id}/fulfilment

Auth: order capability + active entitlement.

Request:
    {
      "preview_token": "opaque-signed-token",
      "question_bank_version": "v1",
      "recipient_type": "partner",
      "recipient_name": "Alex",
      "template_id": "classic",
      "question_ids": ["love-001", "love-014", "love-021", "love-032", "love-041", "love-055", "love-063"],
      "answers": {
        "love-001": "A sample answer",
        "love-014": "Another answer"
      },
      "fulfilment_attempt_id": "random-uuid"
    }

Backend:
1. Authenticate order capability.
2. Lock/read order and entitlement.
3. Require verified captured payment and active entitlement.
4. Validate preview token, content fingerprint and exact question set.
5. Generate canonical full letter and PDF.
6. Stream PDF; do not persist the PDF in a business table.
7. Record attempt metadata only (not answers or PDF).
8. Preserve paid entitlement for retry unless refund/chargeback policy revokes it.

Success response: application/pdf with:
- Content-Disposition: attachment; filename="tellthem-letter.pdf" (safe generated name; do not expose unsanitized recipient input)
- Cache-Control: no-store, private, max-age=0
- Pragma: no-cache
- X-Content-Type-Options: nosniff
- Content-Length where known

Errors use the common error envelope. A temporary generation failure must not change the order to failed or revoke entitlement.

Paid retry after browser closure requires the content payload to be recoverable. Options and constraints are documented in BE-007. No permanent server-side answer/PDF storage is allowed by default.

## 11. Creator endpoints

### GET /api/v1/creator/me

Auth: creator bearer.

Response:
    {
      "creator": {
        "display_name": "Creator",
        "referral_slug": "creator-slug",
        "status": "active"
      },
      "summary": {
        "clicks": 0,
        "attributed_paid_orders": 0,
        "pending_commission_paise": 0,
        "approved_commission_paise": 0,
        "paid_commission_paise": 0
      }
    }

### GET /api/v1/creator/me/commissions?status=pending&limit=25&cursor=...

Return only records scoped to authenticated creator. Do not accept creator ID as authority. Paginate with opaque cursor and stable order (created_at, id). Amounts are paise.

### GET /api/v1/creator/me/payouts?limit=25&cursor=...

Return payout reference, period, amount_paise, currency, status, completed_at and sanitized external reference if appropriate. No bank details or another creator's records.

V1 can use a limited creator statement/reporting surface; self-serve marketplace and onboarding remain out of scope.

## 12. Admin endpoint contracts

All admin routes require a server-verified privileged role. Every mutation records actor, action, entity, reason, request ID and redacted before/after state in admin_audit_logs.

| Endpoint | Request | Key response/behaviour |
|---|---|---|
| GET /admin/affiliates | status, search, cursor, limit | Paginated affiliate metadata |
| POST /admin/affiliates | display_name, contact_email, referral_slug | Creates pending/approved affiliate per approved workflow |
| PATCH /admin/affiliates/{id}/status | status, reason | Changes lifecycle; audit required |
| GET /admin/orders | status, date range, public_id, cursor | Financial/operational metadata only; no answers |
| GET /admin/orders/{id} | none | Order, payment references, entitlement and attribution metadata |
| GET /admin/commissions | status, affiliate, date, cursor | Ledger-aware commission view |
| POST /admin/commissions/{id}/approve | reason | Only when policy permits; approval audited |
| POST /admin/commissions/{id}/reverse | reason_code, reason, reference_id | Compensating ledger entry; never delete history |
| GET /admin/payouts | status, affiliate, period, cursor | Payout list |
| POST /admin/payouts/preview | affiliate_ids, period_start, period_end | Read-only totals and included commission IDs |
| POST /admin/payouts | preview_id or exact item IDs, idempotency key | Creates immutable batch and allocations |
| POST /admin/payouts/{id}/mark-paid | provider_reference, completed_at, evidence_ref | Records confirmed transfer; not a payment initiation |

Payout execution method, minimum, hold and schedule are OPEN/PROPOSED. Admin cannot mark a payout paid without evidence and reason. Refunds and chargebacks should be applied from verified Payments events; admin adjustments are exceptional and audited.

## 13. Common error envelope

    {
      "error": {
        "code": "payment_not_verified",
        "message": "Payment is not confirmed yet.",
        "request_id": "uuid",
        "retryable": true,
        "details": {}
      }
    }

Never include stack traces, SQL, provider secrets, raw webhook payload, answer text or internal access tokens.

| HTTP | Code examples | Meaning |
|---:|---|---|
| 400 | invalid_request, invalid_referral | Malformed/invalid request |
| 401 | authentication_required, invalid_order_capability | Missing/invalid auth |
| 403 | entitlement_inactive, admin_required | Authenticated but not permitted |
| 404 | resource_not_found | Not found without enumeration detail |
| 409 | idempotency_conflict, invalid_state_transition, content_fingerprint_mismatch | Conflict |
| 413 | payload_too_large | Request too large |
| 422 | validation_error | Field/schema validation |
| 429 | rate_limited | Throttled; include Retry-After |
| 502/503 | provider_unavailable, dependency_unavailable | Temporary dependency failure |
| 504 | provider_timeout, fulfilment_timeout | Timeout; state may need status refresh |

## 14. Idempotency contract

- Required for POST /orders and all financial/admin mutation endpoints.
- Key length bounded; generated by client for operation and retained for retries.
- Server stores key, operation scope, request fingerprint and result reference.
- Same key + same fingerprint: return original result.
- Same key + different fingerprint: 409 idempotency_conflict.
- Provider event deduplication uses provider + event ID, independently of client idempotency.
- Commission creation uses unique order_id and ledger entry idempotency keys.
- PDF generation is retryable but must not create financial side effects; fulfilment_attempt_id deduplicates attempt metadata only.
- Never treat a timeout as proof that a financial operation failed; query state before retrying.

## 15. Pagination, filtering and API conventions

- Use opaque cursor pagination for creator/admin lists; default limit 25, maximum 100 (proposed).
- Stable ordering: created_at DESC, id DESC.
- Validate filters against allowlists; no arbitrary SQL sort fields.
- Use ISO 8601 UTC timestamps.
- Use snake_case JSON field names.
- Version incompatible changes under /api/v2 or an approved compatibility policy; do not silently change V1 meanings.
- Publish OpenAPI from typed request/response models.
- Correlation/request ID returned in every response.
- No answer content in query strings, route parameters or logs.

## 16. Cross-squad interface decisions

### UI/UX
- Confirm preview payload, preview boundary, answer character limit, template IDs and whether assembled letter editing remains in V1.
- Confirm how order capability survives refresh/tab close and how the UI handles cross-site cookie restrictions.
- Confirm status polling interval and pending/verification-delayed states.
- Confirm direct PDF stream handling and retry UX.

### Payments
- Confirm order creation adapter input/output.
- Confirm canonical payment states and captured-payment definition.
- Confirm verify endpoint contract and provider status lookup.
- Confirm raw webhook verification ownership, event allowlist and normalized event type.
- Confirm refund/partial refund/chargeback events and reconciliation identifiers.

### Security
- Approve auth identity mapping, order capability transport, cookie attributes/CORS/CSRF, preview token signing, request limits, rate limits and log redaction.
- Review anonymous endpoint abuse and IDOR resistance.

### Orchestra/owner
- Approve preview boundary, public domain, support/refund copy, admin identity, retention and payout policies.

## 17. Acceptance criteria for BE-004

- Endpoint catalogue covers referral, letter preview, order, payment verify/webhook, status, PDF fulfilment, creator/admin and health.
- Every endpoint defines method, path, auth, request/response, errors and idempotency where applicable.
- Client cannot set price, currency, affiliate identity, commission or paid status.
- Payment and PDF entitlement authority remain server-side.
- Order capability is not equivalent to a public order ID.
- Error envelope and status codes are consistent.
- No sensitive letter content is logged or put in URLs.
- Squad 2, Squad 3 and Squad 4 dependencies are explicitly listed.
