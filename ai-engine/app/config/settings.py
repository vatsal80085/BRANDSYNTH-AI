"""Application settings loaded from environment variables."""

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the BrandSynth AI Engine."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "brandsynth-ai-engine"
    app_version: str = "0.1.0"
    app_env: str = "development"
    log_level: str = "INFO"

    ai_engine_api_key: str | None = None
    require_internal_api_key: bool = False

    llm_provider: str = "local"
    llm_api_key: str | None = None
    llm_model: str = "local-deterministic-v1"
    llm_timeout_seconds: float = 30.0
    llm_max_retries: int = 2
    prompt_version: str = "v1"

    @field_validator("llm_provider", mode="before")
    @classmethod
    def _default_provider_when_empty(cls, value: str | None) -> str:
        if value is None or not str(value).strip():
            return "local"
        return str(value).strip().lower()

    @field_validator("llm_model", mode="before")
    @classmethod
    def _default_model_when_empty(cls, value: str | None) -> str:
        if value is None or not str(value).strip():
            return "local-deterministic-v1"
        return str(value).strip()


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
