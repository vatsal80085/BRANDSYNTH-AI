"""Brand generation endpoints consumed by the Express gateway."""

from fastapi import APIRouter, Depends, Request

from app.core.middleware import get_request_id
from app.core.security import verify_internal_api_key
from app.schemas.api import GenerateRequest, GenerateResponse

router = APIRouter(
    tags=["generation"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.post("/v1/generate", response_model=GenerateResponse)
@router.post("/internal/v1/generate", response_model=GenerateResponse)
async def generate_brand(payload: GenerateRequest, request: Request) -> GenerateResponse:
    """Execute the multi-agent LangGraph workflow for a validated business brief."""
    orchestrator = request.app.state.orchestrator
    req_id = get_request_id(request)
    return await orchestrator.generate(payload, request_id=req_id)
