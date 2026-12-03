"""Integration tests for LangGraph workflow routing, bounded retries, refinement, and FastAPI endpoints."""

from fastapi.testclient import TestClient

from app.config.settings import Settings
from app.main import create_app
from app.schemas.agents import (
    BrandColourSwatch,
    LogoConceptDirection,
    TypographyPairingItem,
    TypographyPairingSet,
    VisualIdentityOutput,
)
from app.services.llm.base import ProviderUnavailableError
from app.services.llm.local_adapter import LocalSynthesisAdapter

SAMPLE_BRIEFS = [
    {
        "businessName": "Chai & Chapters",
        "description": "A cosy bookstore-café that serves specialty chai and hosts weekly reading circles and open-mic nights.",
        "industry": "Food, beverage and retail",
        "targetAudience": "College students, young professionals and book lovers aged 18 to 35",
        "tonePreferences": ["warm", "playful"],
        "valuesKeywords": ["community", "curiosity", "slow living"],
        "knownCompetitors": ["Third Wave Coffee"],
        "colourPreferences": ["earthy tones"],
        "colourAvoid": ["neon pink"],
        "practicalConstraints": ["Must look good on small chai cups and on Instagram posts"],
    },
    {
        "businessName": "StridePulse",
        "description": "A guided running and strength-training mobile app with adaptive recovery plans for urban beginners.",
        "industry": "Health & Fitness App",
        "targetAudience": "Working professionals aged 22 to 38 building consistent fitness habits",
        "tonePreferences": ["energetic", "encouraging"],
        "valuesKeywords": ["momentum", "consistency", "clarity"],
        "knownCompetitors": ["Nike Run Club", "Strava"],
        "colourPreferences": ["teal", "indigo"],
        "colourAvoid": [],
        "practicalConstraints": ["High contrast for outdoor mobile sunlight readability"],
    },
    {
        "businessName": "Veritas Counsel",
        "description": "Boutique corporate and intellectual-property law practice advising early-stage technology founders.",
        "industry": "Legal Services",
        "targetAudience": "Startup founders and seed-stage executive teams across major metros",
        "tonePreferences": ["authoritative", "transparent"],
        "valuesKeywords": ["integrity", "precision", "trust"],
        "knownCompetitors": [],
        "colourPreferences": ["deep navy"],
        "colourAvoid": ["bright yellow"],
        "practicalConstraints": ["Must translate cleanly to formal letterheads and digital briefs"],
    },
    {
        "businessName": "LeafLoom",
        "description": "Zero-waste botanical skincare formulations packaged in refillable glass vessels for sensitive skin.",
        "industry": "Eco Skincare",
        "targetAudience": "Environmentally conscious shoppers aged 20 to 45 seeking clean routines",
        "tonePreferences": ["calm", "honest"],
        "valuesKeywords": ["sustainability", "purity", "care"],
        "knownCompetitors": ["Minimalist", "Forest Essentials"],
        "colourPreferences": ["sage green", "linen"],
        "colourAvoid": ["neon pink"],
        "practicalConstraints": ["Legible minimalist typography on small 30ml dropper labels"],
    },
    {
        # Deliberately vague brief without businessName or competitors
        "description": "An online studio helping local artisans sell handcrafted ceramics directly to home decorators.",
        "industry": "E-commerce",
        "targetAudience": "Homeowners and interior stylists looking for authentic craft pieces",
        "tonePreferences": [],
        "valuesKeywords": [],
        "knownCompetitors": [],
        "colourPreferences": [],
        "colourAvoid": [],
        "practicalConstraints": [],
    },
]


