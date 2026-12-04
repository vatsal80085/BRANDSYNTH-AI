import type { Env } from "../config/env";
import type {
  AiGenerateResponse,
  BusinessBrief,
  ExecutionMetadata,
  GenerationOptions,
  RunStatus,
} from "../types";
import { AppError } from "../utils/errors";

export interface AiGeneratePayload {
  runId: string;
  projectId: string;
  brief: BusinessBrief;
  options: GenerationOptions;
}

interface AiErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: { field: string; issue: string }[];
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const RUN_STATUSES: ReadonlySet<string> = new Set([
  "queued",
  "running",
  "completed",
  "completed_with_warnings",
  "failed",
]);

function isAiGenerateResponse(value: unknown): value is AiGenerateResponse {
  if (!isRecord(value)) return false;
  if (typeof value.runId !== "string") return false;
  if (typeof value.status !== "string" || !RUN_STATUSES.has(value.status)) {
    return false;
  }
  if (!isRecord(value.result)) return false;
  if (!isRecord(value.result.strategy) || !isRecord(value.result.validation)) {
    return false;
  }
  if (!isRecord(value.execution)) return false;
  return true;
}

/**
 * Call the internal FastAPI AI engine to generate a brand identity.
 * Transport and provider failures are normalized into stable AppError codes so
 * the browser never sees FastAPI/provider internals.
 */
export async function generateBrand(
  config: Env,
  requestId: string,
  payload: AiGeneratePayload,
): Promise<AiGenerateResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Request-Id": requestId,
  };
  if (config.AI_ENGINE_API_KEY) {
    headers["X-Internal-Api-Key"] = config.AI_ENGINE_API_KEY;
    headers["X-API-Key"] = config.AI_ENGINE_API_KEY;
  }

  let response: Response;
  try {
    response = await fetch(`${config.AI_SERVICE_URL}/internal/v1/generate`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(config.AI_SERVICE_TIMEOUT_MS),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new AppError("AI_SERVICE_TIMEOUT", 504);
    }
    throw new AppError("AI_SERVICE_UNAVAILABLE", 503);
  }

  const body: unknown = await response.json().catch(() => null);
  const aiError = isRecord(body)
    ? (body as AiErrorEnvelope).error
    : undefined;

  if (!response.ok) {
    switch (response.status) {
      case 401:
      case 403:
        // Internal key mismatch: never leak that detail to the browser.
        throw new AppError("AI_SERVICE_UNAVAILABLE", 503);
      case 400:
      case 422:
        throw new AppError(
          "VALIDATION_ERROR",
          422,
          aiError?.message ?? "The AI service rejected the business brief.",
          aiError?.details,
        );
      case 502:
        throw new AppError("AI_OUTPUT_INVALID", 502);
      case 503:
        throw new AppError("AI_SERVICE_UNAVAILABLE", 503);
      case 504:
        throw new AppError("AI_SERVICE_TIMEOUT", 504);
      default:
        throw new AppError("GENERATION_FAILED", 500);
    }
  }

  if (!isAiGenerateResponse(body)) {
    throw new AppError("AI_OUTPUT_INVALID", 502);
  }

  return {
    ...body,
    status: body.status as RunStatus,
    execution: body.execution as ExecutionMetadata,
  };
}

/** Probe the AI engine health endpoint for the gateway health check. */
export async function isAiServiceReachable(config: Env): Promise<boolean> {
  try {
    const response = await fetch(`${config.AI_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
