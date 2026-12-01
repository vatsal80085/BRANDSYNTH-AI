"""Health check endpoint router."""

from datetime import UTC, datetime

from fastapi import APIRouter, Request

from app.schemas.api import HealthDependencies, HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(request: Request) -> HealthResponse:
    """Report AI Engine service health and LLM adapter readiness."""
    settings = request.app.state.settings
    adapter = request.app.state.llm_adapter
    provider_status = (
        "configured"
        if settings.llm_provider != "local" and adapter.is_configured()
        else "local_fallback"
    )
    return HealthResponse(
        status="healthy",
        service=settings.app_name,
        version=settings.app_version,
        timestamp=datetime.now(UTC),
        dependencies=HealthDependencies(llm_provider=provider_status),
    )