def test_generate_all_five_sample_briefs_and_run_lookup() -> None:
    app = create_app(Settings(llm_provider="local"))
    client = TestClient(app)

    for idx, brief in enumerate(SAMPLE_BRIEFS):
        run_id = f"run-sample-{idx}"
        endpoint = "/v1/generate" if idx % 2 == 0 else "/internal/v1/generate"
        resp = client.post(
            endpoint,
            json={
                "runId": run_id,
                "projectId": f"proj-{idx}",
                "brief": brief,
                "options": {"enableResearch": True, "maxRefinementAttempts": 2},
            },
        )
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert data["runId"] == run_id
        assert data["status"] in ("completed", "completed_with_warnings")
        assert data["result"]["discovery"]["businessSummary"]
        assert len(data["result"]["strategy"]["taglines"]) >= 3
        assert len(data["result"]["visualIdentity"]["palette"]) >= 3
        assert data["result"]["validation"]["overallStatus"] in ("pass", "warn")
        assert len(data["execution"]["logs"]) >= 6

        status_resp = client.get(f"/v1/runs/{run_id}")
        assert status_resp.status_code == 200
        assert status_resp.json()["runId"] == run_id
        assert status_resp.json()["currentStep"] == "assemble_output"


def test_validation_error_returns_standard_400_envelope() -> None:
    app = create_app(Settings(llm_provider="local"))
    client = TestClient(app)

    resp = client.post(
        "/v1/generate",
        headers={"X-Request-Id": "req-invalid-1"},
        json={
            "runId": "run-bad",
            "brief": {
                "description": "Too short",
                "industry": "Tech",
                "targetAudience": "Everyone in general",
            },
        },
    )
    assert resp.status_code == 400
    body = resp.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert body["error"]["requestId"] == "req-invalid-1"
    assert len(body["error"]["details"]) >= 1


