"""Unit tests for individual agents, WCAG post-processing, schema retries, and HTTP adapters."""

import json

import httpx
import pytest

from app.agents.consistency_validator import ConsistencyValidatorAgent
from app.agents.discovery import BrandDiscoveryAgent
from app.agents.market_research import MarketResearchAgent
from app.agents.strategy import BrandStrategyAgent
from app.agents.visual_identity import VisualIdentityAgent
from app.core.errors import AIOutputInvalidError
from app.schemas.agents import (
    BrandColourSwatch,
    BrandStrategyInput,
    ConsistencyValidatorInput,
    DiscoveryInput,
    DiscoveryOutput,
    LogoConceptDirection,
    MarketResearchInput,
    TypographyPairingItem,
    TypographyPairingSet,
    VisualIdentityInput,
    VisualIdentityOutput,
)
from app.schemas.brief import BusinessBriefInput
from app.services.llm.base import (
    LLMGenerationResult,
    LLMMessage,
    LLMRequestConfig,
    ProviderOutputValidationError,
)
from app.services.llm.http_adapters import GeminiAdapter, OpenAICompatibleAdapter
from app.services.llm.local_adapter import LocalSynthesisAdapter
from app.tools.accessibility import contrast_ratio


def _sample_brief() -> BusinessBriefInput:
    return BusinessBriefInput.model_validate(
        {
            "businessName": "Chai & Chapters",
            "description": "A cosy bookstore-café that serves specialty chai and hosts weekly reading circles and open-mic nights.",
            "industry": "Food, beverage and retail",
            "targetAudience": "College students, young professionals and book lovers aged 18 to 35",
            "tonePreferences": ["warm", "playful"],
            "valuesKeywords": ["community", "curiosity", "slow living"],
            "knownCompetitors": ["Third Wave Coffee", "Bahrisons Booksellers"],
            "colourPreferences": ["earthy tones"],
            "colourAvoid": ["neon pink"],
            "practicalConstraints": ["Must look good on small chai cups and on Instagram posts"],
        }
    )


@pytest.mark.asyncio
async def test_all_five_agents_execute_and_enforce_wcag() -> None:
    adapter = LocalSynthesisAdapter()
    brief = _sample_brief()

    disc_res = await BrandDiscoveryAgent(adapter).run(DiscoveryInput(brief=brief))
    assert disc_res.log.status == "success"
    assert len(disc_res.output.brand_values) >= 3

    res_res = await MarketResearchAgent(adapter).run(
        MarketResearchInput(brief=brief, discovery=disc_res.output)
    )
    assert res_res.output.available is True
    assert len(res_res.output.competitors) == 2

    strat_res = await BrandStrategyAgent(adapter).run(
        BrandStrategyInput(
            brief=brief,
            discovery=disc_res.output,
            market_research=res_res.output,
        )
    )
    assert 3 <= len(strat_res.output.taglines) <= 5

    vis_res = await VisualIdentityAgent(adapter).run(
        VisualIdentityInput(
            brief=brief,
            discovery=disc_res.output,
            strategy=strat_res.output,
        )
    )
    neutral = next(s for s in vis_res.output.palette if s.role == "neutral")
    for swatch in vis_res.output.palette:
        if swatch.role in {"primary", "secondary"}:
            assert contrast_ratio(swatch.hex, neutral.hex) >= 4.5

    report, val_log, _ = await ConsistencyValidatorAgent(adapter).validate_brand(
        ConsistencyValidatorInput(
            brief=brief,
            discovery=disc_res.output,
            market_research=res_res.output,
            strategy=strat_res.output,
            visual_identity=vis_res.output,
        )
    )
    assert val_log.status == "success"
    assert report.overall_status == "pass"
    assert report.validation_score >= 85


