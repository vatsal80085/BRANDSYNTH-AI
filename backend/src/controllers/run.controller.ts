import type { RequestHandler } from "express";
import { runRepository } from "../services/project.repository";
import { AppError } from "../utils/errors";

/**
 * Poll endpoint used by the generation progress page.
 * GET /api/v1/brand-projects/:projectId/runs/:runId
 */
export const getRun: RequestHandler = async (request, response) => {
  const projectId = String(request.params.projectId);
  const runId = String(request.params.runId);

  const run = await runRepository.get(projectId, runId);
  if (!run) {
    throw new AppError("NOT_FOUND", 404, "Run not found.");
  }

  response.status(200).json({
    runId: run.runId,
    projectId: run.projectId,
    status: run.status,
    currentStep: run.currentStep,
    steps: run.steps,
    error: run.error,
    result: run.result,
    execution: run.execution,
    createdAt: run.createdAt,
    updatedAt: run.updatedAt,
    completedAt: run.completedAt,
  });
};
