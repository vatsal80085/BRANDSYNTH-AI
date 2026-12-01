"""End-to-end tests for LangGraph workflow and FastAPI /internal/v1/generate."""

import re

import pytest
from fastapi.testclient import TestClient

from app.config.settings import Settings
from app.main import create_app
from app.services.llm.base import (
    LLMGenerationResult,
    LLMMessage,
    LLMRequestConfig,
)
from app.services.llm.base import (
    ProviderTimeoutError as AdapterTimeoutError,
)
from app.services.llm.local_adapter import LocalSynthesisAdapter
from app.workflows.graph import build_brand_graph
from app.workflows.state import build_initial_state

HEX_PATTERN = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")

SAMPLE_BRIEFS = [
    pytest.param(
        {
            "runId": "run-millet-001",
            "brief": {
                "industry": "Food and Beverage",
                "productDescription": "A plant-based snack startup selling millet-based protein snacks",
                "targetAudience": "Urban professionals in India",
                "geography": "India",
                "brandAttributes": ["energetic", "trustworthy", "accessible"],
            },
            "options": {"enableResearch": False, "maxRefinementAttempts": 2},
        },
        id="millet-snacks-india",
    ),
    pytest.param(
        {
            "runId": "run-fintech-002",
            "brief": {
                "businessName": "LedgerPulse",
                "industry": "FinTech SaaS",
                "productDescription": "Automated invoice reconciliation and cash-flow forecasting for SMB finance teams",
                "targetAudience": "Finance controllers at growing SMEs",
                "geography": "Southeast Asia",
                "goals": ["Enterprise credibility", "Developer-friendly brand"],
                "constraints": ["Avoid playful cartoon visuals"],
                "brandAttributes": ["reliable", "transparent", "sharp"],
                "designConstraints": ["High-contrast dark mode compatible"],
            },
            "options": {"enableResearch": False, "maxRefinementAttempts": 2},
        },
        id="fintech-saas-ledgerpulse",
    ),
    pytest.param(
        {
            "runId": "run-luxury-003",
            "brief": {
                "businessName": "Atelier Veda",
                "industry": "Luxury Fashion & Editorial",
                "productDescription": "Handwoven organic silk resort wear crafted by artisan cooperatives",
                "targetAudience": "Design-conscious global travelers",
                "geography": "Europe and India",
                "brandAttributes": ["refined", "ethical", "timeless"],
            },
        },
        id="luxury-editorial-atelier-veda",
    ),
]


@pytest.mark.parametrize("payload", SAMPLE_BRIEFS)
def test_generate_endpoint_returns_structured_json_for_sample_briefs(payload: dict) -> None:
    app = create_app(settings=Settings())
    client = TestClient(app)

    response = client.post(
        "/internal/v1/generate",
        json=payload,
        headers={"X-Request-Id": f"req-{payload['runId']}"},
    )

    assert response.status_code == 200
    assert response.headers["X-Request-Id"] == f"req-{payload['runId']}"

    body = response.json()
    assert body["runId"] == payload["runId"]
    assert body["status"] == "completed"

    brand_profile = body["brandProfile"]
    assert brand_profile["businessProfile"]["category"] == payload["brief"]["industry"]
    assert brand_profile["audienceProfile"]["primary_segment"] == payload["brief"]["targetAudience"]

    strategy = brand_profile["strategy"]
    assert len(strategy["brand_name_options"]) >= 2
    if "businessName" in payload["brief"]:
        assert strategy["brand_name_options"][0]["name"] == payload["brief"]["businessName"]
    assert strategy["mission"]
    assert strategy["tone_of_voice"]["sample_copy"]

    visual = brand_profile["visualIdentity"]
    assert len(visual["palette"]) >= 3
    for swatch in visual["palette"]:
        assert HEX_PATTERN.match(swatch["hex"])
    assert len(visual["typography"]) >= 2
    assert len(visual["logo_concepts"]) >= 1

    execution = body["execution"]
    assert execution["model"] == "local-deterministic-v1"
    assert execution["promptVersion"] == "v1"
    assert execution["durationMs"] >= 1
    assert [t["node"] for t in execution["nodeTraces"]] == [
        "validate_brief",
        "discovery",
        "brand_strategy",
        "visual_identity",
        "assemble_output",
    ]


def test_generate_endpoint_rejects_invalid_brief_with_error_envelope() -> None:
    app = create_app(settings=Settings())
    client = TestClient(app)

    response = client.post(
        "/internal/v1/generate",
        json={
            "runId": "run-invalid-001",
            "brief": {
                "industry": "F",
                "productDescription": "short",
                "targetAudience": "x",
                "geography": "",
            },
        },
        headers={"X-Request-Id": "req-invalid-001"},
    )

    assert response.status_code == 422
    body = response.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert body["error"]["requestId"] == "req-invalid-001"
    assert len(body["error"]["details"]) >= 1


def test_generate_endpoint_enforces_internal_api_key_when_enabled() -> None:
    settings = Settings(
        require_internal_api_key=True,
        ai_engine_api_key="test-internal-secret",
    )
    app = create_app(settings=settings)
    client = TestClient(app)

    payload = {
        "runId": "run-auth-001",
        "brief": {
            "industry": "EdTech",
            "productDescription": "Interactive coding labs for university computer science courses",
            "targetAudience": "Undergraduate engineering students",
            "geography": "India",
        },
    }

    unauthorized = client.post("/internal/v1/generate", json=payload)
    assert unauthorized.status_code == 401
    assert unauthorized.json()["error"]["code"] == "UNAUTHORIZED"

    authorized = client.post(
        "/internal/v1/generate",
        json=payload,
        headers={"X-API-Key": "test-internal-secret"},
    )
    assert authorized.status_code == 200


def test_generate_endpoint_maps_provider_timeout_to_504_error_envelope() -> None:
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
            raise AdapterTimeoutError("Upstream timed out")

    app = create_app(settings=Settings(), llm_adapter=TimeoutAdapter())
    client = TestClient(app)

    response = client.post(
        "/internal/v1/generate",
        json={
            "runId": "run-timeout-001",
            "brief": {
                "industry": "Food and Beverage",
                "productDescription": "Plant-based millet protein snacks for busy professionals",
                "targetAudience": "Urban professionals in India",
                "geography": "India",
            },
        },
        headers={"X-Request-Id": "req-timeout-001"},
    )

    assert response.status_code == 504
    body = response.json()
    assert body["error"]["code"] == "AI_SERVICE_TIMEOUT"
    assert body["error"]["requestId"] == "req-timeout-001"


@pytest.mark.asyncio
async def test_langgraph_short_circuits_on_invalid_state_brief() -> None:
    graph = build_brand_graph(LocalSynthesisAdapter())
    initial_state = build_initial_state(
        run_id="run-bad-state",
        request_id="req-bad-state",
        brief={"industry": "X"},
    )

    final_state = await graph.ainvoke(initial_state)

    assert final_state["status"] == "failed"
    assert final_state["errors"][0]["node"] == "validate_brief"
    assert final_state["errors"][0]["code"] == "VALIDATION_ERROR"
    assert len(final_state["node_traces"]) == 1
