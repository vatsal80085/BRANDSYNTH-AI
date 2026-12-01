"""Application exceptions and unified JSON error envelope handlers."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.logging import get_logger
from app.core.middleware import get_request_id
from app.schemas.common import ErrorDetail, ErrorEnvelope, ErrorPayload

logger = get_logger(__name__)


class AIServiceError(Exception):
    """Base domain exception mapped directly to the API error envelope."""

    def __init__(
        self,
        code: str,
        message: str,
        status_code: int = 500,
        details: list[ErrorDetail] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details


class BriefValidationError(AIServiceError):
    """Raised when incoming brief data fails business or schema rules."""

    def __init__(self, message: str, details: list[ErrorDetail] | None = None) -> None:
        super().__init__("VALIDATION_ERROR", message, 422, details)


class UnauthorizedInternalRequestError(AIServiceError):
    """Raised when internal API key authentication fails."""

    def __init__(self, message: str = "Invalid or missing internal API key.") -> None:
        super().__init__("UNAUTHORIZED", message, 401)


class ProviderUnavailableError(AIServiceError):
    """Raised when the configured LLM provider is unavailable or misconfigured."""

    def __init__(self, message: str = "LLM provider is currently unavailable.") -> None:
        super().__init__("AI_SERVICE_UNAVAILABLE", message, 503)


class ProviderTimeoutError(AIServiceError):
    """Raised when an LLM provider call exceeds the configured timeout."""

    def __init__(self, message: str = "LLM provider request timed out.") -> None:
        super().__init__("AI_SERVICE_TIMEOUT", message, 504)


class AIOutputInvalidError(AIServiceError):
    """Raised when an agent output fails structured schema validation."""

    def __init__(self, message: str = "AI output failed schema validation.") -> None:
        super().__init__("AI_OUTPUT_INVALID", message, 502)


class GenerationFailedError(AIServiceError):
    """Raised when the orchestration pipeline fails to complete a run."""

    def __init__(self, message: str = "Brand generation workflow failed.") -> None:
        super().__init__("GENERATION_FAILED", message, 500)


def _error_response(
    status_code: int,
    code: str,
    message: str,
    request_id: str,
    details: list[ErrorDetail] | None = None,
) -> JSONResponse:
    envelope = ErrorEnvelope(
        error=ErrorPayload(
            code=code,
            message=message,
            request_id=request_id,
            details=details,
        )
    )
    return JSONResponse(
        status_code=status_code,
        content=envelope.model_dump(by_alias=True, exclude_none=True),
        headers={"X-Request-Id": request_id},
    )


def register_exception_handlers(app: FastAPI) -> None:
    """Register FastAPI exception handlers returning the standard ErrorEnvelope."""

    @app.exception_handler(AIServiceError)
    async def handle_ai_service_error(
        request: Request,
        exc: AIServiceError,
    ) -> JSONResponse:
        request_id = get_request_id(request)
        logger.warning(
            "AIServiceError code=%s status=%s request_id=%s message=%s",
            exc.code,
            exc.status_code,
            request_id,
            exc.message,
        )
        return _error_response(
            status_code=exc.status_code,
            code=exc.code,
            message=exc.message,
            request_id=request_id,
            details=exc.details,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        request_id = get_request_id(request)
        details = [
            ErrorDetail(
                field=".".join(str(part) for part in err.get("loc", []) if part != "body"),
                issue=str(err.get("msg", "Invalid value")),
            )
            for err in exc.errors()
        ]
        return _error_response(
            status_code=422,
            code="VALIDATION_ERROR",
            message="Request validation failed.",
            request_id=request_id,
            details=details,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(
        request: Request,
        exc: Exception,
    ) -> JSONResponse:
        request_id = get_request_id(request)
        logger.exception("Unhandled error request_id=%s", request_id, exc_info=exc)
        return _error_response(
            status_code=500,
            code="INTERNAL_ERROR",
            message="An unexpected internal error occurred.",
            request_id=request_id,
        )
