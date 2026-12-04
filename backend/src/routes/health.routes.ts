import { Router } from "express";
import type { Env } from "../config/env";
import { createHealthController } from "../controllers/health.controller";

export function createHealthRoutes(config: Env): Router {
  const router = Router();
  router.get("/health", createHealthController(config));
  return router;
}
