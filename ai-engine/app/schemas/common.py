"""Shared Pydantic base models, primitives, error envelopes, and observability types."""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """Base model serializing snake_case attributes as camelCase JSON."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class StrictDomainModel(CamelModel):
    """Strict domain model rejecting unexpected fields."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
        extra="forbid",
    )


HexColor = Annotated[
    str,
    Field(
        pattern=r"^#[0-9A-Fa-f]{6}$",
        description="6-digit hexadecimal color code formatted as #RRGGBB",
    ),
]

RunStatus = Literal[
    "queued",
    "running",
    "completed",
    "completed_with_warnings",
    "failed",
]

LangGraphStepKey = Literal[
    "validate_brief",
    "discovery",
    "market_research",
    "brand_strategy",
    "visual_identity",
    "consistency_validator",
    "assemble_output",
]

StepProgressStatus = Literal["pending", "active", "completed", "failed", "skipped"]

ValidationOverallStatus = Literal["pass", "warn", "fail"]
ValidationIssueSeverity = Literal["critical", "major", "minor"]
RefinableSection = Literal[
    "tone",
    "taglines",
    "colour_palette",
    "typography",
    "positioning",
]


class ErrorDetail(CamelModel):
    """Field-level validation issue."""

    field: str
    issue: str


class ErrorPayload(CamelModel):
    """Error object inside the standard ErrorEnvelope."""

    code: str
    message: str
    details: list[ErrorDetail] | None = None
    request_id: str


class ErrorEnvelope(CamelModel):
    """Standardized API error envelope shared across Express and FastAPI."""

    error: ErrorPayload


class TokenUsage(CamelModel):
    """Normalized token accounting metadata."""

    prompt_tokens: int = Field(default=0, ge=0)
    completion_tokens: int = Field(default=0, ge=0)
    total_tokens: int = Field(default=0, ge=0)


class RunStepState(CamelModel):
    """Step-level progress payload matching frontend ProgressSteps."""

    key: LangGraphStepKey
    label: str
    description: str
    status: StepProgressStatus
    duration_ms: int | None = Field(default=None, ge=0)


class ExecutionLogEntry(CamelModel):
    """Structured per-node execution log entry (secrets/prompts omitted)."""

    node: str
    started_at: datetime
    duration_ms: int = Field(..., ge=0)
    status: Literal["success", "failed", "skipped"]
    attempt: int = Field(default=1, ge=1)
    model: str | None = None
    prompt_version: str = "v1"
    error: str | None = None
    token_usage: TokenUsage | None = None


def normalize_hex_value(value: str) -> str:
    """Normalize a 6-digit hex color code to uppercase."""
    stripped = value.strip()
    return f"#{stripped[1:].upper()}" if stripped.startswith("#") else stripped


class HexAwareModel(StrictDomainModel):
    """Strict domain model helper providing hex normalization."""

    @field_validator("*", mode="before")
    @classmethod
    def _strip_strings(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value
