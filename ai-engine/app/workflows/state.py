"""Typed LangGraph shared state definition for BrandSynth AI."""

import operator
from typing import Annotated, Any, TypedDict

from app.schemas.brief import BusinessBriefInput, GenerationOptions


class BrandState(TypedDict, total=False):
    """Shared state passed across all BrandSynth AI LangGraph nodes."""

    run_id: str
    project_id: str | None
    request_id: str

    brief: dict[str, Any]
    options: dict[str, Any]

    discovery: dict[str, Any]
    market_research: dict[str, Any]
    strategy: dict[str, Any]
    visual_identity: dict[str, Any]
    validation: dict[str, Any]

    affected_sections: list[str]
    revision_count: int
    max_refinement_attempts: int
    model_calls: int
    max_model_calls: int

    refinement_target: str | None
    refinement_feedback: str | None
    rerun_strategy: bool
    rerun_visual: bool

    current_step: str | None
    status: str
    logs: Annotated[list[dict[str, Any]], operator.add]
    errors: Annotated[list[dict[str, Any]], operator.add]


def build_initial_state(
    run_id: str,
    request_id: str,
    brief: BusinessBriefInput | dict[str, Any],
    options: GenerationOptions | dict[str, Any] | None = None,
    project_id: str | None = None,
    max_model_calls: int = 12,
) -> BrandState:
    """Create the initial BrandState payload for a generation run."""
    brief_dict = (
        brief.model_dump(by_alias=True)
        if isinstance(brief, BusinessBriefInput)
        else dict(brief)
    )
    if options is None:
        options_dict = GenerationOptions().model_dump()
    elif isinstance(options, GenerationOptions):
        options_dict = options.model_dump()
    else:
        options_dict = dict(options)

    return BrandState(
        run_id=run_id,
        project_id=project_id,
        request_id=request_id,
        brief=brief_dict,
        options=options_dict,
        affected_sections=[],
        revision_count=0,
        max_refinement_attempts=int(options_dict.get("max_refinement_attempts", 2)),
        model_calls=0,
        max_model_calls=max_model_calls,
        refinement_target=None,
        refinement_feedback=None,
        rerun_strategy=True,
        rerun_visual=True,
        current_step="validate_brief",
        status="running",
        logs=[],
        errors=[],
    )
