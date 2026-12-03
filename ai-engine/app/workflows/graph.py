"""LangGraph multi-agent generation and targeted refinement workflows."""

import time
from datetime import UTC, datetime
from typing import Any, Literal

from langgraph.graph import END, START, StateGraph
from pydantic import ValidationError

from app.agents.consistency_validator import ConsistencyValidatorAgent
from app.agents.discovery import BrandDiscoveryAgent
from app.agents.market_research import MarketResearchAgent
from app.agents.strategy import BrandStrategyAgent
from app.agents.visual_identity import VisualIdentityAgent
from app.core.errors import AIServiceError
from app.schemas.agents import (
    BrandStrategyInput,
    BrandStrategyOutput,
    ConsistencyValidatorInput,
    DiscoveryInput,
    DiscoveryOutput,
    MarketResearchInput,
    MarketResearchOutput,
    VisualIdentityInput,
    VisualIdentityOutput,
)
from app.schemas.brief import BusinessBriefInput
from app.schemas.common import ExecutionLogEntry
from app.services.llm.base import LLMProviderAdapter, LLMRequestConfig
from app.workflows.state import BrandState


def _log_entry(
    node: str,
    started_at: datetime,
    duration_ms: int,
    status: Literal["success", "failed", "skipped"],
    prompt_version: str,
    attempt: int = 1,
    model: str | None = None,
    error: str | None = None,
) -> dict[str, Any]:
    return ExecutionLogEntry(
        node=node,
        started_at=started_at,
        duration_ms=max(1, duration_ms),
        status=status,
        attempt=attempt,
        model=model,
        prompt_version=prompt_version,
        error=error,
    ).model_dump(mode="json")


def _failure_update(
    node_name: str,
    code: str,
    message: str,
    started_at: datetime,
    duration_ms: int,
    prompt_version: str,
    attempt: int = 1,
) -> dict[str, Any]:
    return {
        "current_step": node_name,
        "status": "failed",
        "errors": [{"node": node_name, "code": code, "message": message}],
        "logs": [
            _log_entry(
                node=node_name,
                started_at=started_at,
                duration_ms=duration_ms,
                status="failed",
                prompt_version=prompt_version,
                attempt=attempt,
                error=message,
            )
        ],
    }


def _budget_exceeded(state: BrandState) -> bool:
    return int(state.get("model_calls", 0)) >= int(state.get("max_model_calls", 12))


