"""Workflow orchestrator bridging FastAPI routes and compiled LangGraph workflows."""

import asyncio
import time
from collections import OrderedDict
from datetime import UTC, datetime
from typing import Any

from app.config.settings import Settings
from app.core.errors import (
    AIOutputInvalidError,
    BriefValidationError,
    GenerationFailedError,
    NotFoundError,
    ProviderTimeoutError,
    ProviderUnavailableError,
)
from app.schemas.agents import (
    BrandStrategyOutput,
    ConsistencyValidationReport,
    DiscoveryOutput,
    MarketResearchOutput,
    VisualIdentityOutput,
)
from app.schemas.api import (
    BrandIdentityResult,
    ExecutionMetadata,
    GenerateRequest,
    GenerateResponse,
    RefineRequest,
    RefineResponse,
    RunErrorInfo,
    RunStatusResponse,
)
from app.schemas.common import ExecutionLogEntry, LangGraphStepKey, RunStepState
from app.services.llm.base import LLMProviderAdapter, LLMRequestConfig
from app.workflows.graph import build_brand_graph, build_refinement_graph
from app.workflows.state import BrandState, build_initial_state

_CODE_TO_EXCEPTION = {
    "VALIDATION_ERROR": BriefValidationError,
    "AI_SERVICE_UNAVAILABLE": ProviderUnavailableError,
    "AI_SERVICE_TIMEOUT": ProviderTimeoutError,
    "AI_OUTPUT_INVALID": AIOutputInvalidError,
    "GENERATION_FAILED": GenerationFailedError,
}

_STEP_DEFINITIONS: list[tuple[LangGraphStepKey, str, str]] = [
    (
        "validate_brief",
        "Validate Business Brief",
        "Verifying required brief constraints and normalized input schema.",
    ),
    (
        "discovery",
        "Brand Discovery",
        "Extracting business profile, audience segments, and open questions.",
    ),
    (
        "market_research",
        "Market Research",
        "Synthesizing competitor positioning and market opportunities when available.",
    ),
    (
        "brand_strategy",
        "Brand Strategy",
        "Generating positioning statement, voice & tone, pillars, and taglines.",
    ),
    (
        "visual_identity",
        "Visual Identity",
        "Creating HEX palette, typography pairings, and written logo concept brief.",
    ),
    (
        "consistency_validator",
        "Consistency Validation",
        "Auditing WCAG AA contrast, HEX validity, and brief-to-output alignment.",
    ),
]


def _build_step_states(logs: list[ExecutionLogEntry], failed_node: str | None = None) -> list[RunStepState]:
    latest_by_node: dict[str, ExecutionLogEntry] = {}
    for entry in logs:
        latest_by_node[entry.node] = entry

    steps: list[RunStepState] = []
    for key, label, description in _STEP_DEFINITIONS:
        entry = latest_by_node.get(key)
        if entry is None:
            status = "failed" if failed_node == key else "pending"
            duration = None
        elif entry.status == "success":
            status = "completed"
            duration = entry.duration_ms
        elif entry.status == "skipped":
            status = "skipped"
            duration = entry.duration_ms
        else:
            status = "failed"
            duration = entry.duration_ms
        steps.append(
            RunStepState(
                key=key,
                label=label,
                description=description,
                status=status,
                duration_ms=duration,
            )
        )
    return steps


