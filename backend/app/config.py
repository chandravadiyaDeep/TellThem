from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Secrets are loaded only from the process environment or a local ignored .env.
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    app_signing_secret: str = ""
    content_encryption_key: str = ""
    database_url: str = ""
    redis_url: str = ""
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""
    cors_origins: str = "http://localhost:5173"
    content_ttl_seconds: int = 86400
    preview_answer_count: int = 2

    @property
    def allowed_origins(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    def validate_runtime(self) -> None:
        required = {
            "DATABASE_URL": self.database_url,
            "REDIS_URL": self.redis_url,
            "APP_SIGNING_SECRET": self.app_signing_secret,
            "CONTENT_ENCRYPTION_KEY": self.content_encryption_key,
            "SUPABASE_URL": self.supabase_url,
            "SUPABASE_PUBLISHABLE_KEY": self.supabase_publishable_key,
            "RAZORPAY_KEY_ID": self.razorpay_key_id,
            "RAZORPAY_KEY_SECRET": self.razorpay_key_secret,
            "RAZORPAY_WEBHOOK_SECRET": self.razorpay_webhook_secret,
        }
        missing = [name for name, value in required.items() if not value]
        if missing:
            raise RuntimeError("Missing required environment variables: " + ", ".join(missing))
        if len(self.app_signing_secret.encode()) < 32:
            raise RuntimeError("APP_SIGNING_SECRET must contain at least 32 bytes")
        if self.content_ttl_seconds < 3600:
            raise RuntimeError("CONTENT_TTL_SECONDS must be at least one hour")
        if not 1 <= self.preview_answer_count <= 6:
            raise RuntimeError("PREVIEW_ANSWER_COUNT must be between 1 and 6")


@lru_cache
def get_settings() -> Settings:
    return Settings()