def build_brand_graph(
    llm_adapter: LLMProviderAdapter,
    request_config: LLMRequestConfig | None = None,
    prompt_version: str = "v1",
):
    """Compile the full multi-agent LangGraph workflow with validation and bounded retries."""
    discovery_agent = BrandDiscoveryAgent(llm_adapter, request_config, prompt_version)
    research_agent = MarketResearchAgent(llm_adapter, request_config, prompt_version)
    strategy_agent = BrandStrategyAgent(llm_adapter, request_config, prompt_version)
    visual_agent = VisualIdentityAgent(llm_adapter, request_config, prompt_version)
    validator_agent = ConsistencyValidatorAgent(llm_adapter, request_config, prompt_version)

    async def validate_brief_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        try:
            validated_brief = BusinessBriefInput.model_validate(state.get("brief", {}))
        except ValidationError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "validate_brief",
                "VALIDATION_ERROR",
                f"Brief validation failed: {exc.errors()[0].get('msg', 'Invalid brief')}",
                started_at,
                elapsed,
                prompt_version,
            )

        elapsed = max(1, int((time.perf_counter() - started) * 1000))
        return {
            "brief": validated_brief.model_dump(by_alias=True),
            "current_step": "validate_brief",
            "status": "running",
            "logs": [
                _log_entry(
                    node="validate_brief",
                    started_at=started_at,
                    duration_ms=elapsed,
                    status="success",
                    prompt_version=prompt_version,
                )
            ],
        }

    async def discovery_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        if _budget_exceeded(state):
            return _failure_update(
                "discovery",
                "GENERATION_FAILED",
                "Maximum model-call budget exceeded before discovery.",
                started_at,
                1,
                prompt_version,
            )
        try:
            agent_input = DiscoveryInput(
                brief=BusinessBriefInput.model_validate(state["brief"])
            )
            result = await discovery_agent.run(agent_input)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update("discovery", exc.code, exc.message, started_at, elapsed, prompt_version)
        except Exception:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "discovery",
                "GENERATION_FAILED",
                "Discovery agent encountered an unexpected failure.",
                started_at,
                elapsed,
                prompt_version,
            )

        return {
            "current_step": "discovery",
            "discovery": result.output.model_dump(by_alias=True),
            "model_calls": int(state.get("model_calls", 0)) + 1,
            "logs": [result.log.model_dump(mode="json")],
        }

    async def market_research_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        options = state.get("options") or {}
        if not options.get("enable_research", True):
            unavailable = MarketResearchOutput(
                available=False,
                unavailable_reason="Market research disabled by run options.",
                confidence_level="unavailable",
                research_disclaimer="Market research step was skipped for this run.",
            )
            return {
                "current_step": "market_research",
                "market_research": unavailable.model_dump(by_alias=True),
                "logs": [
                    _log_entry(
                        node="market_research",
                        started_at=started_at,
                        duration_ms=1,
                        status="skipped",
                        prompt_version=prompt_version,
                    )
                ],
            }

        if _budget_exceeded(state):
            unavailable = MarketResearchOutput(
                available=False,
                unavailable_reason="Skipped market research to preserve model-call budget.",
                confidence_level="unavailable",
                research_disclaimer="Market research skipped due to call budget cap.",
            )
            return {
                "current_step": "market_research",
                "market_research": unavailable.model_dump(by_alias=True),
                "logs": [
                    _log_entry(
                        node="market_research",
                        started_at=started_at,
                        duration_ms=1,
                        status="skipped",
                        prompt_version=prompt_version,
                    )
                ],
            }

        try:
            agent_input = MarketResearchInput(
                brief=BusinessBriefInput.model_validate(state["brief"]),
                discovery=DiscoveryOutput.model_validate(state["discovery"]),
            )
            result = await research_agent.run(agent_input)
            return {
                "current_step": "market_research",
                "market_research": result.output.model_dump(by_alias=True),
                "model_calls": int(state.get("model_calls", 0)) + 1,
                "logs": [result.log.model_dump(mode="json")],
            }
        except Exception as exc:
            # Non-blocking per FR-4 and Section 3.5: continue with research marked unavailable
            elapsed = max(1, int((time.perf_counter() - started) * 1000))
            unavailable = MarketResearchOutput(
                available=False,
                unavailable_reason=f"Market research unavailable: {type(exc).__name__}",
                confidence_level="unavailable",
                research_disclaimer="Market research failed safely; remaining pipeline continued.",
            )
            return {
                "current_step": "market_research",
                "market_research": unavailable.model_dump(by_alias=True),
                "model_calls": int(state.get("model_calls", 0)) + 1,
                "logs": [
                    _log_entry(
                        node="market_research",
                        started_at=started_at,
                        duration_ms=elapsed,
                        status="skipped",
                        prompt_version=prompt_version,
                        error=str(exc),
                    )
                ],
            }

    async def brand_strategy_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        attempt = int(state.get("revision_count", 0)) + 1
        if _budget_exceeded(state):
            return _failure_update(
                "brand_strategy",
                "GENERATION_FAILED",
                "Maximum model-call budget exceeded before brand strategy.",
                started_at,
                1,
                prompt_version,
                attempt=attempt,
            )

        try:
            market_research = (
                MarketResearchOutput.model_validate(state["market_research"])
                if state.get("market_research")
                else None
            )
            previous_strategy = (
                BrandStrategyOutput.model_validate(state["strategy"])
                if state.get("strategy") and state.get("refinement_feedback")
                else None
            )
            agent_input = BrandStrategyInput(
                brief=BusinessBriefInput.model_validate(state["brief"]),
                discovery=DiscoveryOutput.model_validate(state["discovery"]),
                market_research=market_research,
                refinement_feedback=state.get("refinement_feedback"),
                refinement_target=state.get("refinement_target"),
                previous_strategy=previous_strategy,
            )
            result = await strategy_agent.run(agent_input, attempt=attempt)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "brand_strategy", exc.code, exc.message, started_at, elapsed, prompt_version, attempt=attempt
            )
        except Exception:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "brand_strategy",
                "GENERATION_FAILED",
                "Brand strategy agent encountered an unexpected failure.",
                started_at,
                elapsed,
                prompt_version,
                attempt=attempt,
            )

        return {
            "current_step": "brand_strategy",
            "strategy": result.output.model_dump(by_alias=True),
            "model_calls": int(state.get("model_calls", 0)) + 1,
            "logs": [result.log.model_dump(mode="json")],
        }

    async def visual_identity_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        attempt = int(state.get("revision_count", 0)) + 1
        if _budget_exceeded(state):
            return _failure_update(
                "visual_identity",
                "GENERATION_FAILED",
                "Maximum model-call budget exceeded before visual identity.",
                started_at,
                1,
                prompt_version,
                attempt=attempt,
            )

        try:
            previous_visual = (
                VisualIdentityOutput.model_validate(state["visual_identity"])
                if state.get("visual_identity") and state.get("refinement_feedback")
                else None
            )
            agent_input = VisualIdentityInput(
                brief=BusinessBriefInput.model_validate(state["brief"]),
                discovery=DiscoveryOutput.model_validate(state["discovery"]),
                strategy=BrandStrategyOutput.model_validate(state["strategy"]),
                refinement_feedback=state.get("refinement_feedback"),
                refinement_target=state.get("refinement_target"),
                previous_visual_identity=previous_visual,
            )
            result = await visual_agent.run(agent_input, attempt=attempt)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "visual_identity", exc.code, exc.message, started_at, elapsed, prompt_version, attempt=attempt
            )
        except Exception:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "visual_identity",
                "GENERATION_FAILED",
                "Visual identity agent encountered an unexpected failure.",
                started_at,
                elapsed,
                prompt_version,
                attempt=attempt,
            )

        return {
            "current_step": "visual_identity",
            "visual_identity": result.output.model_dump(by_alias=True),
            "model_calls": int(state.get("model_calls", 0)) + 1,
            "logs": [result.log.model_dump(mode="json")],
        }

    async def consistency_validator_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        attempt = int(state.get("revision_count", 0)) + 1
        if _budget_exceeded(state):
            return _failure_update(
                "consistency_validator",
                "GENERATION_FAILED",
                "Maximum model-call budget exceeded before consistency validation.",
                started_at,
                1,
                prompt_version,
                attempt=attempt,
            )

        try:
            market_research = (
                MarketResearchOutput.model_validate(state["market_research"])
                if state.get("market_research")
                else None
            )
            validator_input = ConsistencyValidatorInput(
                brief=BusinessBriefInput.model_validate(state["brief"]),
                discovery=DiscoveryOutput.model_validate(state["discovery"]),
                market_research=market_research,
                strategy=BrandStrategyOutput.model_validate(state["strategy"]),
                visual_identity=VisualIdentityOutput.model_validate(state["visual_identity"]),
            )
            report, log_entry, affected_sections = await validator_agent.validate_brand(
                validator_input, attempt=attempt
            )
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "consistency_validator", exc.code, exc.message, started_at, elapsed, prompt_version, attempt=attempt
            )
        except Exception:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "consistency_validator",
                "GENERATION_FAILED",
                "Consistency validator encountered an unexpected failure.",
                started_at,
                elapsed,
                prompt_version,
                attempt=attempt,
            )

        return {
            "current_step": "consistency_validator",
            "validation": report.model_dump(by_alias=True),
            "affected_sections": affected_sections,
            "model_calls": int(state.get("model_calls", 0)) + 1,
            "logs": [log_entry.model_dump(mode="json")],
        }

    async def prepare_retry_node(state: BrandState) -> dict[str, Any]:
        validation = state.get("validation") or {}
        issues = validation.get("issues") or []
        feedback_lines = [
            f"{i.get('category', 'Issue')}: {i.get('message', '')} Fix: {i.get('suggestion', '')}"
            for i in issues
            if i.get("severity") in {"critical", "major"}
        ]
        feedback = "; ".join(feedback_lines) or "Resolve consistency validation findings."
        affected = state.get("affected_sections") or []
        rerun_strategy = "strategy" in affected or not affected
        rerun_visual = "visualIdentity" in affected or rerun_strategy

        return {
            "revision_count": int(state.get("revision_count", 0)) + 1,
            "refinement_feedback": feedback,
            "rerun_strategy": rerun_strategy,
            "rerun_visual": rerun_visual,
        }

    async def assemble_output_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        validation = state.get("validation") or {}
        overall_status = validation.get("overallStatus", "pass")
        final_status = (
            "completed_with_warnings" if overall_status in {"warn", "fail"} else "completed"
        )
        elapsed = max(1, int((time.perf_counter() - started) * 1000))
        return {
            "current_step": "assemble_output",
            "status": final_status,
            "logs": [
                _log_entry(
                    node="assemble_output",
                    started_at=started_at,
                    duration_ms=elapsed,
                    status="success",
                    prompt_version=prompt_version,
                )
            ],
        }

    async def handle_error_node(state: BrandState) -> dict[str, Any]:
        return {"status": "failed"}

    def route_on_error(next_node: str):
        def _router(state: BrandState) -> str:
            if state.get("status") == "failed" or state.get("errors"):
                return "handle_error"
            return next_node

        return _router

    def route_after_validation(state: BrandState) -> str:
        if state.get("status") == "failed" or state.get("errors"):
            return "handle_error"

        validation = state.get("validation") or {}
        overall_status = validation.get("overallStatus", "pass")
        if overall_status in {"pass", "warn"}:
            return "assemble_output"

        revisions = int(state.get("revision_count", 0))
        max_attempts = int(state.get("max_refinement_attempts", 2))
        remaining_budget = int(state.get("max_model_calls", 12)) - int(state.get("model_calls", 0))

        if revisions < max_attempts and remaining_budget >= 2:
            return "prepare_retry"

        issues = validation.get("issues") or []
        has_critical = any(i.get("severity") == "critical" for i in issues)
        if has_critical:
            return "handle_error"
        return "assemble_output"

    def route_retry_target(state: BrandState) -> str:
        if state.get("rerun_strategy", True):
            return "brand_strategy"
        return "visual_identity"

    def route_after_strategy(state: BrandState) -> str:
        if state.get("status") == "failed" or state.get("errors"):
            return "handle_error"
        if state.get("rerun_visual", True):
            return "visual_identity"
        return "consistency_validator"

    graph = StateGraph(BrandState)
    graph.add_node("validate_brief", validate_brief_node)
    graph.add_node("discovery", discovery_node)
    graph.add_node("market_research", market_research_node)
    graph.add_node("brand_strategy", brand_strategy_node)
    graph.add_node("visual_identity", visual_identity_node)
    graph.add_node("consistency_validator", consistency_validator_node)
    graph.add_node("prepare_retry", prepare_retry_node)
    graph.add_node("assemble_output", assemble_output_node)
    graph.add_node("handle_error", handle_error_node)

    graph.add_edge(START, "validate_brief")
    graph.add_conditional_edges(
        "validate_brief",
        route_on_error("discovery"),
        {"discovery": "discovery", "handle_error": "handle_error"},
    )
    graph.add_conditional_edges(
        "discovery",
        route_on_error("market_research"),
        {"market_research": "market_research", "handle_error": "handle_error"},
    )
    graph.add_conditional_edges(
        "market_research",
        route_on_error("brand_strategy"),
        {"brand_strategy": "brand_strategy", "handle_error": "handle_error"},
    )
    graph.add_conditional_edges(
        "brand_strategy",
        route_after_strategy,
        {
            "visual_identity": "visual_identity",
            "consistency_validator": "consistency_validator",
            "handle_error": "handle_error",
        },
    )
    graph.add_conditional_edges(
        "visual_identity",
        route_on_error("consistency_validator"),
        {"consistency_validator": "consistency_validator", "handle_error": "handle_error"},
    )
    graph.add_conditional_edges(
        "consistency_validator",
        route_after_validation,
        {
            "assemble_output": "assemble_output",
            "prepare_retry": "prepare_retry",
            "handle_error": "handle_error",
        },
    )
    graph.add_conditional_edges(
        "prepare_retry",
        route_retry_target,
        {"brand_strategy": "brand_strategy", "visual_identity": "visual_identity"},
    )
    graph.add_edge("assemble_output", END)
    graph.add_edge("handle_error", END)

    return graph.compile()


