# BrandSynth AI Engine

Multi-agent Python service built with **FastAPI**, **Pydantic v2**, and **LangGraph**, aligned with `frontend/src/types/brand.ts`, `backend/`, and the BrandSynth AI Project Report.

## Multi-Agent Pipeline

1. **Brief Validation (`validate_brief`)**: Normalizes and validates `BusinessBriefInput` bounds (`businessName` 2–80, `description` 30–2000, `industry` 2–60, `targetAudience` 10–500, `tonePreferences` max 5).
2. **Brand Discovery Agent (`app/agents/discovery.py`)**: Produces `DiscoveryOutput` (`businessSummary`, `coreOffering`, `audienceSegments`, `customerNeeds`, `painPoints`, `brandValues`, `brandPersonality`, `differentiators`, `assumptions`, `openQuestions`).
3. **Market Research Agent (`app/agents/market_research.py`)**: Optional, non-blocking competitor and category analysis (`MarketResearchOutput`). Continues gracefully with `available=false` if disabled or unreachable.
4. **Brand Strategy Agent (`app/agents/strategy.py`)**: Produces `BrandStrategyOutput` (`positioningStatement`, `brandPromise`, `voiceAndToneDescriptors`, `dos`, `donts`, `messagingPillars`, 3–5 `taglines`, `nameSuggestions`).
5. **Visual Identity Agent (`app/agents/visual_identity.py`)**: Produces `VisualIdentityOutput` with validated `#RRGGBB` palette swatches, deterministic WCAG AA contrast enforcement (`>= 4.5:1`), typography pairings, written logo concept direction, imagery style, and UI guidelines.
6. **Consistency Validation Agent (`app/agents/consistency_validator.py`)**: Combines authoritative deterministic checks (`completeness`, `hexColourFormat`, `wcagContrast`, `colourAvoid`, tone coverage) with semantic checks (`toneToPaletteAlignment`, `taglineToVoiceAlignment`, `audienceFit`, `internalContradictions`).
7. **LangGraph Orchestrator (`app/workflows/graph.py`, `app/workflows/orchestrator.py`)**: Connects all agents over a typed `BrandState`, enforces per-node/run timeouts and model-call caps, supports bounded correction retries, and provides Sprint 4 targeted refinement (`refine_router`).

## HTTP Endpoints

- `GET /health` — Service liveness and LLM adapter configuration status.
- `POST /v1/generate` (and `/internal/v1/generate`) — Execute full multi-agent brand generation.
- `POST /v1/refine` (and `/internal/v1/refine`) — Targeted refinement (`tone`, `taglines`, `colour_palette`, `typography`, `positioning`) re-running only affected agents + validator.
- `GET /v1/runs/{run_id}` (and `/internal/v1/runs/{run_id}`) — Inspect run progress steps, status, and execution logs.

## Model-Provider Adapters

Configured via environment variables (`LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL`):

- `local` (default): `LocalSynthesisAdapter` — deterministic, brief-aware structured synthesis with zero external API cost.
- `openai` / `openai_compatible` / `groq` / `openrouter`: `OpenAICompatibleAdapter` via `httpx`.
- `gemini`: `GeminiAdapter` via Google Gemini `generateContent` REST API.

## Local Setup & Verification

```bash
cd ai-engine
source .venv/bin/activate
pytest -v
ruff check app tests
uvicorn app.main:app --reload --port 8000
```