def test_market_research_failure_is_non_blocking() -> None:
    local = LocalSynthesisAdapter()

    class ResearchFailingAdapter(LocalSynthesisAdapter):
        async def generate_structured(self, messages, output_schema, config=None):
            if output_schema.__name__ == "MarketResearchOutput":
                raise ProviderUnavailableError("Search upstream unavailable")
            return await local.generate_structured(messages, output_schema, config)

    app = create_app(Settings(llm_provider="local"), llm_adapter=ResearchFailingAdapter())
    client = TestClient(app)

    resp = client.post(
        "/v1/generate",
        json={"runId": "run-res-fail", "brief": SAMPLE_BRIEFS[0]},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "completed_with_warnings"
    assert data["result"]["marketResearch"]["available"] is False
    assert any(
        log["node"] == "market_research" and log["status"] == "skipped"
        for log in data["execution"]["logs"]
    )


def test_bounded_validation_retry_loop_recovers_and_stops() -> None:
    local = LocalSynthesisAdapter()

    class RetryingVisualAdapter(LocalSynthesisAdapter):
        def __init__(self) -> None:
            super().__init__()
            self.visual_calls = 0

        async def generate_structured(self, messages, output_schema, config=None):
            if output_schema is VisualIdentityOutput:
                self.visual_calls += 1
                if self.visual_calls == 1:
                    # Violates colourAvoid="neon pink" on first attempt
                    return (
                        await local.generate_structured(messages, output_schema, config)
                    ).model_copy(
                        update={
                            "data": VisualIdentityOutput(
                                palette=[
                                    BrandColourSwatch(
                                        role="primary",
                                        name="Neon Pink Flash",
                                        hex="#E11D84",
                                        usage="Primary CTA",
                                    ),
                                    BrandColourSwatch(
                                        role="secondary",
                                        name="Espresso",
                                        hex="#4A2C21",
                                        usage="Secondary",
                                    ),
                                    BrandColourSwatch(
                                        role="neutral",
                                        name="Cream",
                                        hex="#FBF7F0",
                                        usage="Background",
                                    ),
                                ],
                                colour_rationale="First draft palette.",
                                typography=TypographyPairingSet(
                                    heading=TypographyPairingItem(
                                        role="heading",
                                        font_family="Playfair Display",
                                        category="serif",
                                        fallbacks=["Georgia"],
                                        usage_rationale="Editorial headings",
                                    ),
                                    body=TypographyPairingItem(
                                        role="body",
                                        font_family="Inter",
                                        category="sans-serif",
                                        fallbacks=["sans-serif"],
                                        usage_rationale="Readable body copy",
                                    ),
                                ),
                                logo_concept=LogoConceptDirection(
                                    logo_style="Emblem",
                                    symbol_idea="Chai cup and book",
                                    wordmark_treatment="Serif wordmark",
                                ),
                                imagery_style="Warm natural bookstore photography.",
                                ui_style_guidelines=["Keep high contrast."],
                            )
                        }
                    )
            return await local.generate_structured(messages, output_schema, config)

    adapter = RetryingVisualAdapter()
    app = create_app(Settings(llm_provider="local"), llm_adapter=adapter)
    client = TestClient(app)

    resp = client.post(
        "/v1/generate",
        json={"runId": "run-retry-1", "brief": SAMPLE_BRIEFS[0]},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert adapter.visual_calls == 2
    assert data["execution"]["refinementAttempts"] == 1
    assert data["result"]["validation"]["overallStatus"] == "pass"


def test_targeted_refinement_routes_only_affected_agents() -> None:
    app = create_app(Settings(llm_provider="local"))
    client = TestClient(app)

    gen_resp = client.post(
        "/v1/generate",
        json={"runId": "run-ref-base", "brief": SAMPLE_BRIEFS[0]},
    )
    assert gen_resp.status_code == 200
    base_result = gen_resp.json()["result"]

    # 1. Refine colour_palette -> only visual_identity + consistency_validator run
    palette_refine = client.post(
        "/v1/refine",
        json={
            "runId": "run-ref-base",
            "section": "colour_palette",
            "instruction": "Make the palette calmer sage green while preserving contrast.",
            "brief": SAMPLE_BRIEFS[0],
            "currentResult": base_result,
        },
    )
    assert palette_refine.status_code == 200
    p_body = palette_refine.json()
    assert p_body["affectedAgents"] == ["visual_identity", "consistency_validator"]
    assert p_body["result"]["discovery"] == base_result["discovery"]
    assert p_body["result"]["strategy"] == base_result["strategy"]
    assert p_body["result"]["visualIdentity"]["palette"] != base_result["visualIdentity"]["palette"]

    # 2. Refine tone -> brand_strategy + visual_identity + consistency_validator run
    tone_refine = client.post(
        "/internal/v1/refine",
        json={
            "runId": "run-ref-base",
            "section": "tone",
            "instruction": "Shift voice to feel more bold and editorial.",
            "brief": SAMPLE_BRIEFS[0],
            "currentResult": base_result,
        },
    )
    assert tone_refine.status_code == 200
    t_body = tone_refine.json()
    assert t_body["affectedAgents"] == [
        "brand_strategy",
        "visual_identity",
        "consistency_validator",
    ]
    assert "Bold" in t_body["result"]["strategy"]["voiceAndToneDescriptors"]


def test_internal_api_key_enforcement_and_404_run_lookup() -> None:
    app = create_app(
        Settings(
            llm_provider="local",
            require_internal_api_key=True,
            ai_engine_api_key="super-secret-internal-key",
        )
    )
    client = TestClient(app)

    # /health stays open for liveness probes
    assert client.get("/health").status_code == 200

    # Protected route without key returns 401 UNAUTHORIZED
    unauth = client.get("/v1/runs/missing-id")
    assert unauth.status_code == 401
    assert unauth.json()["error"]["code"] == "UNAUTHORIZED"

    # Protected route with key returns 404 NOT_FOUND for unknown run
    not_found = client.get(
        "/v1/runs/missing-id",
        headers={"X-Internal-Api-Key": "super-secret-internal-key"},
    )
    assert not_found.status_code == 404
    assert not_found.json()["error"]["code"] == "NOT_FOUND"
