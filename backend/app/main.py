import hashlib
import hmac
import json
import secrets
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from fastapi import FastAPI, Request, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, ConfigDict, Field
from redis.asyncio import Redis
import httpx

from .config import get_settings
from .db import open_pool, close_pool
from .content_store import EncryptedContentStore
from .security import sha256_hex, sign_token, verify_token, supabase_user_id, new_secret
from .letters import validate_letter_payload, preview_blocks, render_pdf


settings = get_settings()


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class PreviewRequest(StrictModel):
    recipient_type: str
    recipient_name: str = Field(min_length=1, max_length=40)
    template_id: str = "classic"
    question_bank_version: str = "v1"
    question_ids: list[str] = Field(min_length=7, max_length=7)
    answers: dict[str, str] = Field(default_factory=dict)


class OrderRequest(StrictModel):
    preview_token: str
    referral_token: str | None = None


class VerifyRequest(StrictModel):
    public_order_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class ReferralRequest(StrictModel):
    referral_slug: str = Field(min_length=3, max_length=64)
    browser_token: str | None = None


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def get_pool(request: Request):
    return request.app.state.pool


def get_content(request: Request):
    return request.app.state.content_store


def get_http(request: Request):
    return request.app.state.http


def order_token_from_header(x_order_token: str | None = Header(default=None)) -> str:
    if not x_order_token:
        raise HTTPException(401, "Order access token required")
    return x_order_token


async def authorised_order(pool, public_id: str, token: str):
    row = await pool.fetchrow(
        "SELECT id, public_id, access_token_hash, status FROM private.orders WHERE public_id=$1",
        public_id,
    )
    if not row or not hmac.compare_digest(row["access_token_hash"], sha256_hex(token)):
        raise HTTPException(404, "Order not found")
    return row


async def admin_actor(request: Request, authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Admin authentication required")
    try:
        user_id = await supabase_user_id(
            request.app.state.http, settings, authorization[7:]
        )
    except Exception:
        raise HTTPException(401, "Admin authentication required")
    row = await request.app.state.pool.fetchrow(
        "SELECT auth_user_id, role FROM private.admin_users WHERE auth_user_id=$1 AND status='active'",
        uuid.UUID(user_id),
    )
    if not row:
        raise HTTPException(403, "Admin access required")
    if row["role"] == "read_only" and request.method not in {"GET", "HEAD"}:
        raise HTTPException(403, "Read-only administrator cannot perform this action")
    return row


async def capture_payment(pool, provider_order_id: str, payment_id: str, amount: int, currency: str):
    # One transaction makes payment capture, entitlement and commission idempotent.
    async with pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(
                """SELECT o.*, p.id AS internal_payment_id, p.amount_paise AS expected_amount,
                          p.currency AS expected_currency
                   FROM private.orders o
                   JOIN private.payments p ON p.order_id=o.id
                   WHERE p.provider_order_id=$1
                   FOR UPDATE OF o, p""",
                provider_order_id,
            )
            if not row:
                raise HTTPException(404, "Payment order not found")
            if amount != row["expected_amount"] or currency != row["expected_currency"]:
                raise HTTPException(400, "Payment amount or currency mismatch")
            if row["status"] == "refunded":
                raise HTTPException(409, "Refunded order cannot be reactivated")
            await conn.execute(
                """UPDATE private.payments
                   SET provider_payment_id=$1, status='captured', verified_at=now(),
                       captured_at=COALESCE(captured_at, now()), updated_at=now()
                   WHERE id=$2""",
                payment_id, row["internal_payment_id"],
            )
            await conn.execute(
                """UPDATE private.orders SET status='paid', paid_at=COALESCE(paid_at, now()), updated_at=now()
                   WHERE id=$1""",
                row["id"],
            )
            await conn.execute(
                """INSERT INTO private.fulfilment_entitlements(order_id, payment_id, status, granted_at)
                   VALUES ($1, $2, 'active', now())
                   ON CONFLICT (order_id) DO UPDATE SET status='active', granted_at=COALESCE(private.fulfilment_entitlements.granted_at, now())""",
                row["id"], row["internal_payment_id"],
            )
            if row["affiliate_id"]:
                commission = await conn.fetchrow(
                    """INSERT INTO private.commissions
                       (order_id, affiliate_id, gross_amount_paise, rate_basis_points, commission_amount_paise, status)
                       VALUES ($1, $2, 1000, 3500, 350, 'pending')
                       ON CONFLICT (order_id) DO NOTHING RETURNING id, affiliate_id""",
                    row["id"], row["affiliate_id"],
                )
                if commission:
                    await conn.execute(
                        """INSERT INTO private.commission_ledger_entries
                           (commission_id, affiliate_id, order_id, entry_type, amount_delta_paise,
                            idempotency_key, reason_code)
                           VALUES ($1, $2, $3, 'earning', 350, $4, 'verified_payment_capture')
                           ON CONFLICT (idempotency_key) DO NOTHING""",
                        commission["id"], commission["affiliate_id"], row["id"],
                        "earning:" + str(row["id"]),
                    )
    return True


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.validate_runtime()
    app.state.pool = await open_pool(settings)
    redis = Redis.from_url(settings.redis_url, decode_responses=False, socket_connect_timeout=5)
    await redis.ping()
    app.state.content_store = EncryptedContentStore(
        redis, settings.content_encryption_key, settings.content_ttl_seconds
    )
    app.state.redis = redis
    app.state.http = httpx.AsyncClient(timeout=10)
    yield
    await app.state.http.aclose()
    await redis.aclose()
    await close_pool(app.state.pool)


app = FastAPI(title="TellThem API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Order-Token", "X-Razorpay-Signature", "X-Referral-Token"],
)


