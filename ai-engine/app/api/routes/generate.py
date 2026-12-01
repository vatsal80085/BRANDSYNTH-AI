"""Internal generation endpoint invoked by the Express gateway."""

import hmac

from fastapi import APIRouter, Header, Request

from app.core.errors import UnauthorizedInternalRequestError
from app.core.middleware import get_request_id
from app.schemas.api import GenerateRequest, GenerateResponse

router = APIRouter(prefix="/internal/v1", tags=["generation"])


def _verify_internal_api_key(request: Request, x_api_key: str | None) -> None:
    settings = request.app.state.settings
    if not settings.require_internal_api_key:
        return
    expected = settings.ai_engine_api_key
    if not expected or not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise UnauthorizedInternalRequestError()


@router.post("/generate", response_model=GenerateResponse)
async def generate_brand_identity(
    payload: GenerateRequest,
    request: Request,
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> GenerateResponse:
    """Run the multi-agent LangGraph pipeline and return structured brand JSON."""
    _verify_internal_api_key(request, x_api_key)
    request_id = get_request_id(request)
    orchestrator = request.app.state.orchestrator
    return await orchestrator.generate(payload=payload, request_id=request_id)
