"""Tests for /health endpoint and request-ID middleware."""

from fastapi.testclient import TestClient

from app.config.settings import Settings
from app.main import create_app


def test_health_returns_local_fallback_by_default() -> None:
    app = create_app(Settings(llm_provider="local"))
    client = TestClient(app)

    response = client.get("/health", headers={"X-Request-Id": "req-health-1"})
    assert response.status_code == 200
    assert response.headers["X-Request-Id"] == "req-health-1"

    body = response.json()
    assert body["status"] == "healthy"
    assert body["service"] == "brandsynth-ai-engine"
    assert body["dependencies"]["llmProvider"] == "local_fallback"


def test_health_generates_request_id_when_omitted() -> None:
    app = create_app(Settings(llm_provider="local"))
    client = TestClient(app)

    response = client.get("/health")
    assert response.status_code == 200
    assert response.headers["X-Request-Id"].startswith("req-")