@app.get("/api/v1/health/live")
async def health_live():
    return {"status": "ok"}


@app.get("/api/v1/health/ready")
async def health_ready(request: Request):
    try:
        await request.app.state.pool.fetchval("SELECT 1")
        await request.app.state.redis.ping()
    except Exception:
        raise HTTPException(503, "Service not ready")
    return {"status": "ready", "dependencies": {"database": "ok", "transient_store": "ok"}}


@app.post("/api/v1/referrals/resolve")
async def resolve_referral(payload: ReferralRequest, request: Request):
    slug = payload.referral_slug.lower()
    affiliate = await request.app.state.pool.fetchrow(
        "SELECT id FROM private.affiliates WHERE referral_slug=$1 AND status='active'",
        slug,
    )
    if not affiliate:
        return {"eligible": False, "reason": "referral_unavailable"}
    try:
        token_data = verify_token(payload.browser_token, settings.app_signing_secret) if payload.browser_token else None
        nonce = token_data["nonce"] if token_data else new_secret()
    except ValueError:
        nonce = new_secret()
    browser_hash = sha256_hex(nonce)
    clicked = now_utc()
    expires = clicked + timedelta(days=30)
    async with request.app.state.pool.acquire() as conn:
        async with conn.transaction():
            await conn.execute("SELECT pg_advisory_xact_lock(hashtext($1))", browser_hash)
            await conn.execute(
                """UPDATE private.referral_attributions
                   SET is_current=false, eligibility_status='superseded'
                   WHERE browser_token_hash=$1 AND is_current=true""",
                browser_hash,
            )
            await conn.execute(
                """INSERT INTO private.referral_attributions
                   (affiliate_id, browser_token_hash, clicked_at, expires_at, is_current, eligibility_status, source)
                   VALUES ($1, $2, $3, $4, true, 'eligible', 'referral_link')""",
                affiliate["id"], browser_hash, clicked, expires,
            )
    referral_token = sign_token(
        {"v": 1, "nonce": nonce, "iat": int(clicked.timestamp()), "exp": int(expires.timestamp())},
        settings.app_signing_secret,
    )
    return {"eligible": True, "referral_token": referral_token, "expires_at": expires.isoformat()}


@app.post("/api/v1/letters/preview")
async def create_preview(payload: PreviewRequest, request: Request):
    try:
        data = validate_letter_payload(payload.model_dump())
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    fingerprint = sha256_hex(json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(",", ":")))
    session_id = secrets.token_urlsafe(24)
    expires = int(time.time()) + settings.content_ttl_seconds
    await request.app.state.content_store.put("preview:" + session_id, data)
    token = sign_token(
        {"v": 1, "sid": session_id, "fp": fingerprint, "exp": expires},
        settings.app_signing_secret,
    )
    return {
        "preview": {
            "template_id": data["template_id"],
            "recipient_display_name": data["recipient_name"],
            "blocks": preview_blocks(data, settings.preview_answer_count),
            "is_partial": True,
        },
        "preview_token": token,
        "content_fingerprint": fingerprint,
        "expires_at": datetime.fromtimestamp(expires, timezone.utc).isoformat(),
        "price_paise": 1000,
        "currency": "INR",
    }


