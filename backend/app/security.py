import base64
import hashlib
import hmac
import json
import secrets
import time
from typing import Any
import httpx


def sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def new_secret() -> str:
    return secrets.token_urlsafe(32)


def sign_token(payload: dict[str, Any], secret: str) -> str:
    # Canonical JSON keeps signatures stable across retries.
    body = base64.urlsafe_b64encode(
        json.dumps(payload, separators=(",", ":"), sort_keys=True).encode()
    ).decode().rstrip("=")
    signature = hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest()
    sig = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    return body + "." + sig


def verify_token(token: str, secret: str) -> dict[str, Any]:
    try:
        body, supplied = token.split(".", 1)
        expected = base64.urlsafe_b64encode(
            hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest()
        ).decode().rstrip("=")
        if not hmac.compare_digest(expected, supplied):
            raise ValueError("invalid signature")
        payload = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if int(payload.get("exp", 0)) < int(time.time()):
            raise ValueError("expired token")
        return payload
    except Exception as exc:
        raise ValueError("invalid or expired token") from exc


async def supabase_user_id(client: httpx.AsyncClient, settings, bearer: str) -> str:
    # Supabase Auth validates the JWT; the database role mapping decides admin access.
    response = await client.get(
        settings.supabase_url.rstrip("/") + "/auth/v1/user",
        headers={
            "apikey": settings.supabase_publishable_key,
            "Authorization": "Bearer " + bearer,
        },
        timeout=8,
    )
    if response.status_code != 200:
        raise PermissionError("Authentication required")
    user_id = response.json().get("id")
    if not user_id:
        raise PermissionError("Authentication required")
    return str(user_id)
