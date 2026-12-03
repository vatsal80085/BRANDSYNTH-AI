"""Targeted brand refinement endpoints (Sprint 4)."""

from fastapi import APIRouter, Depends, Request

from app.core.middleware import get_request_id
from app.core.security import verify_internal_api_key
from app.schemas.api import RefineRequest, RefineResponse

router = APIRouter(
    tags=["refinement"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.post("/v1/refine", response_model=RefineResponse)
@router.post("/internal/v1/refine", response_model=RefineResponse)
async def refine_brand(payload: RefineRequest, request: Request) -> RefineResponse:
    """Re-run only affected agents for a targeted section refinement."""
    orchestrator = request.app.state.orchestrator
    req_id = get_request_id(request)
    return await orchestrator.refine(payload, request_id=req_id)
