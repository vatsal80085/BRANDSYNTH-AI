"""Liveness and dependency health endpoint."""

from datetime import UTC, datetime

from fastapi import APIRouter, Request

from app.schemas.api import HealthDependencies, HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def get_health(request: Request) -> HealthResponse:
    """Return service liveness and LLM adapter configuration status."""
    settings = request.app.state.settings
    llm_adapter = request.app.state.llm_adapter

    provider_status = (
        "configured"
        if llm_adapter.provider_name != "local" and llm_adapter.is_configured()
        else "local_fallback"
    )
    overall_status = "healthy" if llm_adapter.is_configured() else "degraded"

    return HealthResponse(
        status=overall_status,
        service=settings.app_name,
        version=settings.app_version,
        timestamp=datetime.now(UTC),
        dependencies=HealthDependencies(llm_provider=provider_status),
    )
