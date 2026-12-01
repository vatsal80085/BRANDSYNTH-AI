"""HTTP API request and response contracts for the FastAPI AI Engine."""

from datetime import datetime
from typing import Any, Literal

from pydantic import Field

from app.schemas.brief import BusinessBriefInput, GenerationOptions
from app.schemas.common import CamelModel, NodeTrace, RunStatus


class HealthDependencies(CamelModel):
    """Dependency status reported by /health."""

    llm_provider: Literal["configured", "local_fallback"]


class HealthResponse(CamelModel):
    """Response model for GET /health."""

    status: Literal["healthy", "degraded"] = "healthy"
    service: str = "brandsynth-ai-engine"
    version: str
    timestamp: datetime
    dependencies: HealthDependencies


class GenerateRequest(CamelModel):
    """Request payload for POST /internal/v1/generate."""

    run_id: str = Field(..., min_length=1, max_length=128)
    brief: BusinessBriefInput
    options: GenerationOptions = Field(default_factory=GenerationOptions)


class BrandProfilePayload(CamelModel):
    """Generated brand profile sections returned to the Express gateway."""

    business_profile: dict[str, Any] = Field(default_factory=dict)
    audience_profile: dict[str, Any] = Field(default_factory=dict)
    assumptions: list[str] = Field(default_factory=list)
    clarifying_questions: list[str] = Field(default_factory=list)
    market_insights: dict[str, Any] = Field(default_factory=dict)
    strategy: dict[str, Any] = Field(default_factory=dict)
    visual_identity: dict[str, Any] = Field(default_factory=dict)


class ExecutionMetadata(CamelModel):
    """Observability metadata for reproducibility and latency tracking."""

    model: str
    prompt_version: str
    duration_ms: int = Field(ge=0)
    node_traces: list[NodeTrace] = Field(default_factory=list)


class ValidationResponse(CamelModel):
    """Validation status block in /internal/v1/generate response."""

    passed: bool
    issues: list[dict[str, Any]] = Field(default_factory=list)
    note: str | None = None


class GenerateResponse(CamelModel):
    """Structured response payload for POST /internal/v1/generate."""

    run_id: str
    status: RunStatus
    brand_profile: BrandProfilePayload
    validation: ValidationResponse
    execution: ExecutionMetadata
