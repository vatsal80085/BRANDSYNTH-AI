import type { ErrorCode } from "../types";

const DEFAULT_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: "The request is invalid.",
  NOT_FOUND: "The requested resource was not found.",
  CONFLICT: "The request conflicts with the current state.",
  PAYLOAD_TOO_LARGE: "The request payload is too large.",
  AI_SERVICE_UNAVAILABLE: "The AI service is unavailable.",
  AI_SERVICE_TIMEOUT: "The AI service timed out.",
  AI_OUTPUT_INVALID: "The AI service returned an invalid response.",
  GENERATION_FAILED: "Generation failed.",
  DATABASE_UNAVAILABLE: "The database is unavailable.",
  INTERNAL_ERROR: "An internal server error occurred.",
};

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: { field: string; issue: string }[];

  constructor(
    code: ErrorCode,
    statusCode = 500,
    message = DEFAULT_MESSAGES[code],
    details?: { field: string; issue: string }[],
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}