class BrandWorkflowOrchestrator:
    """Executes brand generation & refinement runs through LangGraph with timeout & call caps."""

    def __init__(self, settings: Settings, llm_adapter: LLMProviderAdapter) -> None:
        self.settings = settings
        self.llm_adapter = llm_adapter
        request_config = LLMRequestConfig(
            model=settings.llm_model,
            timeout_seconds=settings.llm_timeout_seconds,
        )
        self._graph = build_brand_graph(
            llm_adapter=llm_adapter,
            request_config=request_config,
            prompt_version=settings.prompt_version,
        )
        self._refine_graph = build_refinement_graph(
            llm_adapter=llm_adapter,
            request_config=request_config,
            prompt_version=settings.prompt_version,
        )
        self._runs: OrderedDict[str, RunStatusResponse] = OrderedDict()
        self._max_stored_runs = 200

    def _store_run(self, snapshot: RunStatusResponse) -> None:
        self._runs[snapshot.run_id] = snapshot
        self._runs.move_to_end(snapshot.run_id)
        while len(self._runs) > self._max_stored_runs:
            self._runs.popitem(last=False)

    def get_run_status(self, run_id: str) -> RunStatusResponse:
        """Return stored run snapshot or raise NotFoundError."""
        snapshot = self._runs.get(run_id)
        if snapshot is None:
            raise NotFoundError(f"Run '{run_id}' was not found.")
        return snapshot

    async def generate(self, payload: GenerateRequest, request_id: str) -> GenerateResponse:
        """Invoke the compiled LangGraph workflow and return a validated GenerateResponse."""
        created_at = datetime.now(UTC)
        started = time.perf_counter()

        initial_state = build_initial_state(
            run_id=payload.run_id,
            project_id=payload.project_id,
            request_id=request_id,
            brief=payload.brief,
            options={
                "enable_research": payload.options.enable_research,
                "max_refinement_attempts": min(
                    payload.options.max_refinement_attempts,
                    self.settings.max_refinement_attempts,
                ),
            },
            max_model_calls=self.settings.max_model_calls_per_run,
        )

        self._store_run(
            RunStatusResponse(
                run_id=payload.run_id,
                project_id=payload.project_id,
                status="running",
                current_step="validate_brief",
                steps=_build_step_states([]),
                created_at=created_at,
                updated_at=created_at,
            )
        )

        try:
            final_state: BrandState = await asyncio.wait_for(
                self._graph.ainvoke(initial_state),
                timeout=self.settings.workflow_timeout_seconds,
            )
        except TimeoutError as exc:
            failed_at = datetime.now(UTC)
            self._store_run(
                RunStatusResponse(
                    run_id=payload.run_id,
                    project_id=payload.project_id,
                    status="failed",
                    error=RunErrorInfo(
                        code="AI_SERVICE_TIMEOUT",
                        message="Brand generation workflow exceeded the allowed time budget.",
                    ),
                    created_at=created_at,
                    updated_at=failed_at,
                )
            )
            raise ProviderTimeoutError(
                "Brand generation workflow exceeded the allowed time budget."
            ) from exc

        logs = [ExecutionLogEntry.model_validate(entry) for entry in final_state.get("logs", [])]
        errors = final_state.get("errors") or []

        if final_state.get("status") == "failed" or errors:
            first_error: dict[str, Any] = errors[0] if errors else {}
            code = str(first_error.get("code", "GENERATION_FAILED"))
            message = str(first_error.get("message", "Brand generation workflow failed."))
            failed_node = first_error.get("node")
            failed_at = datetime.now(UTC)
            self._store_run(
                RunStatusResponse(
                    run_id=payload.run_id,
                    project_id=payload.project_id,
                    status="failed",
                    current_step=failed_node,
                    steps=_build_step_states(logs, failed_node=failed_node),
                    error=RunErrorInfo(code=code, message=message, failed_step=failed_node),
                    created_at=created_at,
                    updated_at=failed_at,
                )
            )
            exc_cls = _CODE_TO_EXCEPTION.get(code, GenerationFailedError)
            raise exc_cls(message)

        duration_ms = max(1, int((time.perf_counter() - started) * 1000))
        model_used = next((entry.model for entry in logs if entry.model), self.settings.llm_model)
        steps = _build_step_states(logs)

        result = BrandIdentityResult(
            discovery=DiscoveryOutput.model_validate(final_state["discovery"]),
            market_research=(
                MarketResearchOutput.model_validate(final_state["market_research"])
                if final_state.get("market_research")
                else None
            ),
            strategy=BrandStrategyOutput.model_validate(final_state["strategy"]),
            visual_identity=VisualIdentityOutput.model_validate(final_state["visual_identity"]),
            validation=ConsistencyValidationReport.model_validate(final_state["validation"]),
        )

        run_status = (
            "completed_with_warnings"
            if final_state.get("status") == "completed_with_warnings"
            else "completed"
        )
        execution = ExecutionMetadata(
            model=model_used,
            prompt_version=self.settings.prompt_version,
            duration_ms=duration_ms,
            model_calls=int(final_state.get("model_calls", 0)),
            refinement_attempts=int(final_state.get("revision_count", 0)),
            steps=steps,
            logs=logs,
        )

        completed_at = datetime.now(UTC)
        self._store_run(
            RunStatusResponse(
                run_id=payload.run_id,
                project_id=payload.project_id,
                status=run_status,
                current_step="assemble_output",
                steps=steps,
                result=result,
                execution=execution,
                created_at=created_at,
                updated_at=completed_at,
                completed_at=completed_at,
            )
        )

        return GenerateResponse(
            run_id=payload.run_id,
            project_id=payload.project_id,
            status=run_status,
            result=result,
            execution=execution,
        )

    async def refine(self, payload: RefineRequest, request_id: str) -> RefineResponse:
        """Execute Sprint 4 targeted refinement over only affected agents + validator."""
        started = time.perf_counter()
        current = payload.current_result
        initial_state = BrandState(
            run_id=payload.run_id,
            project_id=payload.project_id,
            request_id=request_id,
            brief=payload.brief.model_dump(by_alias=True),
            discovery=current.discovery.model_dump(by_alias=True),
            market_research=(
                current.market_research.model_dump(by_alias=True)
                if current.market_research
                else None
            ),
            strategy=current.strategy.model_dump(by_alias=True),
            visual_identity=current.visual_identity.model_dump(by_alias=True),
            validation=current.validation.model_dump(by_alias=True),
            refinement_target=payload.section,
            refinement_feedback=payload.instruction.strip(),
            model_calls=0,
            max_model_calls=self.settings.max_model_calls_per_run,
            status="running",
            logs=[],
            errors=[],
        )

        try:
            final_state: BrandState = await asyncio.wait_for(
                self._refine_graph.ainvoke(initial_state),
                timeout=self.settings.workflow_timeout_seconds,
            )
        except TimeoutError as exc:
            raise ProviderTimeoutError(
                "Targeted refinement workflow exceeded the allowed time budget."
            ) from exc

        errors = final_state.get("errors") or []
        if final_state.get("status") == "failed" or errors:
            first_error: dict[str, Any] = errors[0] if errors else {}
            code = str(first_error.get("code", "GENERATION_FAILED"))
            message = str(first_error.get("message", "Refinement workflow failed."))
            exc_cls = _CODE_TO_EXCEPTION.get(code, GenerationFailedError)
            raise exc_cls(message)

        logs = [ExecutionLogEntry.model_validate(entry) for entry in final_state.get("logs", [])]
        duration_ms = max(1, int((time.perf_counter() - started) * 1000))
        model_used = next((entry.model for entry in logs if entry.model), self.settings.llm_model)

        refined_strategy = BrandStrategyOutput.model_validate(final_state["strategy"])
        refined_visual = VisualIdentityOutput.model_validate(final_state["visual_identity"])
        refined_validation = ConsistencyValidationReport.model_validate(final_state["validation"])

        full_result = BrandIdentityResult(
            discovery=current.discovery,
            market_research=current.market_research,
            strategy=refined_strategy,
            visual_identity=refined_visual,
            validation=refined_validation,
        )

        affected_agents: list[str] = []
        updated_result: dict[str, object] = {
            "validation": refined_validation.model_dump(by_alias=True)
        }
        if final_state.get("rerun_strategy"):
            affected_agents.append("brand_strategy")
            updated_result["strategy"] = refined_strategy.model_dump(by_alias=True)
        if final_state.get("rerun_visual"):
            affected_agents.append("visual_identity")
            updated_result["visualIdentity"] = refined_visual.model_dump(by_alias=True)
        affected_agents.append("consistency_validator")

        execution = ExecutionMetadata(
            model=model_used,
            prompt_version=self.settings.prompt_version,
            duration_ms=duration_ms,
            model_calls=int(final_state.get("model_calls", 0)),
            refinement_attempts=1,
            steps=_build_step_states(logs),
            logs=logs,
        )

        return RefineResponse(
            run_id=payload.run_id,
            project_id=payload.project_id,
            section=payload.section,
            status="completed",
            affected_agents=affected_agents,
            updated_result=updated_result,
            result=full_result,
            execution=execution,
        )
