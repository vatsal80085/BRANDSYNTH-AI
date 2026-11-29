import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/errors";
import { getRequestId } from "./requestId";

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  request,
  response,
  _next,
) => {
  const requestId =
    typeof response.locals.requestId === "string"
      ? response.locals.requestId
      : getRequestId(request);

  let appError: AppError;
  if (error instanceof AppError) {
    appError = error;
  } else if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    appError = new AppError("PAYLOAD_TOO_LARGE", 413);
  } else {
    appError = new AppError("INTERNAL_ERROR", 500);
  }

  const payload: {
    code: string;
    message: string;
    requestId: string;
    details?: { field: string; issue: string }[];
  } = {
    code: appError.code,
    message: appError.message,
    requestId,
  };

  if (appError.details) payload.details = appError.details;
  response.status(appError.statusCode).json({ error: payload });
};
