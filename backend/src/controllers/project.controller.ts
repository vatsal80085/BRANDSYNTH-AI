import type { RequestHandler } from "express";
import type { Env } from "../config/env";
import { PIPELINE_STEPS, startGeneration } from "../services/generation.service";
import { projectRepository, runRepository } from "../services/project.repository";
import type {
  BrandProjectDetail,
  BrandProjectSummary,
  BusinessBrief,
} from "../types";
import { AppError } from "../utils/errors";
import { createProjectSchema, parseBody } from "../validators/schemas";

function deriveProjectName(brief: BusinessBrief): string {
  const explicit = brief.businessName?.trim();
  if (explicit) return explicit;
  const firstWord = brief.industry.trim().split(/\s+/)[0];
  return firstWord ? `${firstWord} Brand` : "New Brand";
}

export function createProject(config: Env): RequestHandler {
  return async (request, response) => {
    const brief = parseBody(createProjectSchema, request.body) as BusinessBrief;
    const requestId =
      typeof response.locals.requestId === "string"
        ? response.locals.requestId
        : "";
    const name = deriveProjectName(brief);
    const options = { enableResearch: true, maxRefinementAttempts: 2 };
    const now = new Date().toISOString();

    const project = await projectRepository.create({
      name,
      businessBrief: brief,
      status: "generating",
    });

    const run = await runRepository.create({
      projectId: project.projectId,
      status: "queued",
      currentStep: null,
      steps: PIPELINE_STEPS.map((step) => ({ ...step, status: "pending" })),
      requestId,
      inputSnapshot: brief,
      options,
    });

    await projectRepository.update(project.projectId, {
      latestRunId: run.runId,
      updatedAt: now,
    });

    // Return immediately; the run continues in the background and the browser
    // polls the nested run-status endpoint.
    startGeneration(config, {
      projectId: project.projectId,
      runId: run.runId,
      requestId,
      brief,
      options,
    });

    response.status(202).json({
      projectId: project.projectId,
      runId: run.runId,
      name,
      status: "generating",
      runStatus: "queued",
      createdAt: project.createdAt,
    });
  };
}

export const listProjects: RequestHandler = async (_request, response) => {
  const projects = await projectRepository.list();

  const summaries: BrandProjectSummary[] = await Promise.all(
    projects.map(async (project) => {
      const latest = project.latestRunId
        ? await runRepository.get(project.projectId, project.latestRunId)
        : null;

      return {
        projectId: project.projectId,
        name: project.name,
        industry: project.businessBrief.industry,
        status: project.status,
        latestRunId: project.latestRunId ?? undefined,
        taglinePreview: latest?.result?.strategy.taglines?.[0],
        validationStatus: latest?.result?.validation.overallStatus,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
      };
    }),
  );

  response.status(200).json({ projects: summaries });
};

export const getProject: RequestHandler = async (request, response) => {
  const project = await projectRepository.get(String(request.params.projectId));
  if (!project) {
    throw new AppError("NOT_FOUND", 404, "Project not found.");
  }

  const runs = await runRepository.list(project.projectId);
  const latest = project.latestRunId
    ? await runRepository.get(project.projectId, project.latestRunId)
    : (runs[0] ?? null);

  const detail: BrandProjectDetail = {
    projectId: project.projectId,
    name: project.name,
    status: project.status,
    businessBrief: project.businessBrief,
    latestRunId: project.latestRunId ?? undefined,
    runStatus: latest?.status,
    result: latest?.result ?? null,
    revisions: [],
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    completedAt: project.completedAt ?? latest?.completedAt ?? undefined,
  };

  response.status(200).json(detail);
};
