"""Shared base agent lifecycle: prompt building, adapter invocation, validation, and tracing."""

import json
import time
from abc import ABC, abstractmethod

from pydantic import BaseModel, ValidationError

from app.core.errors import (
    AIOutputInvalidError,
    ProviderTimeoutError,
    ProviderUnavailableError,
)
from app.schemas.common import NodeTrace
from app.services.llm.base import (
    LLMMessage,
    LLMProviderAdapter,
    LLMRequestConfig,
    ProviderConfigError,
    ProviderOutputValidationError,
)
from app.services.llm.base import (
    ProviderTimeoutError as AdapterTimeoutError,
)
from app.services.llm.base import (
    ProviderUnavailableError as AdapterUnavailableError,
)


class AgentExecutionResult[OutputT: BaseModel](BaseModel):
    """Bundle of validated agent output and execution trace metadata."""

    output: OutputT
    trace: NodeTrace


class BaseBrandAgent[InputT: BaseModel, OutputT: BaseModel](ABC):
    """Base class for all bounded BrandSynth AI workflow agents."""

    node_name: str
    input_schema: type[InputT]
    output_schema: type[OutputT]
    prompt_version: str = "v1"

    def __init__(
        self,
        llm_adapter: LLMProviderAdapter,
        request_config: LLMRequestConfig | None = None,
        prompt_version: str = "v1",
    ) -> None:
        self.llm_adapter = llm_adapter
        self.request_config = request_config or LLMRequestConfig()
        self.prompt_version = prompt_version

    @abstractmethod
    def system_instruction(self) -> str:
        """Return the system prompt defining this agent's role and guardrails."""

    def build_messages(self, validated_input: InputT) -> list[LLMMessage]:
        """Construct vendor-agnostic prompt messages embedding validated JSON input."""
        context_json = json.dumps(validated_input.model_dump(mode="json"), indent=2)
        schema_name = self.output_schema.__name__
        user_content = (
            f"Produce a strictly valid {schema_name} JSON payload grounded in the context below.\n"
            f"```json\n{context_json}\n```"
        )
        return [
            LLMMessage(role="system", content=self.system_instruction()),
            LLMMessage(role="user", content=user_content),
        ]

    async def run(self, raw_input: InputT | dict) -> AgentExecutionResult[OutputT]:
        """Validate input, call LLM adapter, validate output, and capture NodeTrace."""
        started = time.perf_counter()
        validated_input = (
            raw_input
            if isinstance(raw_input, self.input_schema)
            else self.input_schema.model_validate(raw_input)
        )
        messages = self.build_messages(validated_input)

        try:
            result = await self.llm_adapter.generate_structured(
                messages=messages,
                output_schema=self.output_schema,
                config=self.request_config,
            )
            validated_output = (
                result.data
                if isinstance(result.data, self.output_schema)
                else self.output_schema.model_validate(result.data)
            )
        except AdapterTimeoutError as exc:
            raise ProviderTimeoutError(str(exc)) from exc
        except (ProviderConfigError, AdapterUnavailableError) as exc:
            raise ProviderUnavailableError(str(exc)) from exc
        except (ProviderOutputValidationError, ValidationError) as exc:
            raise AIOutputInvalidError(
                f"{self.node_name} output failed schema validation."
            ) from exc

        duration_ms = max(1, int((time.perf_counter() - started) * 1000))
        trace = NodeTrace(
            node=self.node_name,
            duration_ms=duration_ms,
            model=result.model,
            prompt_version=self.prompt_version,
            status="success",
            token_usage=result.usage,
        )
        return AgentExecutionResult(output=validated_output, trace=trace)