@app.post("/api/v1/orders")
async def create_order(
    payload: OrderRequest,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
):
    if not idempotency_key or not 8 <= len(idempotency_key) <= 128:
        raise HTTPException(400, "A valid Idempotency-Key header is required")
    try:
        token = verify_token(payload.preview_token, settings.app_signing_secret)
    except ValueError:
        raise HTTPException(422, "Preview expired; please review your answers again")
    data = await request.app.state.content_store.get("preview:" + str(token.get("sid", "")))
    if not data:
        raise HTTPException(410, "Your temporary letter session expired; please create the preview again")
    fingerprint = sha256_hex(json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(",", ":")))
    if not hmac.compare_digest(fingerprint, str(token.get("fp", ""))):
        raise HTTPException(422, "Preview content does not match")
    access_token = new_secret()
    access_hash = sha256_hex(access_token)
    affiliate_id = None
    attribution_id = None
    if payload.referral_token:
        try:
            referral = verify_token(payload.referral_token, settings.app_signing_secret)
            browser_hash = sha256_hex(referral["nonce"])
            attribution = await request.app.state.pool.fetchrow(
                """SELECT r.id, r.affiliate_id FROM private.referral_attributions r
                   JOIN private.affiliates a ON a.id=r.affiliate_id
                   WHERE r.browser_token_hash=$1 AND r.is_current=true
                     AND r.eligibility_status='eligible' AND r.expires_at>now()
                     AND a.status='active'
                   ORDER BY r.clicked_at DESC LIMIT 1""",
                browser_hash,
            )
            if attribution:
                attribution_id, affiliate_id = attribution["id"], attribution["affiliate_id"]
        except Exception:
            pass
    was_existing = False
    async with request.app.state.pool.acquire() as conn:
        async with conn.transaction():
            existing = await conn.fetchrow(
                "SELECT id, public_id, request_fingerprint FROM private.orders WHERE idempotency_key=$1 FOR UPDATE",
                idempotency_key,
            )
            was_existing = existing is not None
            if existing:
                if not hmac.compare_digest(existing["request_fingerprint"], fingerprint):
                    raise HTTPException(409, "Idempotency key was already used for different content")
                order_id, public_id = existing["id"], existing["public_id"]
                await conn.execute(
                    "UPDATE private.orders SET access_token_hash=$1, updated_at=now() WHERE id=$2",
                    access_hash, order_id,
                )
            else:
                order = await conn.fetchrow(
                    """INSERT INTO private.orders
                       (attribution_id, affiliate_id, amount_paise, currency, status, idempotency_key,
                        request_fingerprint, access_token_hash)
                       VALUES ($1,$2,1000,'INR','created',$3,$4,$5)
                       RETURNING id, public_id""",
                    attribution_id, affiliate_id, idempotency_key, fingerprint, access_hash,
                )
                order_id, public_id = order["id"], order["public_id"]
    payment = await request.app.state.pool.fetchrow(
        "SELECT provider_order_id FROM private.payments WHERE order_id=$1 ORDER BY created_at DESC LIMIT 1",
        order_id,
    )
    if not payment:
        if was_existing:
            # A previous provider request may have timed out after Razorpay accepted it.
            # Never create another provider order blindly for the same internal order.
            raise HTTPException(409, "Payment setup needs reconciliation. Please contact support before retrying.")
        receipt = "tt_" + str(order_id).replace("-", "")
        try:
            provider_response = await request.app.state.http.post(
                "https://api.razorpay.com/v1/orders",
                auth=httpx.BasicAuth(settings.razorpay_key_id, settings.razorpay_key_secret),
                json={"amount": 1000, "currency": "INR", "receipt": receipt,
                      "notes": {"internal_order_id": str(order_id), "environment": settings.app_env}},
            )
            provider_response.raise_for_status()
            provider_order = provider_response.json()
        except Exception:
            raise HTTPException(503, "Payment setup is pending reconciliation. Please contact support.")
        await request.app.state.pool.execute(
            """INSERT INTO private.payments
               (order_id, provider, provider_order_id, amount_paise, currency, status, provider_metadata)
               VALUES ($1, 'razorpay', $2, 1000, 'INR', 'created', $3::jsonb)""",
            order_id, provider_order["id"], json.dumps({"receipt": receipt}),
        )
        provider_order_id = provider_order["id"]
    else:
        provider_order_id = payment["provider_order_id"]
    await request.app.state.content_store.put("order-content:" + public_id, data)
    return {
        "public_order_id": public_id,
        "order_access_token": access_token,
        "razorpay_key_id": settings.razorpay_key_id,
        "razorpay_order_id": provider_order_id,
        "amount": 1000,
        "currency": "INR",
        "name": "TellThem",
        "description": "Unlock your complete personalised letter",
    }


@app.get("/api/v1/orders/{public_id}/status")
async def order_status(public_id: str, request: Request, token: str = Depends(order_token_from_header)):
    order = await authorised_order(request.app.state.pool, public_id, token)
    row = await request.app.state.pool.fetchrow(
        """SELECT o.status AS order_status, p.status AS payment_status,
                  e.status AS entitlement_status
           FROM private.orders o
           LEFT JOIN private.payments p ON p.order_id=o.id
           LEFT JOIN private.fulfilment_entitlements e ON e.order_id=o.id
           WHERE o.id=$1 ORDER BY p.created_at DESC LIMIT 1""",
        order["id"],
    )
    return {
        "order_status": row["order_status"],
        "payment_status": row["payment_status"] if row else None,
        "entitlement_status": row["entitlement_status"] if row else None,
        "can_download": bool(row and row["entitlement_status"] == "active"),
    }


