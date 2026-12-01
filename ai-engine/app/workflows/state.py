"""LangGraph shared BrandState definition and initialization helper."""

import operator
from typing import Annotated, Any, TypedDict

from app.schemas.brief import BusinessBriefInput, GenerationOptions


class BrandState(TypedDict, total=False):
    """Typed shared state flowing across BrandSynth LangGraph nodes."""

    run_id: str
    request_id: str
    user_id: str | None
    brief: dict[str, Any]
    options: dict[str, Any]

    business_profile: dict[str, Any]
    audience_profile: dict[str, Any]
    assumptions: list[str]
    clarifying_questions: list[str]
    market_insights: dict[str, Any]
    research_sources: list[dict[str, Any]]
    brand_strategy: dict[str, Any]
    visual_identity: dict[str, Any]

    validation: dict[str, Any]
    affected_components: list[str]
    revision_count: int
    max_refinement_attempts: int
    user_feedback: dict[str, Any] | None

    status: str
    node_traces: Annotated[list[dict[str, Any]], operator.add]
    errors: Annotated[list[dict[str, Any]], operator.add]


def build_initial_state(
    run_id: str,
    request_id: str,
    brief: BusinessBriefInput | dict[str, Any],
    options: GenerationOptions | dict[str, Any] | None = None,
    user_id: str | None = None,
) -> BrandState:
    """Create a JSON-serializable initial BrandState for a generation run."""
    brief_dict = brief.model_dump() if isinstance(brief, BusinessBriefInput) else dict(brief)
    if options is None:
        options_dict = GenerationOptions().model_dump()
    elif isinstance(options, GenerationOptions):
        options_dict = options.model_dump()
    else:
        options_dict = dict(options)

    return BrandState(
        run_id=run_id,
        request_id=request_id,
        user_id=user_id,
        brief=brief_dict,
        options=options_dict,
        assumptions=[],
        clarifying_questions=[],
        market_insights={},
        research_sources=[],
        validation={},
        affected_components=[],
        revision_count=0,
        max_refinement_attempts=int(options_dict.get("max_refinement_attempts", 2)),
        user_feedback=None,
        status="received",
        node_traces=[],
        errors=[],
    )
