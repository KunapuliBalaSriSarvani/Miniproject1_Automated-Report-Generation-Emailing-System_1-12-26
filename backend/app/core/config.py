"""Application configuration loaded cleanly from environment variables."""
from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "ReportFlow API"
    APP_ENV: str = "development"
    APP_HOST: str = "0.0.0.0"
    APP_PORT: int = 8000
    APP_STORAGE_MODE: str = "auto"  # auto | supabase | local

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Tier 3: Supabase
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""

    # Auth
    JWT_SECRET_KEY: str = "reportflow-dev-secret-change-in-production-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    # Email Provider ("auto" | "smtp" | "resend" | "brevo")
    EMAIL_PROVIDER: str = "auto"
    RESEND_API_KEY: str = ""
    RESEND_FROM_EMAIL: str = "ReportFlow <onboarding@resend.dev>"

    # Brevo HTTPS API (free 300/day, sends to ANY recipient using a verified Gmail — works on Render Free)
    BREVO_API_KEY: str = ""
    BREVO_FROM_EMAIL: str = ""

    # Gmail / Standard SMTP (delivers to ANY recipient without domain verification)
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""

    # AI Provider
    AI_PROVIDER: str = "openai"  # openai | gemini | groq | custom
    AI_API_KEY: str = ""
    AI_MODEL: str = "gpt-4o-mini"
    AI_BASE_URL: str = "https://api.openai.com/v1"

    # Local paths
    LOCAL_DB_PATH: str = "backend/data/reportflow.db"
    STORAGE_DIR: str = "backend/storage"

    model_config = SettingsConfigDict(
        env_file=("backend/.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def use_supabase(self) -> bool:
        if self.APP_STORAGE_MODE == "local":
            return False
        has_creds = bool(self.SUPABASE_URL.strip() and self.SUPABASE_SERVICE_ROLE_KEY.strip())
        if self.APP_STORAGE_MODE == "supabase":
            if not has_creds:
                raise RuntimeError("APP_STORAGE_MODE=supabase requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY")
            return True
        return has_creds

    @property
    def ai_configured(self) -> bool:
        return bool(self.AI_API_KEY.strip())

    @property
    def resend_configured(self) -> bool:
        return bool(self.RESEND_API_KEY.strip())

    @property
    def smtp_configured(self) -> bool:
        return bool(self.SMTP_HOST.strip() and self.SMTP_USER.strip() and self.SMTP_PASSWORD.strip())

    @property
    def brevo_configured(self) -> bool:
        return bool(self.BREVO_API_KEY.strip() and self.BREVO_FROM_EMAIL.strip())

    @property
    def active_email_provider(self) -> str:
        mode = self.EMAIL_PROVIDER.strip().lower()
        if mode == "brevo" and self.brevo_configured:
            return "brevo"
        if mode == "smtp" and self.smtp_configured:
            return "smtp"
        if mode == "resend" and self.resend_configured:
            return "resend"
        if self.brevo_configured:
            return "brevo"
        if self.smtp_configured:
            return "smtp"
        if self.resend_configured:
            return "resend"
        return "sandbox"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
