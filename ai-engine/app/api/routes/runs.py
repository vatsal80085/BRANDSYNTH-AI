"""Run progress and execution snapshot lookup endpoints."""

from fastapi import APIRouter, Depends, Request

from app.core.security import verify_internal_api_key
from app.schemas.api import RunStatusResponse

router = APIRouter(
    tags=["runs"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.get("/v1/runs/{run_id}", response_model=RunStatusResponse)
@router.get("/internal/v1/runs/{run_id}", response_model=RunStatusResponse)
async def get_run_status(run_id: str, request: Request) -> RunStatusResponse:
    """Return run progress steps, status, and output for a given run_id."""
    orchestrator = request.app.state.orchestrator
    return orchestrator.get_run_status(run_id)