@pytest.mark.asyncio
async def test_visual_identity_post_process_fixes_low_contrast_primary() -> None:
    class LowContrastAdapter:
        provider_name = "mock"

        def is_configured(self) -> bool:
            return True

        async def generate_structured(self, messages, output_schema, config=None):
            return LLMGenerationResult(
                data=VisualIdentityOutput(
                    palette=[
                        BrandColourSwatch(role="primary", name="Pale Sky", hex="#D8E2EC", usage="Primary ink"),
                        BrandColourSwatch(role="secondary", name="Charcoal", hex="#1F2933", usage="Secondary headings"),
                        BrandColourSwatch(role="neutral", name="Pure White", hex="#FFFFFF", usage="Page surface"),
                    ],
                    colour_rationale="Light airy palette for modern readers.",
                    typography=TypographyPairingSet(
                        heading=TypographyPairingItem(
                            role="heading",
                            font_family="Playfair Display",
                            category="serif",
                            fallbacks=["Georgia"],
                            usage_rationale="Editorial warmth",
                        ),
                        body=TypographyPairingItem(
                            role="body",
                            font_family="Inter",
                            category="sans-serif",
                            fallbacks=["sans-serif"],
                            usage_rationale="Readable body",
                        ),
                    ),
                    logo_concept=LogoConceptDirection(
                        logo_style="Emblem",
                        symbol_idea="Minimal tea leaf and open page",
                        wordmark_treatment="Serif wordmark",
                    ),
                    imagery_style="Soft sunlit cafe scenes with wooden tables.",
                    ui_style_guidelines=["Keep text accessible."],
                ),
                provider="mock",
                model="mock-v1",
            )

    brief = _sample_brief()
    local = LocalSynthesisAdapter()
    disc = (await BrandDiscoveryAgent(local).run(DiscoveryInput(brief=brief))).output
    strat = (
        await BrandStrategyAgent(local).run(
            BrandStrategyInput(brief=brief, discovery=disc)
        )
    ).output

    res = await VisualIdentityAgent(LowContrastAdapter()).run(
        VisualIdentityInput(brief=brief, discovery=disc, strategy=strat)
    )
    primary = next(s for s in res.output.palette if s.role == "primary")
    assert contrast_ratio(primary.hex, "#FFFFFF") >= 4.5


@pytest.mark.asyncio
async def test_base_agent_bounded_schema_retry() -> None:
    local = LocalSynthesisAdapter()
    brief = _sample_brief()

    class FlakyAdapter:
        provider_name = "flaky"

        def __init__(self, fail_times: int) -> None:
            self.calls = 0
            self.fail_times = fail_times

        def is_configured(self) -> bool:
            return True

        async def generate_structured(self, messages, output_schema, config=None):
            self.calls += 1
            if self.calls <= self.fail_times:
                raise ProviderOutputValidationError("Simulated malformed JSON")
            return await local.generate_structured(messages, output_schema, config)

    # 1 failure -> 1 retry succeeds
    flaky_once = FlakyAdapter(fail_times=1)
    res = await BrandDiscoveryAgent(flaky_once, max_schema_retries=1).run(
        DiscoveryInput(brief=brief)
    )
    assert flaky_once.calls == 2
    assert isinstance(res.output, DiscoveryOutput)

    # 2 failures -> exhausts max_schema_retries=1 and raises AIOutputInvalidError
    flaky_twice = FlakyAdapter(fail_times=2)
    with pytest.raises(AIOutputInvalidError):
        await BrandDiscoveryAgent(flaky_twice, max_schema_retries=1).run(
            DiscoveryInput(brief=brief)
        )


@pytest.mark.asyncio
async def test_http_adapters_parse_structured_json_with_mock_transport(monkeypatch) -> None:
    local = LocalSynthesisAdapter()
    brief = _sample_brief()
    disc = (await BrandDiscoveryAgent(local).run(DiscoveryInput(brief=brief))).output
    payload_json = disc.model_dump_json(by_alias=True)

    def openai_handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["Authorization"] == "Bearer test-key"
        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": f"```json\n{payload_json}\n```"}}],
                "usage": {"prompt_tokens": 10, "completion_tokens": 20, "total_tokens": 30},
            },
        )

    def gemini_handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["x-goog-api-key"] == "gem-key"
        return httpx.Response(
            200,
            json={
                "candidates": [{"content": {"parts": [{"text": payload_json}]}}],
                "usageMetadata": {
                    "promptTokenCount": 12,
                    "candidatesTokenCount": 18,
                    "totalTokenCount": 30,
                },
            },
        )

    orig_client = httpx.AsyncClient

    def make_openai_client(*args, **kwargs):
        return orig_client(transport=httpx.MockTransport(openai_handler))

    monkeypatch.setattr(httpx, "AsyncClient", make_openai_client)
    oa = OpenAICompatibleAdapter(api_key="test-key", model="gpt-4o-mini")
    oa_res = await oa.generate_structured(
        [LLMMessage(role="user", content="Generate")],
        DiscoveryOutput,
        LLMRequestConfig(),
    )
    assert oa_res.data.business_summary == disc.business_summary
    assert oa_res.usage is not None and oa_res.usage.total_tokens == 30

    def make_gemini_client(*args, **kwargs):
        return orig_client(transport=httpx.MockTransport(gemini_handler))

    monkeypatch.setattr(httpx, "AsyncClient", make_gemini_client)
    gem = GeminiAdapter(api_key="gem-key", model="gemini-2.5-flash")
    gem_res = await gem.generate_structured(
        [LLMMessage(role="user", content="Generate")],
        DiscoveryOutput,
        LLMRequestConfig(),
    )
    assert json.loads(gem_res.data.model_dump_json(by_alias=True)) == json.loads(payload_json)
