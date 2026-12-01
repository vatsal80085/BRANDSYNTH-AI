"""Workflow orchestrator bridging FastAPI requests and the compiled LangGraph."""

import time
from typing import Any

from app.config.settings import Settings
from app.core.errors import (
    AIOutputInvalidError,
    BriefValidationError,
    GenerationFailedError,
    ProviderTimeoutError,
    ProviderUnavailableError,
)
from app.schemas.api import (
    BrandProfilePayload,
    ExecutionMetadata,
    GenerateRequest,
    GenerateResponse,
    ValidationResponse,
)
from app.schemas.common import NodeTrace
from app.services.llm.base import LLMProviderAdapter, LLMRequestConfig
from app.workflows.graph import build_brand_graph
from app.workflows.state import BrandState, build_initial_state

_CODE_TO_EXCEPTION = {
    "VALIDATION_ERROR": BriefValidationError,
    "AI_SERVICE_UNAVAILABLE": ProviderUnavailableError,
    "AI_SERVICE_TIMEOUT": ProviderTimeoutError,
    "AI_OUTPUT_INVALID": AIOutputInvalidError,
    "GENERATION_FAILED": GenerationFailedError,
}


class BrandWorkflowOrchestrator:
    """Executes brand generation runs through LangGraph and returns typed API responses."""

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

    async def generate(self, payload: GenerateRequest, request_id: str) -> GenerateResponse:
        """Invoke the compiled LangGraph workflow and return a validated GenerateResponse."""
        started = time.perf_counter()
        initial_state = build_initial_state(
            run_id=payload.run_id,
            request_id=request_id,
            brief=payload.brief,
            options=payload.options,
        )

        final_state: BrandState = await self._graph.ainvoke(initial_state)
        errors = final_state.get("errors") or []
        if final_state.get("status") == "failed" or errors:
            first_error: dict[str, Any] = errors[0] if errors else {}
            code = str(first_error.get("code", "GENERATION_FAILED"))
            message = str(first_error.get("message", "Brand generation workflow failed."))
            exc_cls = _CODE_TO_EXCEPTION.get(code, GenerationFailedError)
            raise exc_cls(message)

        duration_ms = max(1, int((time.perf_counter() - started) * 1000))
        traces = [NodeTrace.model_validate(t) for t in final_state.get("node_traces", [])]
        model_used = next((t.model for t in traces if t.model), self.settings.llm_model)

        brand_profile = BrandProfilePayload(
            business_profile=final_state.get("business_profile", {}),
            audience_profile=final_state.get("audience_profile", {}),
            assumptions=final_state.get("assumptions", []),
            clarifying_questions=final_state.get("clarifying_questions", []),
            market_insights=final_state.get("market_insights", {}),
            strategy=final_state.get("brand_strategy", {}),
            visual_identity=final_state.get("visual_identity", {}),
        )

        validation_raw = final_state.get("validation", {})
        validation = ValidationResponse(
            passed=bool(validation_raw.get("passed", True)),
            issues=list(validation_raw.get("issues", [])),
            note=validation_raw.get("note"),
        )

        execution = ExecutionMetadata(
            model=model_used,
            prompt_version=self.settings.prompt_version,
            duration_ms=duration_ms,
            node_traces=traces,
        )

        return GenerateResponse(
            run_id=payload.run_id,
            status="completed",
            brand_profile=brand_profile,
            validation=validation,
            execution=execution,
        )
