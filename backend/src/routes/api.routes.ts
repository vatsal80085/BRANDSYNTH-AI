import { Router } from "express";
import type { Env } from "../config/env";
import {
  createProject,
  getProject,
  listProjects,
} from "../controllers/project.controller";
import { getRun } from "../controllers/run.controller";

/**
 * Browser-facing API. Mounted at /api/v1.
 *
 * Paths match `frontend/src/services/api/brandProjectsApi.ts`.
 */
export function createApiRouter(config: Env): Router {
  const router = Router();

  router.post("/brand-projects", createProject(config));
  router.get("/brand-projects", listProjects);
  router.get("/brand-projects/:projectId", getProject);
  router.get("/brand-projects/:projectId/runs/:runId", getRun);

  return router;
}
