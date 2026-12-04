import type { RequestHandler } from "express";
import type { Env } from "../config/env";
import { getHealth } from "../services/health.service";

export function createHealthController(config: Env): RequestHandler {
  return async (_request, response) => {
    response.status(200).json(await getHealth(config));
  };
}
