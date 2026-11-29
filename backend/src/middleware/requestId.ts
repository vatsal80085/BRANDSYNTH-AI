import { randomUUID } from "node:crypto";
import type { Request, RequestHandler } from "express";

export function getRequestId(request: Request): string {
  const existing = request.get("X-Request-Id");
  if (existing) return existing;

  try {
    return randomUUID();
  } catch {
    return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export const requestId: RequestHandler = (request, response, next) => {
  const id = getRequestId(request);
  response.locals.requestId = id;
  response.setHeader("X-Request-Id", id);
  next();
};
