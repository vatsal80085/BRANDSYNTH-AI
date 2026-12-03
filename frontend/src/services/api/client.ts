import axios, { AxiosError, type AxiosInstance } from 'axios';
import { env } from '../../config/env';
import type {
  ErrorCode,
  ErrorEnvelope,
  ValidationErrorDetail,
} from '../../types/brand';

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly requestId?: string;
  readonly details?: ValidationErrorDetail[];
  readonly isNetworkError: boolean;

  constructor(params: {
    message: string;
    statusCode: number;
    code: ErrorCode;
    requestId?: string;
    details?: ValidationErrorDetail[];
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.requestId = params.requestId;
    this.details = params.details;
    this.isNetworkError = Boolean(params.isNetworkError);
  }
}

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `fe-${crypto.randomUUID()}`;
  }
  return `fe-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function mapStatusToErrorCode(status: number, fallbackCode?: string): ErrorCode {
  const knownCodes: ReadonlySet<string> = new Set([
    'VALIDATION_ERROR',
    'NOT_FOUND',
    'CONFLICT',
    'PAYLOAD_TOO_LARGE',
    'AI_SERVICE_UNAVAILABLE',
    'AI_SERVICE_TIMEOUT',
    'AI_OUTPUT_INVALID',
    'GENERATION_FAILED',
    'DATABASE_UNAVAILABLE',
    'INTERNAL_ERROR',
  ]);

  if (fallbackCode && knownCodes.has(fallbackCode)) {
    return fallbackCode as ErrorCode;
  }

  switch (status) {
    case 400:
    case 422:
      return 'VALIDATION_ERROR';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 413:
      return 'PAYLOAD_TOO_LARGE';
    case 502:
    case 503:
      return 'AI_SERVICE_UNAVAILABLE';
    case 504:
      return 'AI_SERVICE_TIMEOUT';
    default:
      return 'INTERNAL_ERROR';
  }
}

function getFriendlyStatusMessage(status: number, rawMessage?: string): string {
  if (rawMessage && rawMessage.trim().length > 0) {
    return rawMessage;
  }
  switch (status) {
    case 400:
    case 422:
      return 'Please review the highlighted fields and fix any validation issues.';
    case 404:
      return 'The requested brand project or generation run was not found.';
    case 409:
      return 'Another generation or refinement run is already active for this project.';
    case 502:
    case 503:
      return 'The AI generation service is temporarily unavailable. Please try again shortly.';
    case 504:
      return 'The AI service timed out while processing your request. Please retry.';
    default:
      return 'An unexpected server error occurred. Please try again.';
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<Partial<ErrorEnvelope>>;

    if (axiosError.code === 'ECONNABORTED') {
      return new ApiError({
        statusCode: 504,
        code: 'AI_SERVICE_TIMEOUT',
        message: 'The request timed out while waiting for the server.',
      });
    }

    if (!axiosError.response) {
      return new ApiError({
        statusCode: 0,
        code: 'AI_SERVICE_UNAVAILABLE',
        message:
          'Unable to reach the BrandSynth backend server. Verify the API service is running or enable mock mode.',
        isNetworkError: true,
      });
    }

    const { status, data } = axiosError.response;
    const envelopeError = data?.error;
    const code = mapStatusToErrorCode(status, envelopeError?.code);

    return new ApiError({
      statusCode: status,
      code,
      message: getFriendlyStatusMessage(status, envelopeError?.message),
      requestId: envelopeError?.requestId,
      details: Array.isArray(envelopeError?.details)
        ? envelopeError.details
        : undefined,
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: error.message,
    });
  }

  return new ApiError({
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred.',
  });
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (!config.headers['X-Request-Id']) {
    config.headers['X-Request-Id'] = createRequestId();
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeApiError(error)),
);
