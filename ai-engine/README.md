# BrandSynth AI Engine

Multi-agent Python service built with FastAPI, Pydantic v2, and LangGraph.

## Implemented MVP Pipeline

1. **Brand Discovery Agent** (`app/agents/discovery.py`): Extracts `business_profile`, `audience_profile`, `assumptions`, and `clarifying_questions`.
2. **Brand Strategy Agent** (`app/agents/strategy.py`): Generates `brand_name_options`, `mission`, `vision`, `values`, `positioning`, `personality`, `tone_of_voice`, and `taglines`.
3. **Visual Identity Agent** (`app/agents/visual_identity.py`): Generates HEX-validated `palette`, `typography` roles, `logo_concepts`, and `visual_keywords`.
4. **LangGraph Orchestrator** (`app/workflows/graph.py`, `app/workflows/orchestrator.py`): Connects `validate_brief -> discovery -> brand_strategy -> visual_identity -> assemble_output` with typed `BrandState`, execution traces, and early failure short-circuiting.

## Model-Provider Adapter Interface

All agents depend on the `LLMProviderAdapter` protocol (`app/services/llm/base.py`):

- `provider_name: str`
- `is_configured() -> bool`
- `generate_structured(messages, output_schema, config) -> LLMGenerationResult[T]`

By default (`LLM_PROVIDER=local` or blank), `create_llm_adapter` selects `LocalSynthesisAdapter` (`app/services/llm/local_adapter.py`) so tests and local development run deterministically without paid LLM API keys. Any future approved provider adapter must implement `LLMProviderAdapter`, normalize vendor exceptions into `ProviderError` subclasses, and read credentials exclusively from environment variables (`LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`).

## Local Setup & Verification

```bash
cd ai-engine
source .venv/bin/activate
pytest -v
ruff check app tests
uvicorn app.main:app --reload --port 8000
```