def build_refinement_graph(
    llm_adapter: LLMProviderAdapter,
    request_config: LLMRequestConfig | None = None,
    prompt_version: str = "v1",
):
    """Compile Sprint 4 targeted refinement graph (refine_router -> affected agents -> validator)."""
    strategy_agent = BrandStrategyAgent(llm_adapter, request_config, prompt_version)
    visual_agent = VisualIdentityAgent(llm_adapter, request_config, prompt_version)
    validator_agent = ConsistencyValidatorAgent(llm_adapter, request_config, prompt_version)

    async def refine_router_node(state: BrandState) -> dict[str, Any]:
        target = (state.get("refinement_target") or "").lower()
        # Per Module 8: tone/positioning -> strategy + visual + validator; taglines -> strategy + validator;
        # colour_palette/typography -> visual + validator
        if target in {"tone", "positioning"}:
            rerun_strategy, rerun_visual = True, True
        elif target == "taglines":
            rerun_strategy, rerun_visual = True, False
        else:
            rerun_strategy, rerun_visual = False, True

        return {
            "rerun_strategy": rerun_strategy,
            "rerun_visual": rerun_visual,
            "status": "running",
        }

    async def brand_strategy_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        try:
            market_research = (
                MarketResearchOutput.model_validate(state["market_research"])
                if state.get("market_research")
                else None
            )
            previous_strategy = (
                BrandStrategyOutput.model_validate(state["strategy"])
                if state.get("strategy")
                else None
            )
            agent_input = BrandStrategyInput(
                brief=BusinessBriefInput.model_validate(state["brief"]),
                discovery=DiscoveryOutput.model_validate(state["discovery"]),
                market_research=market_research,
                refinement_feedback=state.get("refinement_feedback"),
                refinement_target=state.get("refinement_target"),
                previous_strategy=previous_strategy,
            )
            result = await strategy_agent.run(agent_input)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "brand_strategy", exc.code, exc.message, started_at, elapsed, prompt_version
            )

        return {
            "current_step": "brand_strategy",
            "strategy": result.output.model_dump(by_alias=True),
            "model_calls": int(state.get("model_calls", 0)) + 1,
            "logs": [result.log.model_dump(mode="json")],
        }

    async def visual_identity_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        try:
            previous_visual = (
                VisualIdentityOutput.model_validate(state["visual_identity"])
                if state.get("visual_identity")
                else None
            )
            agent_input = VisualIdentityInput(
                brief=BusinessBriefInput.model_validate(state["brief"]),
                discovery=DiscoveryOutput.model_validate(state["discovery"]),
                strategy=BrandStrategyOutput.model_validate(state["strategy"]),
                refinement_feedback=state.get("refinement_feedback"),
                refinement_target=state.get("refinement_target"),
                previous_visual_identity=previous_visual,
            )
            result = await visual_agent.run(agent_input)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "visual_identity", exc.code, exc.message, started_at, elapsed, prompt_version
            )

        return {
            "current_step": "visual_identity",
            "visual_identity": result.output.model_dump(by_alias=True),
            "model_calls": int(state.get("model_calls", 0)) + 1,
            "logs": [result.log.model_dump(mode="json")],
        }

    async def consistency_validator_node(state: BrandState) -> dict[str, Any]:
        started_at = datetime.now(UTC)
        started = time.perf_counter()
        try:
            market_research = (
                MarketResearchOutput.model_validate(state["market_research"])
                if state.get("market_research")
                else None
            )
            validator_input = ConsistencyValidatorInput(
                brief=BusinessBriefInput.model_validate(state["brief"]),
                discovery=DiscoveryOutput.model_validate(state["discovery"]),
                market_research=market_research,
                strategy=BrandStrategyOutput.model_validate(state["strategy"]),
                visual_identity=VisualIdentityOutput.model_validate(state["visual_identity"]),
            )
            report, log_entry, _ = await validator_agent.validate_brand(validator_input)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "consistency_validator", exc.code, exc.message, started_at, elapsed, prompt_version
            )

        return {
            "current_step": "consistency_validator",
            "validation": report.model_dump(by_alias=True),
            "model_calls": int(state.get("model_calls", 0)) + 1,
            "logs": [log_entry.model_dump(mode="json")],
        }

    async def assemble_output_node(state: BrandState) -> dict[str, Any]:
        return {"current_step": "assemble_output", "status": "completed"}

    async def handle_error_node(state: BrandState) -> dict[str, Any]:
        return {"status": "failed"}

    def route_start(state: BrandState) -> str:
        return "brand_strategy" if state.get("rerun_strategy") else "visual_identity"

    def route_after_strategy(state: BrandState) -> str:
        if state.get("status") == "failed" or state.get("errors"):
            return "handle_error"
        return "visual_identity" if state.get("rerun_visual") else "consistency_validator"

    def route_on_error(next_node: str):
        def _router(state: BrandState) -> str:
            if state.get("status") == "failed" or state.get("errors"):
                return "handle_error"
            return next_node

        return _router

    graph = StateGraph(BrandState)
    graph.add_node("refine_router", refine_router_node)
    graph.add_node("brand_strategy", brand_strategy_node)
    graph.add_node("visual_identity", visual_identity_node)
    graph.add_node("consistency_validator", consistency_validator_node)
    graph.add_node("assemble_output", assemble_output_node)
    graph.add_node("handle_error", handle_error_node)

    graph.add_edge(START, "refine_router")
    graph.add_conditional_edges(
        "refine_router",
        route_start,
        {"brand_strategy": "brand_strategy", "visual_identity": "visual_identity"},
    )
    graph.add_conditional_edges(
        "brand_strategy",
        route_after_strategy,
        {
            "visual_identity": "visual_identity",
            "consistency_validator": "consistency_validator",
            "handle_error": "handle_error",
        },
    )
    graph.add_conditional_edges(
        "visual_identity",
        route_on_error("consistency_validator"),
        {"consistency_validator": "consistency_validator", "handle_error": "handle_error"},
    )
    graph.add_conditional_edges(
        "consistency_validator",
        route_on_error("assemble_output"),
        {"assemble_output": "assemble_output", "handle_error": "handle_error"},
    )
    graph.add_edge("assemble_output", END)
    graph.add_edge("handle_error", END)

    return graph.compile()
