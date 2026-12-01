"""Vendor-agnostic LLM provider adapter contract and normalized error types."""

from typing import Literal, Protocol, TypeVar, runtime_checkable

from pydantic import BaseModel, Field

from app.schemas.common import TokenUsage

T = TypeVar("T", bound=BaseModel)


class ProviderError(Exception):
    """Base error raised by LLM provider adapters."""


class ProviderConfigError(ProviderError):
    """Raised when provider credentials or configuration are invalid/missing."""


class ProviderTimeoutError(ProviderError):
    """Raised when an LLM request times out."""


class ProviderRateLimitError(ProviderError):
    """Raised when an LLM provider rate-limits requests."""


class ProviderUnavailableError(ProviderError):
    """Raised when the upstream LLM service is unreachable or failing."""


class ProviderOutputValidationError(ProviderError):
    """Raised when raw LLM output cannot satisfy the requested Pydantic schema."""


class LLMMessage(BaseModel):
    """Normalized chat message passed to an LLM adapter."""

    role: Literal["system", "user", "assistant"]
    content: str = Field(..., min_length=1)


class LLMRequestConfig(BaseModel):
    """Per-call inference tuning and resilience bounds."""

    model: str | None = None
    temperature: float = Field(default=0.2, ge=0.0, le=2.0)
    max_tokens: int = Field(default=2048, ge=128, le=16384)
    timeout_seconds: float = Field(default=30.0, gt=0.0, le=120.0)


class LLMGenerationResult[M: BaseModel](BaseModel):
    """Typed structured output wrapper returned by provider adapters."""

    data: M
    provider: str
    model: str
    usage: TokenUsage | None = None
    latency_ms: int = Field(default=0, ge=0)


@runtime_checkable
class LLMProviderAdapter(Protocol):
    """Protocol implemented by all model-provider adapters."""

    provider_name: str

    def is_configured(self) -> bool:
        """Return True when the adapter has what it needs to execute."""
        ...

    async def generate_structured(
        self,
        messages: list[LLMMessage],
        output_schema: type[T],
        config: LLMRequestConfig | None = None,
    ) -> LLMGenerationResult[T]:
        """Generate structured output validated against `output_schema`."""
        ...
