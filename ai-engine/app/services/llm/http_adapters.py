"""HTTP-based external LLM provider adapters (OpenAI-compatible and Gemini)."""

import json
import re
import time
from typing import Any

import httpx
from pydantic import BaseModel, ValidationError

from app.schemas.common import TokenUsage
from app.services.llm.base import (
    LLMGenerationResult,
    LLMMessage,
    LLMProviderAdapter,
    LLMRequestConfig,
    ProviderConfigError,
    ProviderOutputValidationError,
    ProviderRateLimitError,
    ProviderTimeoutError,
    ProviderUnavailableError,
)

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


def _parse_json_payload(raw_text: str, output_schema: type[BaseModel]) -> BaseModel:
    cleaned = _CODE_FENCE_RE.sub("", raw_text.strip())
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ProviderOutputValidationError(
            f"Provider returned non-JSON output for {output_schema.__name__}."
        ) from exc

    try:
        return output_schema.model_validate(parsed)
    except ValidationError as exc:
        raise ProviderOutputValidationError(
            f"Provider JSON failed {output_schema.__name__} validation: {exc.errors()[0].get('msg', 'invalid schema')}"
        ) from exc


def _schema_instruction(output_schema: type[BaseModel]) -> str:
    schema_json = json.dumps(output_schema.model_json_schema(), indent=2)
    return (
        f"Return ONLY a single valid JSON object conforming strictly to this JSON Schema "
        f"for {output_schema.__name__}. Do not include markdown fences or commentary.\n"
        f"{schema_json}"
    )


def _map_http_status_error(status_code: int, provider_name: str) -> Exception:
    if status_code in (401, 403):
        return ProviderConfigError(
            f"{provider_name} rejected the configured API key (HTTP {status_code})."
        )
    if status_code == 429:
        return ProviderRateLimitError(
            f"{provider_name} rate-limited the request (HTTP 429)."
        )
    return ProviderUnavailableError(
        f"{provider_name} returned upstream error status HTTP {status_code}."
    )


