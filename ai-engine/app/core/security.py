"""Internal API-key verification dependency."""

import hmac

from fastapi import Header, Request

from app.core.errors import UnauthorizedInternalRequestError


def verify_internal_api_key(
    request: Request,
    x_internal_api_key: str | None = Header(default=None, alias="X-Internal-Api-Key"),
    authorization: str | None = Header(default=None),
) -> None:
    """Enforce internal service authentication when REQUIRE_INTERNAL_API_KEY is enabled."""
    settings = request.app.state.settings
    if not settings.require_internal_api_key:
        return

    expected = settings.ai_engine_api_key
    if not expected:
        raise UnauthorizedInternalRequestError(
            "Internal API key verification is enabled, but AI_ENGINE_API_KEY is not configured."
        )

    candidate = (x_internal_api_key or "").strip()
    if not candidate and authorization:
        parts = authorization.strip().split(" ", 1)
        if len(parts) == 2 and parts[0].lower() == "bearer":
            candidate = parts[1].strip()

    if not candidate or not hmac.compare_digest(candidate, expected):
        raise UnauthorizedInternalRequestError()
