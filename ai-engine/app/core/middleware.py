"""HTTP request-ID correlation middleware."""

from contextvars import ContextVar
from uuid import uuid4

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

_request_id_ctx: ContextVar[str] = ContextVar("request_id", default="")


def get_request_id(request: Request | None = None) -> str:
    """Return the active correlation requestId from request state, contextvar, or fresh UUID."""
    if request is not None:
        state_id = getattr(request.state, "request_id", None)
        if state_id:
            return str(state_id)
    ctx_id = _request_id_ctx.get()
    if ctx_id:
        return ctx_id
    return f"req-{uuid4().hex[:12]}"


class RequestIdMiddleware(BaseHTTPMiddleware):
    """Propagate incoming X-Request-Id or generate a new correlation ID per request."""

    async def dispatch(self, request: Request, call_next) -> Response:
        incoming = request.headers.get("X-Request-Id", "").strip()
        req_id = incoming or f"req-{uuid4().hex[:12]}"
        request.state.request_id = req_id
        token = _request_id_ctx.set(req_id)
        try:
            response = await call_next(request)
        finally:
            _request_id_ctx.reset(token)
        response.headers["X-Request-Id"] = req_id
        return response
