/**
 * Shared TypeScript contract types for the Express gateway.
 * Source of truth: important_doc/API_CONTRACTS.md sections 3, 4.3–4.5, 5.8.
 * These are pure types — no runtime code lives here.
 */

// ---------------------------------------------------------------------------
// Section 3: Error envelope
// ---------------------------------------------------------------------------

export interface ValidationErrorDetail {
  field: string; // dot-path, e.g. "tonePreferences.0"
  issue: string;
}

export interface ErrorPayload {
  code: ErrorCode;
  message: string;
  details?: ValidationErrorDetail[]; // only for VALIDATION_ERROR
  requestId: string;
}

export interface ErrorEnvelope {
  error: ErrorPayload;
}

// Section 3.1: All permitted error codes (clients branch on code, never message)
export type ErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "AI_SERVICE_UNAVAILABLE"
  | "AI_SERVICE_TIMEOUT"
  | "AI_OUTPUT_INVALID"
  | "GENERATION_FAILED"
  | "DATABASE_UNAVAILABLE"
  | "INTERNAL_ERROR";

// ---------------------------------------------------------------------------
// Section 4.3–4.5: Status enums
// ---------------------------------------------------------------------------

export type RunStatus = "queued" | "running" | "completed" | "failed";

export type ProjectStatus = "draft" | "generating" | "ready" | "failed";

export type RevisionStatus = "revising" | "completed" | "failed";

// ---------------------------------------------------------------------------
// Section 5.8: Health endpoint response
// ---------------------------------------------------------------------------

export type DependencyStatus = "connected" | "disconnected";
export type AiServiceStatus = "reachable" | "unreachable";

export interface HealthResponse {
  service: "express-gateway";
  status: "ok" | "degraded";
  timestamp: string; // ISO 8601 UTC
  dependencies: {
    database: DependencyStatus;
    aiService: AiServiceStatus;
  };
}
