"""Application settings loaded from environment variables."""

from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the BrandSynth AI Engine."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "brandsynth-ai-engine"
    app_version: str = "0.2.0"
    app_env: str = "development"
    log_level: str = "INFO"

    ai_engine_api_key: str | None = None
    require_internal_api_key: bool = False

    llm_provider: str = "local"
    llm_api_key: str | None = None
    llm_model: str = "local-deterministic-v1"
    llm_base_url: str | None = None
    llm_timeout_seconds: float = Field(default=60.0, gt=0.0, le=180.0)
    workflow_timeout_seconds: float = Field(default=180.0, gt=0.0, le=600.0)
    llm_max_retries: int = Field(default=2, ge=0, le=5)
    max_refinement_attempts: int = Field(default=2, ge=0, le=3)
    max_model_calls_per_run: int = Field(default=12, ge=1, le=30)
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

    @field_validator("llm_base_url", "llm_api_key", "ai_engine_api_key", mode="before")
    @classmethod
    def _blank_to_none(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = str(value).strip()
        return stripped or None


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
