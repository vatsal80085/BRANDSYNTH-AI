"""LangGraph multi-agent workflow definition for MVP brand generation."""

import time
from typing import Any, Literal

from langgraph.graph import END, START, StateGraph
from pydantic import ValidationError

from app.agents.discovery import BrandDiscoveryAgent
from app.agents.strategy import BrandStrategyAgent
from app.agents.visual_identity import VisualIdentityAgent
from app.core.errors import AIServiceError
from app.schemas.agents import (
    BrandStrategyInput,
    BusinessProfile,
    DiscoveryInput,
    VisualIdentityInput,
)
from app.schemas.brief import BusinessBriefInput
from app.schemas.common import NodeTrace
from app.services.llm.base import LLMProviderAdapter, LLMRequestConfig
from app.workflows.state import BrandState


def _failure_update(
    node_name: str,
    code: str,
    message: str,
    duration_ms: int,
) -> dict[str, Any]:
    trace = NodeTrace(
        node=node_name,
        duration_ms=max(1, duration_ms),
        status="failed",
        error=message,
    )
    return {
        "status": "failed",
        "errors": [{"node": node_name, "code": code, "message": message}],
        "node_traces": [trace.model_dump()],
    }


def build_brand_graph(
    llm_adapter: LLMProviderAdapter,
    request_config: LLMRequestConfig | None = None,
    prompt_version: str = "v1",
):
    """Compile the LangGraph workflow connecting Discovery, Strategy, and Visual Identity."""
    discovery_agent = BrandDiscoveryAgent(llm_adapter, request_config, prompt_version)
    strategy_agent = BrandStrategyAgent(llm_adapter, request_config, prompt_version)
    visual_agent = VisualIdentityAgent(llm_adapter, request_config, prompt_version)

    async def validate_brief_node(state: BrandState) -> dict[str, Any]:
        started = time.perf_counter()
        try:
            validated_brief = BusinessBriefInput.model_validate(state.get("brief", {}))
        except ValidationError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "validate_brief",
                "VALIDATION_ERROR",
                f"Brief validation failed: {exc.errors()[0].get('msg', 'Invalid brief')}",
                elapsed,
            )

        elapsed = max(1, int((time.perf_counter() - started) * 1000))
        trace = NodeTrace(
            node="validate_brief",
            duration_ms=elapsed,
            prompt_version=prompt_version,
            status="success",
        )
        return {
            "brief": validated_brief.model_dump(),
            "status": "running",
            "node_traces": [trace.model_dump()],
        }

    async def discovery_node(state: BrandState) -> dict[str, Any]:
        started = time.perf_counter()
        try:
            agent_input = DiscoveryInput(
                brief=BusinessBriefInput.model_validate(state["brief"])
            )
            result = await discovery_agent.run(agent_input)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update("discovery", exc.code, exc.message, elapsed)
        except Exception:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "discovery",
                "GENERATION_FAILED",
                "Discovery agent encountered an unexpected failure.",
                elapsed,
            )

        return {
            "business_profile": result.output.business_profile.model_dump(),
            "audience_profile": result.output.audience_profile.model_dump(),
            "assumptions": result.output.assumptions,
            "clarifying_questions": result.output.clarifying_questions,
            "node_traces": [result.trace.model_dump()],
        }

    async def brand_strategy_node(state: BrandState) -> dict[str, Any]:
        started = time.perf_counter()
        try:
            agent_input = BrandStrategyInput.model_validate(
                {
                    "business_profile": state["business_profile"],
                    "audience_profile": state["audience_profile"],
                    "brand_attributes": state.get("brief", {}).get("brand_attributes", []),
                }
            )
            result = await strategy_agent.run(agent_input)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update("brand_strategy", exc.code, exc.message, elapsed)
        except Exception:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "brand_strategy",
                "GENERATION_FAILED",
                "Brand strategy agent encountered an unexpected failure.",
                elapsed,
            )

        return {
            "brand_strategy": result.output.model_dump(),
            "node_traces": [result.trace.model_dump()],
        }

    async def visual_identity_node(state: BrandState) -> dict[str, Any]:
        started = time.perf_counter()
        try:
            agent_input = VisualIdentityInput.model_validate(
                {
                    "business_profile": BusinessProfile.model_validate(state["business_profile"]),
                    "brand_strategy": state["brand_strategy"],
                    "design_constraints": state.get("brief", {}).get("design_constraints", []),
                }
            )
            result = await visual_agent.run(agent_input)
        except AIServiceError as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update("visual_identity", exc.code, exc.message, elapsed)
        except Exception:
            elapsed = int((time.perf_counter() - started) * 1000)
            return _failure_update(
                "visual_identity",
                "GENERATION_FAILED",
                "Visual identity agent encountered an unexpected failure.",
                elapsed,
            )

        return {
            "visual_identity": result.output.model_dump(),
            "node_traces": [result.trace.model_dump()],
        }

    async def assemble_output_node(state: BrandState) -> dict[str, Any]:
        started = time.perf_counter()
        validation_summary = {
            "passed": True,
            "issues": [],
            "note": (
                "Schema validation passed for Discovery, Brand Strategy, and Visual Identity. "
                "Semantic Consistency Validator agent is scheduled for the next milestone."
            ),
        }
        elapsed = max(1, int((time.perf_counter() - started) * 1000))
        trace = NodeTrace(
            node="assemble_output",
            duration_ms=elapsed,
            prompt_version=prompt_version,
            status="success",
        )
        return {
            "validation": validation_summary,
            "status": "completed",
            "node_traces": [trace.model_dump()],
        }

    def route_on_error(next_node: str):
        def _router(state: BrandState) -> Literal["__end__"] | str:
            if state.get("status") == "failed" or state.get("errors"):
                return END
            return next_node

        return _router

    graph = StateGraph(BrandState)
    graph.add_node("validate_brief", validate_brief_node)
    graph.add_node("discovery", discovery_node)
    graph.add_node("brand_strategy", brand_strategy_node)
    graph.add_node("visual_identity", visual_identity_node)
    graph.add_node("assemble_output", assemble_output_node)

    graph.add_edge(START, "validate_brief")
    graph.add_conditional_edges(
        "validate_brief",
        route_on_error("discovery"),
        {"discovery": "discovery", END: END},
    )
    graph.add_conditional_edges(
        "discovery",
        route_on_error("brand_strategy"),
        {"brand_strategy": "brand_strategy", END: END},
    )
    graph.add_conditional_edges(
        "brand_strategy",
        route_on_error("visual_identity"),
        {"visual_identity": "visual_identity", END: END},
    )
    graph.add_conditional_edges(
        "visual_identity",
        route_on_error("assemble_output"),
        {"assemble_output": "assemble_output", END: END},
    )
    graph.add_edge("assemble_output", END)

    return graph.compile()