class OpenAICompatibleAdapter(LLMProviderAdapter):
    """Adapter for OpenAI, Groq, OpenRouter, or Ollama OpenAI-compatible endpoints."""

    def __init__(
        self,
        api_key: str | None,
        model: str,
        base_url: str = "https://api.openai.com/v1",
        provider_name: str = "openai",
    ) -> None:
        self.api_key = api_key
        self.model = model
        self.base_url = base_url.rstrip("/")
        self.provider_name = provider_name

    def is_configured(self) -> bool:
        return bool(self.api_key and self.model)

    async def generate_structured(
        self,
        messages: list[LLMMessage],
        output_schema: type[BaseModel],
        config: LLMRequestConfig | None = None,
    ) -> LLMGenerationResult[Any]:
        if not self.is_configured():
            raise ProviderConfigError(
                f"{self.provider_name} adapter requires LLM_API_KEY and LLM_MODEL."
            )

        cfg = config or LLMRequestConfig()
        model_used = cfg.model or self.model
        started = time.perf_counter()

        formatted_messages = [
            {"role": m.role, "content": m.content} for m in messages
        ] + [{"role": "system", "content": _schema_instruction(output_schema)}]

        payload = {
            "model": model_used,
            "messages": formatted_messages,
            "temperature": cfg.temperature,
            "max_tokens": cfg.max_tokens,
            "response_format": {"type": "json_object"},
        }
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        try:
            async with httpx.AsyncClient(timeout=cfg.timeout_seconds) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    json=payload,
                    headers=headers,
                )
        except httpx.TimeoutException as exc:
            raise ProviderTimeoutError(
                f"{self.provider_name} request timed out after {cfg.timeout_seconds}s."
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderUnavailableError(
                f"Failed to reach {self.provider_name} endpoint."
            ) from exc

        if response.status_code >= 400:
            raise _map_http_status_error(response.status_code, self.provider_name)

        body = response.json()
        try:
            raw_content = body["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise ProviderOutputValidationError(
                f"{self.provider_name} response lacked expected choices[0].message.content."
            ) from exc

        validated = _parse_json_payload(raw_content, output_schema)
        usage_raw = body.get("usage") or {}
        usage = TokenUsage(
            prompt_tokens=int(usage_raw.get("prompt_tokens", 0) or 0),
            completion_tokens=int(usage_raw.get("completion_tokens", 0) or 0),
            total_tokens=int(usage_raw.get("total_tokens", 0) or 0),
        )
        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
        return LLMGenerationResult(
            data=validated,
            provider=self.provider_name,
            model=model_used,
            usage=usage,
            latency_ms=latency_ms,
        )


class GeminiAdapter(LLMProviderAdapter):
    """Adapter for the Google Gemini generateContent REST API."""

    provider_name = "gemini"

    def __init__(
        self,
        api_key: str | None,
        model: str = "gemini-2.5-flash",
        base_url: str = "https://generativelanguage.googleapis.com/v1beta",
    ) -> None:
        self.api_key = api_key
        self.model = model
        self.base_url = base_url.rstrip("/")

    def is_configured(self) -> bool:
        return bool(self.api_key and self.model)

    async def generate_structured(
        self,
        messages: list[LLMMessage],
        output_schema: type[BaseModel],
        config: LLMRequestConfig | None = None,
    ) -> LLMGenerationResult[Any]:
        if not self.is_configured():
            raise ProviderConfigError("Gemini adapter requires LLM_API_KEY and LLM_MODEL.")

        cfg = config or LLMRequestConfig()
        model_used = cfg.model or self.model
        started = time.perf_counter()

        system_parts = [m.content for m in messages if m.role == "system"]
        system_parts.append(_schema_instruction(output_schema))
        user_parts = [m.content for m in messages if m.role != "system"]

        payload = {
            "systemInstruction": {"parts": [{"text": "\n\n".join(system_parts)}]},
            "contents": [{"role": "user", "parts": [{"text": "\n\n".join(user_parts)}]}],
            "generationConfig": {
                "temperature": cfg.temperature,
                "maxOutputTokens": cfg.max_tokens,
                "responseMimeType": "application/json",
            },
        }

        url = f"{self.base_url}/models/{model_used}:generateContent"
        headers = {
            "x-goog-api-key": str(self.api_key),
            "Content-Type": "application/json",
        }

        try:
            async with httpx.AsyncClient(timeout=cfg.timeout_seconds) as client:
                response = await client.post(url, json=payload, headers=headers)
        except httpx.TimeoutException as exc:
            raise ProviderTimeoutError(
                f"Gemini request timed out after {cfg.timeout_seconds}s."
            ) from exc
        except httpx.HTTPError as exc:
            raise ProviderUnavailableError("Failed to reach Gemini API endpoint.") from exc

        if response.status_code >= 400:
            raise _map_http_status_error(response.status_code, self.provider_name)

        body = response.json()
        try:
            raw_content = body["candidates"][0]["content"]["parts"][0]["text"]
        except (KeyError, IndexError, TypeError) as exc:
            raise ProviderOutputValidationError(
                "Gemini response lacked expected candidates[0].content.parts[0].text."
            ) from exc

        validated = _parse_json_payload(raw_content, output_schema)
        usage_raw = body.get("usageMetadata") or {}
        usage = TokenUsage(
            prompt_tokens=int(usage_raw.get("promptTokenCount", 0) or 0),
            completion_tokens=int(usage_raw.get("candidatesTokenCount", 0) or 0),
            total_tokens=int(usage_raw.get("totalTokenCount", 0) or 0),
        )
        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
        return LLMGenerationResult(
            data=validated,
            provider=self.provider_name,
            model=model_used,
            usage=usage,
            latency_ms=latency_ms,
        )
