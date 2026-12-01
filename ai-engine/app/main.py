"""FastAPI application entrypoint for BrandSynth AI Engine."""

from fastapi import FastAPI

from app.api.routes.health import router as health_router
from app.config.settings import Settings, get_settings
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging
from app.core.middleware import RequestIdMiddleware
from app.services.llm.base import LLMProviderAdapter
from app.services.llm.local_adapter import create_llm_adapter


def create_app(
    settings: Settings | None = None,
    llm_adapter: LLMProviderAdapter | None = None,
) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    resolved_settings = settings or get_settings()
    configure_logging(resolved_settings.log_level)

    resolved_adapter = llm_adapter or create_llm_adapter(resolved_settings)

    application = FastAPI(
        title="BrandSynth AI Engine",
        description="Multi-agent brand identity generation service",
        version=resolved_settings.app_version,
    )
    application.state.settings = resolved_settings
    application.state.llm_adapter = resolved_adapter

    application.add_middleware(RequestIdMiddleware)
    register_exception_handlers(application)

    application.include_router(health_router)

    return application


app = create_app()
