"""Shared base agent lifecycle: prompt building, bounded retry, validation, and logging."""

import json
import time
from abc import ABC, abstractmethod
from datetime import UTC, datetime

from pydantic import BaseModel, ValidationError

from app.core.errors import (
    AIOutputInvalidError,
    ProviderTimeoutError,
    ProviderUnavailableError,
)
from app.schemas.common import ExecutionLogEntry
from app.services.llm.base import (
    LLMMessage,
    LLMProviderAdapter,
    LLMRequestConfig,
    ProviderConfigError,
    ProviderOutputValidationError,
    ProviderRateLimitError,
)
from app.services.llm.base import (
    ProviderTimeoutError as AdapterTimeoutError,
)
from app.services.llm.base import (
    ProviderUnavailableError as AdapterUnavailableError,
)


class AgentExecutionResult[OutputT: BaseModel](BaseModel):
    """Bundle of validated agent output and execution log metadata."""

    output: OutputT
    log: ExecutionLogEntry


class BaseBrandAgent[InputT: BaseModel, OutputT: BaseModel](ABC):
    """Base class for bounded BrandSynth AI workflow agents."""

    node_name: str
    input_schema: type[InputT]
    output_schema: type[OutputT]

    def __init__(
        self,
        llm_adapter: LLMProviderAdapter,
        request_config: LLMRequestConfig | None = None,
        prompt_version: str = "v1",
        max_schema_retries: int = 1,
    ) -> None:
        self.llm_adapter = llm_adapter
        self.request_config = request_config or LLMRequestConfig()
        self.prompt_version = prompt_version
        self.max_schema_retries = max(0, max_schema_retries)

    @abstractmethod
    def system_instruction(self) -> str:
        """Return the system prompt defining this agent's role and guardrails."""

    def build_messages(self, validated_input: InputT) -> list[LLMMessage]:
        """Construct vendor-agnostic prompt messages embedding validated JSON input."""
        context_json = json.dumps(
            validated_input.model_dump(mode="json", by_alias=True),
            indent=2,
        )
        schema_name = self.output_schema.__name__
        user_content = (
            f"Produce a strictly valid {schema_name} JSON payload grounded in the context below.\n"
            f"```json\n{context_json}\n```"
        )
        return [
            LLMMessage(role="system", content=self.system_instruction()),
            LLMMessage(role="user", content=user_content),
        ]

    def post_process(self, output: OutputT, validated_input: InputT) -> OutputT:
        """Optional deterministic post-processing hook applied after schema validation."""
        return output

    async def run(
        self,
        raw_input: InputT | dict,
        attempt: int = 1,
    ) -> AgentExecutionResult[OutputT]:
        """Validate input, call LLM adapter with bounded schema retry, and capture log."""
        started_at = datetime.now(UTC)
        started = time.perf_counter()

        validated_input = (
            raw_input
            if isinstance(raw_input, self.input_schema)
            else self.input_schema.model_validate(raw_input)
        )
        messages = self.build_messages(validated_input)

        last_validation_exc: Exception | None = None
        result = None
        validated_output: OutputT | None = None

        for schema_attempt in range(self.max_schema_retries + 1):
            try:
                attempt_messages = list(messages)
                if schema_attempt > 0 and last_validation_exc is not None:
                    attempt_messages.append(
                        LLMMessage(
                            role="user",
                            content=(
                                f"Your previous response failed schema validation ({last_validation_exc}). "
                                f"Return ONLY valid JSON matching {self.output_schema.__name__}."
                            ),
                        )
                    )
                result = await self.llm_adapter.generate_structured(
                    messages=attempt_messages,
                    output_schema=self.output_schema,
                    config=self.request_config,
                )
                parsed = (
                    result.data
                    if isinstance(result.data, self.output_schema)
                    else self.output_schema.model_validate(result.data)
                )
                validated_output = self.post_process(parsed, validated_input)
                break
            except AdapterTimeoutError as exc:
                raise ProviderTimeoutError(str(exc)) from exc
            except (ProviderConfigError, AdapterUnavailableError, ProviderRateLimitError) as exc:
                raise ProviderUnavailableError(str(exc)) from exc
            except (ProviderOutputValidationError, ValidationError) as exc:
                last_validation_exc = exc

        if validated_output is None or result is None:
            raise AIOutputInvalidError(
                f"{self.node_name} output failed schema validation after "
                f"{self.max_schema_retries + 1} attempt(s)."
            ) from last_validation_exc

        duration_ms = max(1, int((time.perf_counter() - started) * 1000))
        log_entry = ExecutionLogEntry(
            node=self.node_name,
            started_at=started_at,
            duration_ms=duration_ms,
            status="success",
            attempt=attempt,
            model=result.model,
            prompt_version=self.prompt_version,
            token_usage=result.usage,
        )
        return AgentExecutionResult(output=validated_output, log=log_entry)
