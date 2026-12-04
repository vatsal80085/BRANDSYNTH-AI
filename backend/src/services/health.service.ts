import type { Env } from "../config/env";
import { getDatabaseStatus } from "../config/database";
import { isAiServiceReachable } from "./ai.service";
import type { HealthResponse } from "../types";

export async function getHealth(config: Env): Promise<HealthResponse> {
  const aiReachable = await isAiServiceReachable(config);

  return {
    service: "express-gateway",
    status: aiReachable ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    dependencies: {
      database: getDatabaseStatus(),
      aiService: aiReachable ? "reachable" : "unreachable",
    },
  };
}
