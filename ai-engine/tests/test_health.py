"""Tests for /health endpoint, request ID propagation, and error envelope."""

from fastapi.testclient import TestClient

from app.config.settings import Settings
from app.main import create_app


def test_health_endpoint_returns_healthy_payload() -> None:
    app = create_app(settings=Settings())
    client = TestClient(app)

    response = client.get("/health", headers={"X-Request-Id": "req-health-001"})

    assert response.status_code == 200
    assert response.headers["X-Request-Id"] == "req-health-001"

    body = response.json()
    assert body["status"] == "healthy"
    assert body["service"] == "brandsynth-ai-engine"
    assert body["version"] == "0.1.0"
    assert "timestamp" in body
    assert body["dependencies"] == {"llmProvider": "local_fallback"}


def test_health_endpoint_generates_request_id_when_missing() -> None:
    app = create_app(settings=Settings())
    client = TestClient(app)

    response = client.get("/health")

    assert response.status_code == 200
    assert response.headers.get("X-Request-Id")
