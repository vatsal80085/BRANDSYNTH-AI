"""FastAPI application entrypoint for BrandSynth AI Engine."""

from fastapi import FastAPI

from app.api.routes.generate import router as generate_router
from app.api.routes.health import router as health_router
from app.api.routes.refine import router as refine_router
from app.api.routes.runs import router as runs_router
from app.config.settings import Settings, get_settings
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging
from app.core.middleware import RequestIdMiddleware
from app.services.llm.base import LLMProviderAdapter
from app.services.llm.factory import create_llm_adapter
from app.workflows.orchestrator import BrandWorkflowOrchestrator


def create_app(
    settings: Settings | None = None,
    llm_adapter: LLMProviderAdapter | None = None,
) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    resolved_settings = settings or get_settings()
    configure_logging(resolved_settings.log_level)

    resolved_adapter = llm_adapter or create_llm_adapter(resolved_settings)
    orchestrator = BrandWorkflowOrchestrator(
        settings=resolved_settings,
        llm_adapter=resolved_adapter,
    )

    application = FastAPI(
        title="BrandSynth AI Engine",
        description="Multi-agent brand identity generation and targeted refinement service",
        version=resolved_settings.app_version,
    )
    application.state.settings = resolved_settings
    application.state.llm_adapter = resolved_adapter
    application.state.orchestrator = orchestrator

    application.add_middleware(RequestIdMiddleware)
    register_exception_handlers(application)

    application.include_router(health_router)
    application.include_router(generate_router)
    application.include_router(refine_router)
    application.include_router(runs_router)

    return application


app = create_app()
