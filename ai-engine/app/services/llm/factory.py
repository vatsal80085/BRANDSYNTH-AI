"""Factory selecting the configured Model-Provider Adapter."""

from app.config.settings import Settings
from app.services.llm.base import LLMProviderAdapter, ProviderConfigError
from app.services.llm.http_adapters import GeminiAdapter, OpenAICompatibleAdapter
from app.services.llm.local_adapter import LocalSynthesisAdapter


def create_llm_adapter(settings: Settings) -> LLMProviderAdapter:
    """Instantiate the configured LLMProviderAdapter from environment settings."""
    provider = settings.llm_provider.lower().strip()

    if provider in ("", "local", "mock"):
        return LocalSynthesisAdapter(model_name=settings.llm_model)

    if provider in ("openai", "openai_compatible", "groq", "openrouter"):
        default_urls = {
            "openai": "https://api.openai.com/v1",
            "openai_compatible": "https://api.openai.com/v1",
            "groq": "https://api.groq.com/openai/v1",
            "openrouter": "https://openrouter.ai/api/v1",
        }
        return OpenAICompatibleAdapter(
            api_key=settings.llm_api_key,
            model=settings.llm_model,
            base_url=settings.llm_base_url or default_urls[provider],
            provider_name=provider,
        )

    if provider == "gemini":
        return GeminiAdapter(
            api_key=settings.llm_api_key,
            model=settings.llm_model,
            base_url=settings.llm_base_url
            or "https://generativelanguage.googleapis.com/v1beta",
        )

    raise ProviderConfigError(
        f"Unsupported LLM_PROVIDER '{settings.llm_provider}'. "
        "Expected one of: local, openai, openai_compatible, groq, openrouter, gemini."
    )
