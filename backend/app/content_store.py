import base64
import json
import secrets
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from redis.asyncio import Redis


class EncryptedContentStore:
    def __init__(self, redis: Redis, key_b64: str, ttl_seconds: int):
        # AES-256-GCM encrypts customer answers before they enter Redis.
        try:
            key = base64.b64decode(key_b64, validate=True)
        except Exception as exc:
            raise RuntimeError("CONTENT_ENCRYPTION_KEY must be base64 encoded") from exc
        if len(key) != 32:
            raise RuntimeError("CONTENT_ENCRYPTION_KEY must decode to exactly 32 bytes")
        self.redis = redis
        self.aes = AESGCM(key)
        self.ttl = ttl_seconds

    async def put(self, key: str, value: dict) -> None:
        nonce = secrets.token_bytes(12)
        plaintext = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode()
        ciphertext = nonce + self.aes.encrypt(nonce, plaintext, key.encode())
        await self.redis.set(key, ciphertext, ex=self.ttl)

    async def get(self, key: str) -> dict | None:
        encrypted = await self.redis.get(key)
        if encrypted is None:
            return None
        raw = bytes(encrypted)
        plaintext = self.aes.decrypt(raw[:12], raw[12:], key.encode())
        return json.loads(plaintext)

    async def delete(self, key: str) -> None:
        await self.redis.delete(key)
