import type { HealthResponse } from "../types";

export function getHealth(): HealthResponse {
  return {
    service: "express-gateway",
    status: "ok",
    timestamp: new Date().toISOString(),
    dependencies: {
      database: "disconnected",
      aiService: "unreachable",
    },
  };
}
