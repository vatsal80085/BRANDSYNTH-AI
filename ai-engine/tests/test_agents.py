"""Unit tests for Discovery, Brand Strategy, and Visual Identity agents."""

import re

import pytest

from app.agents.discovery import BrandDiscoveryAgent
from app.agents.strategy import BrandStrategyAgent
from app.agents.visual_identity import VisualIdentityAgent
from app.core.errors import AIOutputInvalidError, ProviderTimeoutError
from app.schemas.agents import (
    BrandStrategyInput,
    DiscoveryInput,
    VisualIdentityInput,
)
from app.schemas.brief import BusinessBriefInput
from app.services.llm.base import (
    LLMGenerationResult,
    LLMMessage,
    LLMRequestConfig,
)
from app.services.llm.base import (
    ProviderTimeoutError as AdapterTimeoutError,
)
from app.services.llm.local_adapter import LocalSynthesisAdapter

HEX_PATTERN = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")


@pytest.mark.asyncio
async def test_agents_produce_validated_outputs_for_millet_snack_brief() -> None:
    adapter = LocalSynthesisAdapter()
    brief = BusinessBriefInput(
        industry="Food and Beverage",
        product_description="Plant-based millet protein snacks for busy weekdays",
        target_audience="Urban professionals in India",
        geography="India",
        brand_attributes=["energetic", "trustworthy", "accessible"],
    )

    discovery_res = await BrandDiscoveryAgent(adapter).run(DiscoveryInput(brief=brief))
    assert discovery_res.trace.status == "success"
    assert discovery_res.trace.node == "discovery"
    assert discovery_res.output.business_profile.category == "Food and Beverage"
    assert "Urban professionals in India" in discovery_res.output.audience_profile.primary_segment
    assert len(discovery_res.output.assumptions) >= 1

    strategy_res = await BrandStrategyAgent(adapter).run(
        BrandStrategyInput(
            business_profile=discovery_res.output.business_profile,
            audience_profile=discovery_res.output.audience_profile,
            brand_attributes=brief.brand_attributes,
        )
    )
    assert strategy_res.trace.status == "success"
    assert len(strategy_res.output.brand_name_options) >= 2
    assert "India" in strategy_res.output.positioning.statement
    assert len(strategy_res.output.taglines) >= 2

    visual_res = await VisualIdentityAgent(adapter).run(
        VisualIdentityInput(
            business_profile=discovery_res.output.business_profile,
            brand_strategy=strategy_res.output,
            design_constraints=brief.design_constraints,
        )
    )
    assert visual_res.trace.status == "success"
    assert len(visual_res.output.palette) >= 3
    for swatch in visual_res.output.palette:
        assert HEX_PATTERN.match(swatch.hex)
    assert len(visual_res.output.typography) >= 2
    assert len(visual_res.output.logo_concepts) >= 1


@pytest.mark.asyncio
async def test_agent_maps_adapter_timeout_to_provider_timeout_error() -> None:
    class TimeoutAdapter:
        provider_name = "mock-timeout"

        def is_configured(self) -> bool:
            return True

        async def generate_structured(
            self,
            messages: list[LLMMessage],
            output_schema: type,
            config: LLMRequestConfig | None = None,
        ) -> LLMGenerationResult:
            raise AdapterTimeoutError("Simulated timeout")

    brief = BusinessBriefInput(
        industry="FinTech",
        product_description="Automated GST reconciliation software for small retailers",
        target_audience="Small retail owners",
        geography="India",
    )

    with pytest.raises(ProviderTimeoutError):
        await BrandDiscoveryAgent(TimeoutAdapter()).run(DiscoveryInput(brief=brief))


@pytest.mark.asyncio
async def test_agent_maps_invalid_structured_output_to_ai_output_invalid() -> None:
    class InvalidOutputAdapter:
        provider_name = "mock-invalid"

        def is_configured(self) -> bool:
            return True

        async def generate_structured(
            self,
            messages: list[LLMMessage],
            output_schema: type,
            config: LLMRequestConfig | None = None,
        ) -> LLMGenerationResult:
            return LLMGenerationResult.model_construct(
                data={"unexpected": "shape"},
                provider="mock-invalid",
                model="mock-v1",
                usage=None,
                latency_ms=1,
            )

    brief = BusinessBriefInput(
        industry="FinTech",
        product_description="Automated GST reconciliation software for small retailers",
        target_audience="Small retail owners",
        geography="India",
    )

    with pytest.raises(AIOutputInvalidError):
        await BrandDiscoveryAgent(InvalidOutputAdapter()).run(DiscoveryInput(brief=brief))
