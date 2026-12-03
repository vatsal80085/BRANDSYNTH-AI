"""HTTP API request and response contracts for the FastAPI AI Engine."""

from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.agents import (
    BrandStrategyOutput,
    ConsistencyValidationReport,
    DiscoveryOutput,
    MarketResearchOutput,
    VisualIdentityOutput,
)
from app.schemas.brief import BusinessBriefInput, GenerationOptions
from app.schemas.common import (
    CamelModel,
    ExecutionLogEntry,
    LangGraphStepKey,
    RefinableSection,
    RunStatus,
    RunStepState,
)


class HealthDependencies(CamelModel):
    """Dependency status reported by GET /health."""

    llm_provider: Literal["configured", "local_fallback"]


class HealthResponse(CamelModel):
    """Response model for GET /health."""

    status: Literal["healthy", "degraded"] = "healthy"
    service: str = "brandsynth-ai-engine"
    version: str
    timestamp: datetime
    dependencies: HealthDependencies


class BrandIdentityResult(CamelModel):
    """Unified brand identity sections aligned with frontend BrandIdentityResult."""

    discovery: DiscoveryOutput
    market_research: MarketResearchOutput | None = None
    strategy: BrandStrategyOutput
    visual_identity: VisualIdentityOutput
    validation: ConsistencyValidationReport


class ExecutionMetadata(CamelModel):
    """Observability metadata for reproducibility, tracing, and latency tracking."""

    model: str
    prompt_version: str
    duration_ms: int = Field(ge=0)
    model_calls: int = Field(default=0, ge=0)
    refinement_attempts: int = Field(default=0, ge=0)
    steps: list[RunStepState] = Field(default_factory=list)
    logs: list[ExecutionLogEntry] = Field(default_factory=list)


class GenerateRequest(CamelModel):
    """Request payload for POST /v1/generate and POST /internal/v1/generate."""

    run_id: str = Field(..., min_length=1, max_length=128)
    project_id: str | None = Field(default=None, max_length=128)
    brief: BusinessBriefInput
    options: GenerationOptions = Field(default_factory=GenerationOptions)


class GenerateResponse(CamelModel):
    """Structured response payload for brand generation."""

    run_id: str
    project_id: str | None = None
    status: RunStatus
    result: BrandIdentityResult
    execution: ExecutionMetadata


class RefineRequest(CamelModel):
    """Request payload for POST /v1/refine and POST /internal/v1/refine."""

    run_id: str = Field(..., min_length=1, max_length=128)
    project_id: str | None = Field(default=None, max_length=128)
    section: RefinableSection
    instruction: str = Field(..., min_length=3, max_length=1000)
    brief: BusinessBriefInput
    current_result: BrandIdentityResult


class RefineResponse(CamelModel):
    """Structured response payload for Sprint 4 targeted refinement."""

    run_id: str
    project_id: str | None = None
    section: RefinableSection
    status: Literal["completed", "failed"] = "completed"
    affected_agents: list[str]
    updated_result: dict[str, object]
    result: BrandIdentityResult
    execution: ExecutionMetadata


class RunErrorInfo(CamelModel):
    """Safe error metadata exposed on run status lookup."""

    code: str
    message: str
    failed_step: str | None = None


class RunStatusResponse(CamelModel):
    """Snapshot of an in-memory run's progress and final output."""

    run_id: str
    project_id: str | None = None
    status: RunStatus
    current_step: LangGraphStepKey | None = None
    steps: list[RunStepState] = Field(default_factory=list)
    result: BrandIdentityResult | None = None
    error: RunErrorInfo | None = None
    execution: ExecutionMetadata | None = None
    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None = None