@app.post("/api/v1/payments/verify")
async def verify_payment(payload: VerifyRequest, request: Request, token: str = Depends(order_token_from_header)):
    order = await authorised_order(request.app.state.pool, payload.public_order_id, token)
    payment_row = await request.app.state.pool.fetchrow(
        "SELECT provider_order_id FROM private.payments WHERE order_id=$1", order["id"]
    )
    if not payment_row or payment_row["provider_order_id"] != payload.razorpay_order_id:
        raise HTTPException(404, "Order not found")
    # Razorpay checkout signature is HMAC-SHA256(order_id|payment_id, key_secret).
    signature_message = (payload.razorpay_order_id + "|" + payload.razorpay_payment_id).encode()
    expected_signature = hmac.new(
        settings.razorpay_key_secret.encode(), signature_message, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(expected_signature, payload.razorpay_signature):
        raise HTTPException(400, "Payment signature is invalid")
    try:
        provider_response = await request.app.state.http.get(
            "https://api.razorpay.com/v1/payments/" + payload.razorpay_payment_id,
            auth=httpx.BasicAuth(settings.razorpay_key_id, settings.razorpay_key_secret),
        )
        provider_response.raise_for_status()
        payment = provider_response.json()
    except Exception:
        raise HTTPException(502, "Payment status could not be confirmed with the provider")
    if payment.get("order_id") != payload.razorpay_order_id:
        raise HTTPException(400, "Payment order mismatch")
    if payment.get("status") != "captured" or payment.get("captured") is not True:
        return {"verified": False, "status": payment.get("status", "pending")}
    await capture_payment(request.app.state.pool, payload.razorpay_order_id,
                          payload.razorpay_payment_id, int(payment.get("amount", 0)),
                          payment.get("currency", ""))
    return {"verified": True, "status": "paid", "public_order_id": order["public_id"]}


async def apply_refund(pool, refund_entity: dict):
    # Full refunds reverse the commission. Partial-refund treatment remains a manual policy decision.
    refund_id = refund_entity.get("id")
    provider_payment_id = refund_entity.get("payment_id")
    amount = int(refund_entity.get("amount", 0))
    if not refund_id or not provider_payment_id or amount <= 0:
        return
    async with pool.acquire() as conn:
        async with conn.transaction():
            payment = await conn.fetchrow(
                """SELECT p.*, o.id AS internal_order_id FROM private.payments p
                   JOIN private.orders o ON o.id=p.order_id
                   WHERE p.provider_payment_id=$1 FOR UPDATE OF p, o""",
                provider_payment_id,
            )
            if not payment:
                return
            await conn.execute(
                """INSERT INTO private.refunds
                   (payment_id, provider, provider_refund_id, amount_paise, status, reason_code, processed_at)
                   VALUES ($1,'razorpay',$2,$3,'processed','provider_refund',now())
                   ON CONFLICT (provider, provider_refund_id) DO NOTHING""",
                payment["id"], refund_id, amount,
            )
            total = await conn.fetchval(
                "SELECT COALESCE(sum(amount_paise),0) FROM private.refunds WHERE payment_id=$1 AND status='processed'",
                payment["id"],
            )
            if total >= payment["amount_paise"]:
                await conn.execute("UPDATE private.payments SET status='refunded', updated_at=now() WHERE id=$1", payment["id"])
                await conn.execute("UPDATE private.orders SET status='refunded', refunded_at=now(), updated_at=now() WHERE id=$1", payment["internal_order_id"])
                await conn.execute(
                    """UPDATE private.fulfilment_entitlements SET status='revoked', revoked_at=now(),
                       revoke_reason='full_refund' WHERE order_id=$1""", payment["internal_order_id"]
                )
                commission = await conn.fetchrow(
                    """SELECT id, affiliate_id, order_id, commission_amount_paise, status
                       FROM private.commissions WHERE order_id=$1 FOR UPDATE""", payment["internal_order_id"]
                )
                if commission and commission["status"] != "reversed":
                    await conn.execute(
                        "UPDATE private.commissions SET status='reversed', reversed_at=now(), updated_at=now() WHERE id=$1",
                        commission["id"],
                    )
                    await conn.execute(
                        """INSERT INTO private.commission_ledger_entries
                           (commission_id, affiliate_id, order_id, entry_type, amount_delta_paise, idempotency_key, reason_code)
                           VALUES ($1,$2,$3,'refund_reversal',$4,$5,'full_refund')
                           ON CONFLICT (idempotency_key) DO NOTHING""",
                        commission["id"], commission["affiliate_id"], commission["order_id"],
                        -commission["commission_amount_paise"], "refund-reversal:" + str(commission["id"]),
                    )
            else:
                await conn.execute("UPDATE private.payments SET status='partially_refunded', updated_at=now() WHERE id=$1", payment["id"])
                await conn.execute("UPDATE private.orders SET status='partially_refunded', updated_at=now() WHERE id=$1", payment["internal_order_id"])


@app.post("/api/v1/webhooks/razorpay")
async def razorpay_webhook(request: Request, x_razorpay_signature: str | None = Header(default=None)):
    raw = await request.body()
    expected = hmac.new(settings.razorpay_webhook_secret.encode(), raw, hashlib.sha256).hexdigest()
    if not x_razorpay_signature or not hmac.compare_digest(expected, x_razorpay_signature):
        raise HTTPException(400, "Invalid webhook signature")
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(400, "Invalid webhook payload")
    event_id = request.headers.get("x-razorpay-event-id") or hashlib.sha256(raw).hexdigest()
    event_type = payload.get("event", "unknown")
    event = payload.get("payload", {})
    payment_entity = (event.get("payment") or {}).get("entity") or {}
    refund_entity = (event.get("refund") or {}).get("entity") or {}
    order_id = payment_entity.get("order_id")
    event_row = await request.app.state.pool.fetchrow(
        """INSERT INTO private.webhook_events
           (provider, provider_event_id, event_type, payload_sha256, signature_verified_at, processing_status)
           VALUES ('razorpay',$1,$2,$3,now(),'verified')
           ON CONFLICT (provider, provider_event_id) DO UPDATE
             SET processing_status='verified', last_error_code=NULL
             WHERE private.webhook_events.processing_status='failed'
           RETURNING id""",
        event_id, event_type, hashlib.sha256(raw).hexdigest(),
    )
    if not event_row:
        return {"received": True, "duplicate": True}
    try:
        if event_type in {"payment.captured", "order.paid"} and payment_entity and order_id:
            await capture_payment(request.app.state.pool, order_id, payment_entity["id"],
                                  int(payment_entity.get("amount", 0)), payment_entity.get("currency", ""))
        elif event_type == "refund.processed" and refund_entity:
            await apply_refund(request.app.state.pool, refund_entity)
        await request.app.state.pool.execute(
            """UPDATE private.webhook_events SET processing_status='processed',
               processed_at=now(), attempt_count=attempt_count+1 WHERE id=$1""", event_row["id"]
        )
    except Exception:
        await request.app.state.pool.execute(
            """UPDATE private.webhook_events SET processing_status='failed',
               attempt_count=attempt_count+1, last_error_code='processing_error' WHERE id=$1""", event_row["id"]
        )
        raise HTTPException(500, "Webhook processing failed; provider retry is safe")
    return {"received": True, "processed": True}


@app.get("/api/v1/orders/{public_id}/pdf")
async def download_pdf(public_id: str, request: Request, token: str = Depends(order_token_from_header)):
    order = await authorised_order(request.app.state.pool, public_id, token)
    entitlement = await request.app.state.pool.fetchrow(
        """SELECT status FROM private.fulfilment_entitlements
           WHERE order_id=$1""",
        order["id"],
    )
    if not entitlement or entitlement["status"] != "active":
        raise HTTPException(403, "A verified captured payment is required")
    data = await request.app.state.content_store.get("order-content:" + public_id)
    if not data:
        raise HTTPException(410, "Temporary letter content expired. Contact support with your order reference.")
    pdf_bytes = render_pdf(data)
    safe_name = "tellthem-letter-" + public_id.replace("_", "-") + ".pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}"',
            "Cache-Control": "private, no-store, no-cache, max-age=0",
            "Pragma": "no-cache",
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.get("/api/v1/admin/overview")
async def admin_overview(request: Request, actor=Depends(admin_actor)):
    pool = request.app.state.pool
    counts = await pool.fetchrow(
        """SELECT
          (SELECT count(*) FROM private.orders) AS orders,
          (SELECT count(*) FROM private.orders WHERE status='paid') AS paid_orders,
          (SELECT count(*) FROM private.affiliates) AS affiliates,
          (SELECT COALESCE(sum(commission_amount_paise),0) FROM private.commissions WHERE status IN ('pending','approved')) AS outstanding_commission_paise"""
    )
    return dict(counts)


@app.get("/api/v1/admin/affiliates")
async def admin_affiliates(request: Request, actor=Depends(admin_actor)):
    rows = await request.app.state.pool.fetch(
        """SELECT id, referral_slug, display_name, contact_email, status, created_at, activated_at
           FROM private.affiliates ORDER BY created_at DESC LIMIT 200"""
    )
    return [dict(row) for row in rows]


@app.post("/api/v1/admin/affiliates")
async def create_affiliate(payload: dict, request: Request, actor=Depends(admin_actor)):
    # Admin-managed V1 onboarding; creators do not self-register.
    name = str(payload.get("display_name", "")).strip()
    email = str(payload.get("contact_email", "")).strip().lower()
    slug = str(payload.get("referral_slug", "")).strip().lower()
    if not name or len(name) > 120 or not email or len(email) > 254:
        raise HTTPException(422, "Valid display name and contact email are required")
    if not (2 <= len(slug) <= 64) or not slug.replace("-", "").isalnum():
        raise HTTPException(422, "Referral slug must contain lowercase letters, numbers and hyphens")
    try:
        row = await request.app.state.pool.fetchrow(
            """INSERT INTO private.affiliates(referral_slug, display_name, contact_email, status)
               VALUES ($1,$2,$3,'pending')
               RETURNING id, referral_slug, display_name, contact_email, status""",
            slug, name, email,
        )
    except Exception:
        raise HTTPException(409, "Referral slug already exists or affiliate could not be created")
    return dict(row)


@app.patch("/api/v1/admin/affiliates/{affiliate_id}/status")
async def update_affiliate_status(affiliate_id: uuid.UUID, payload: dict, request: Request, actor=Depends(admin_actor)):
    status = payload.get("status")
    if status not in {"active", "paused", "suspended", "rejected"}:
        raise HTTPException(422, "Invalid affiliate status")
    row = await request.app.state.pool.fetchrow(
        """UPDATE private.affiliates SET status=$1,
           activated_at=CASE WHEN $1='active' THEN COALESCE(activated_at,now()) ELSE activated_at END,
           suspended_at=CASE WHEN $1='suspended' THEN now() ELSE suspended_at END
           WHERE id=$2 RETURNING id, referral_slug, display_name, status""",
        status, affiliate_id,
    )
    if not row:
        raise HTTPException(404, "Affiliate not found")
    await request.app.state.pool.execute(
        """INSERT INTO private.admin_audit_logs(actor_id, action, entity_type, entity_id, reason, after_snapshot)
           VALUES ($1,'affiliate.status.update','affiliate',$2,$3,$4::jsonb)""",
        actor["auth_user_id"], affiliate_id, str(payload.get("reason", "status update"))[:500],
        json.dumps({"status": status}),
    )
    return dict(row)

@app.get("/api/v1/admin/orders")
async def admin_orders(request: Request, actor=Depends(admin_actor)):
    rows = await request.app.state.pool.fetch(
        """SELECT o.public_id, o.amount_paise, o.currency, o.status, o.created_at, o.paid_at,
                  o.affiliate_id, p.status AS payment_status
           FROM private.orders o LEFT JOIN private.payments p ON p.order_id=o.id
           ORDER BY o.created_at DESC LIMIT 200"""
    )
    return [dict(row) for row in rows]


@app.get("/api/v1/admin/commissions")
async def admin_commissions(request: Request, actor=Depends(admin_actor)):
    rows = await request.app.state.pool.fetch(
        """SELECT c.id, o.public_id, c.affiliate_id, a.display_name AS affiliate_name,
                  c.gross_amount_paise, c.commission_amount_paise, c.status, c.created_at
           FROM private.commissions c JOIN private.orders o ON o.id=c.order_id
           JOIN private.affiliates a ON a.id=c.affiliate_id
           ORDER BY c.created_at DESC LIMIT 200"""
    )
    return [dict(row) for row in rows]


@app.post("/api/v1/admin/commissions/{commission_id}/approve")
async def approve_commission(commission_id: uuid.UUID, payload: dict, request: Request, actor=Depends(admin_actor)):
    async with request.app.state.pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(
                """UPDATE private.commissions SET status='approved', approved_at=COALESCE(approved_at,now()), updated_at=now()
                   WHERE id=$1 AND status='pending'
                   RETURNING id, affiliate_id, order_id, commission_amount_paise""", commission_id
            )
            if not row:
                current = await conn.fetchrow("SELECT status FROM private.commissions WHERE id=$1", commission_id)
                if not current or current["status"] != "approved":
                    raise HTTPException(409, "Commission is not pending approval")
                return {"approved": True, "already_approved": True}
            await conn.execute(
                """INSERT INTO private.commission_ledger_entries
                   (commission_id, affiliate_id, order_id, entry_type, amount_delta_paise, idempotency_key, reason_code)
                   VALUES ($1,$2,$3,'approval',0,$4,'admin_approval') ON CONFLICT (idempotency_key) DO NOTHING""",
                row["id"], row["affiliate_id"], row["order_id"], "approval:" + str(row["id"])
            )
            await conn.execute(
                """INSERT INTO private.admin_audit_logs(actor_id, action, entity_type, entity_id, reason, after_snapshot)
                   VALUES ($1,'commission.approve','commission',$2,$3,$4::jsonb)""",
                actor["auth_user_id"], row["id"], str(payload.get("reason", "approved"))[:500],
                json.dumps({"status": "approved", "amount_paise": row["commission_amount_paise"]})
            )
    return {"approved": True, "commission_id": str(commission_id)}


@app.post("/api/v1/admin/commissions/{commission_id}/reverse")
async def reverse_commission(commission_id: uuid.UUID, payload: dict, request: Request, actor=Depends(admin_actor)):
    if actor["role"] != "owner_admin":
        raise HTTPException(403, "Owner-admin role required for commission reversal")
    reason = str(payload.get("reason", "")).strip()
    if len(reason) < 5:
        raise HTTPException(422, "A reason of at least five characters is required")
    async with request.app.state.pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(
                """SELECT id, affiliate_id, order_id, commission_amount_paise, status
                   FROM private.commissions WHERE id=$1 FOR UPDATE""", commission_id
            )
            if not row:
                raise HTTPException(404, "Commission not found")
            if row["status"] == "reversed":
                return {"reversed": True, "already_reversed": True}
            if row["status"] == "paid":
                raise HTTPException(409, "Paid commission requires a separate recovery adjustment")
            reserved = await conn.fetchval(
                """SELECT EXISTS(SELECT 1 FROM private.payout_items
                   WHERE commission_id=$1 AND allocation_state='reserved')""", commission_id
            )
            if reserved:
                raise HTTPException(409, "Commission is reserved in a payout; release the payout allocation first")
            await conn.execute(
                "UPDATE private.commissions SET status='reversed', reversed_at=now(), updated_at=now() WHERE id=$1",
                commission_id
            )
            await conn.execute(
                """INSERT INTO private.commission_ledger_entries
                   (commission_id, affiliate_id, order_id, entry_type, amount_delta_paise, idempotency_key, reason_code)
                   VALUES ($1,$2,$3,'manual_adjustment',$4,$5,'admin_reversal') ON CONFLICT (idempotency_key) DO NOTHING""",
                row["id"], row["affiliate_id"], row["order_id"], -row["commission_amount_paise"],
                "manual-reversal:" + str(row["id"])
            )
            await conn.execute(
                """INSERT INTO private.admin_audit_logs(actor_id, action, entity_type, entity_id, reason, after_snapshot)
                   VALUES ($1,'commission.reverse','commission',$2,$3,$4::jsonb)""",
                actor["auth_user_id"], row["id"], reason, json.dumps({"status": "reversed"})
            )
    return {"reversed": True, "commission_id": str(commission_id)}


@app.get("/api/v1/admin/payouts")
async def admin_payouts(request: Request, actor=Depends(admin_actor)):
    rows = await request.app.state.pool.fetch(
        """SELECT p.id, p.affiliate_id, a.display_name AS affiliate_name, p.payout_reference,
                  p.period_start, p.period_end, p.amount_paise, p.status, p.provider_reference,
                  p.created_at, p.completed_at
           FROM private.payouts p JOIN private.affiliates a ON a.id=p.affiliate_id
           ORDER BY p.created_at DESC LIMIT 200"""
    )
    return [dict(row) for row in rows]


@app.post("/api/v1/admin/payouts/preview")
async def payout_preview(payload: dict, request: Request, actor=Depends(admin_actor)):
    try:
        affiliate_id = uuid.UUID(str(payload["affiliate_id"]))
        period_start = datetime.fromisoformat(str(payload["period_start"])).date()
        period_end = datetime.fromisoformat(str(payload["period_end"])).date()
    except Exception:
        raise HTTPException(422, "affiliate_id, period_start and period_end are required")
    if period_end < period_start:
        raise HTTPException(422, "Invalid payout period")
    rows = await request.app.state.pool.fetch(
        """SELECT c.id, c.commission_amount_paise FROM private.commissions c
           WHERE c.affiliate_id=$1 AND c.status='approved'
             AND c.created_at::date BETWEEN $2 AND $3
             AND NOT EXISTS (SELECT 1 FROM private.payout_items pi
               WHERE pi.commission_id=c.id AND pi.allocation_state IN ('reserved','settled'))
           ORDER BY c.created_at""", affiliate_id, period_start, period_end
    )
    return {"affiliate_id": str(affiliate_id), "commission_count": len(rows),
            "commission_ids": [str(row["id"]) for row in rows],
            "amount_paise": sum(row["commission_amount_paise"] for row in rows),
            "currency": "INR", "note": "Preview only; transfer is manual and requires evidence."}


@app.post("/api/v1/admin/payouts")
async def create_payout(payload: dict, request: Request, actor=Depends(admin_actor)):
    if actor["role"] != "owner_admin":
        raise HTTPException(403, "Owner-admin role required for payout creation")
    try:
        affiliate_id = uuid.UUID(str(payload["affiliate_id"]))
        period_start = datetime.fromisoformat(str(payload["period_start"])).date()
        period_end = datetime.fromisoformat(str(payload["period_end"])).date()
    except Exception:
        raise HTTPException(422, "affiliate_id, period_start and period_end are required")
    if period_end < period_start:
        raise HTTPException(422, "Invalid payout period")
    async with request.app.state.pool.acquire() as conn:
        async with conn.transaction():
            commissions = await conn.fetch(
                """SELECT c.id, c.order_id, c.commission_amount_paise FROM private.commissions c
                   WHERE c.affiliate_id=$1 AND c.status='approved'
                     AND c.created_at::date BETWEEN $2 AND $3
                     AND NOT EXISTS (SELECT 1 FROM private.payout_items pi
                       WHERE pi.commission_id=c.id AND pi.allocation_state IN ('reserved','settled'))
                   ORDER BY c.created_at FOR UPDATE SKIP LOCKED""",
                affiliate_id, period_start, period_end
            )
            if not commissions:
                raise HTTPException(409, "No unallocated approved commissions in this period")
            amount = sum(row["commission_amount_paise"] for row in commissions)
            payout_ref = "ttpo_" + secrets.token_hex(10)
            payout = await conn.fetchrow(
                """INSERT INTO private.payouts
                   (affiliate_id, payout_reference, period_start, period_end, amount_paise, status, created_by)
                   VALUES ($1,$2,$3,$4,$5,'draft',$6) RETURNING id""",
                affiliate_id, payout_ref, period_start, period_end, amount, actor["auth_user_id"]
            )
            for commission in commissions:
                await conn.execute(
                    """INSERT INTO private.payout_items(payout_id, commission_id, amount_paise, allocation_state)
                       VALUES ($1,$2,$3,'reserved')""",
                    payout["id"], commission["id"], commission["commission_amount_paise"]
                )
                await conn.execute(
                    """INSERT INTO private.commission_ledger_entries
                       (commission_id, affiliate_id, order_id, entry_type, amount_delta_paise, idempotency_key, reason_code)
                       VALUES ($1,$2,$3,'payout_reservation',0,$4,'manual_payout_reserved')
                       ON CONFLICT (idempotency_key) DO NOTHING""",
                    commission["id"], affiliate_id, commission["order_id"],
                    "payout-reserve:" + str(payout["id"]) + ":" + str(commission["id"])
                )
            await conn.execute(
                """INSERT INTO private.admin_audit_logs(actor_id, action, entity_type, entity_id, reason, after_snapshot)
                   VALUES ($1,'payout.create','payout',$2,'manual payout batch created',$3::jsonb)""",
                actor["auth_user_id"], payout["id"],
                json.dumps({"payout_reference": payout_ref, "amount_paise": amount, "commission_count": len(commissions)})
            )
    return {"payout_id": str(payout["id"]), "payout_reference": payout_ref,
            "amount_paise": amount, "status": "draft"}


@app.post("/api/v1/admin/payouts/{payout_id}/mark-paid")
async def mark_payout_paid(payout_id: uuid.UUID, payload: dict, request: Request, actor=Depends(admin_actor)):
    if actor["role"] != "owner_admin":
        raise HTTPException(403, "Owner-admin role required to settle a payout")
    evidence = str(payload.get("provider_reference", "")).strip()
    if len(evidence) < 4 or len(evidence) > 128:
        raise HTTPException(422, "A valid bank/transfer reference is required")
    async with request.app.state.pool.acquire() as conn:
        async with conn.transaction():
            payout = await conn.fetchrow("SELECT * FROM private.payouts WHERE id=$1 FOR UPDATE", payout_id)
            if not payout:
                raise HTTPException(404, "Payout not found")
            if payout["status"] == "paid":
                return {"paid": True, "already_paid": True}
            if payout["status"] not in {"draft", "approved", "processing"}:
                raise HTTPException(409, "Payout is not payable")
            items = await conn.fetch(
                """SELECT pi.commission_id, pi.amount_paise, c.affiliate_id, c.order_id
                   FROM private.payout_items pi JOIN private.commissions c ON c.id=pi.commission_id
                   WHERE pi.payout_id=$1 AND pi.allocation_state='reserved' FOR UPDATE OF pi, c""", payout_id
            )
            if sum(row["amount_paise"] for row in items) != payout["amount_paise"]:
                raise HTTPException(409, "Payout allocation does not reconcile")
            await conn.execute(
                """UPDATE private.payouts SET status='paid', provider_reference=$1,
                   completed_at=now(), updated_at=now() WHERE id=$2""", evidence, payout_id
            )
            await conn.execute(
                "UPDATE private.payout_items SET allocation_state='settled' WHERE payout_id=$1 AND allocation_state='reserved'",
                payout_id
            )
            for item in items:
                await conn.execute(
                    "UPDATE private.commissions SET status='paid', paid_at=now(), updated_at=now() WHERE id=$1",
                    item["commission_id"]
                )
                await conn.execute(
                    """INSERT INTO private.commission_ledger_entries
                       (commission_id, affiliate_id, order_id, entry_type, amount_delta_paise, idempotency_key, reason_code)
                       VALUES ($1,$2,$3,'payout_settlement',$4,$5,'manual_payout_paid')
                       ON CONFLICT (idempotency_key) DO NOTHING""",
                    item["commission_id"], item["affiliate_id"], item["order_id"],
                    -item["amount_paise"], "payout-settlement:" + str(payout_id) + ":" + str(item["commission_id"])
                )
            await conn.execute(
                """INSERT INTO private.admin_audit_logs(actor_id, action, entity_type, entity_id, reason, after_snapshot)
                   VALUES ($1,'payout.mark_paid','payout',$2,$3,$4::jsonb)""",
                actor["auth_user_id"], payout_id, "Transfer evidence: " + evidence,
                json.dumps({"status": "paid", "amount_paise": payout["amount_paise"]})
            )
    return {"paid": True, "payout_id": str(payout_id)}


@app.post("/api/v1/admin/payouts/{payout_id}/cancel")
async def cancel_payout(payout_id: uuid.UUID, payload: dict, request: Request, actor=Depends(admin_actor)):
    if actor["role"] != "owner_admin":
        raise HTTPException(403, "Owner-admin role required to cancel a payout")
    reason = str(payload.get("reason", "Cancelled by owner admin")).strip()[:500]
    async with request.app.state.pool.acquire() as conn:
        async with conn.transaction():
            payout = await conn.fetchrow("SELECT * FROM private.payouts WHERE id=$1 FOR UPDATE", payout_id)
            if not payout:
                raise HTTPException(404, "Payout not found")
            if payout["status"] == "paid":
                raise HTTPException(409, "A paid payout cannot be cancelled")
            if payout["status"] == "cancelled":
                return {"cancelled": True, "already_cancelled": True}
            await conn.execute(
                "UPDATE private.payouts SET status='cancelled', failure_code='admin_cancelled', updated_at=now() WHERE id=$1",
                payout_id
            )
            await conn.execute(
                "UPDATE private.payout_items SET allocation_state='released' WHERE payout_id=$1 AND allocation_state='reserved'",
                payout_id
            )
            await conn.execute(
                """INSERT INTO private.admin_audit_logs(actor_id, action, entity_type, entity_id, reason, after_snapshot)
                   VALUES ($1,'payout.cancel','payout',$2,$3,$4::jsonb)""",
                actor["auth_user_id"], payout_id, reason, json.dumps({"status": "cancelled"})
            )
    return {"cancelled": True, "payout_id": str(payout_id)}
