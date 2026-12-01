"""Shared Pydantic base models, field types, error envelope, and trace schemas."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

HexColor = Annotated[
    str,
    Field(
        pattern=r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$",
        description="Valid CSS HEX color code (#RGB or #RRGGBB).",
    ),
]

EpistemicStatus = Literal["sourced", "inferred", "unknown"]
IssueSeverity = Literal["critical", "major", "minor"]
RunStatus = Literal["completed", "completed_with_warnings", "failed"]


class CamelModel(BaseModel):
    """Base model for HTTP JSON boundaries using camelCase aliases."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="forbid",
    )


class StrictDomainModel(BaseModel):
    """Base model for strict internal domain and structured LLM outputs."""

    model_config = ConfigDict(
        populate_by_name=True,
        extra="forbid",
    )


class ErrorDetail(CamelModel):
    """Field-level validation issue detail."""

    field: str
    issue: str


class ErrorPayload(CamelModel):
    """Structured error body matching the gateway contract."""

    code: str
    message: str
    request_id: str
    details: list[ErrorDetail] | None = None


class ErrorEnvelope(CamelModel):
    """Top-level API error wrapper."""

    error: ErrorPayload


class TokenUsage(CamelModel):
    """Token accounting metadata returned by an LLM provider."""

    input_tokens: int | None = None
    output_tokens: int | None = None
    total_tokens: int | None = None
    estimated_cost_usd: float | None = None


class NodeTrace(CamelModel):
    """Per-node execution trace recorded during graph execution."""

    node: str
    duration_ms: int = Field(ge=0)
    model: str | None = None
    prompt_version: str | None = None
    status: Literal["success", "skipped", "failed"]
    error: str | None = None
    token_usage: TokenUsage | None = None
