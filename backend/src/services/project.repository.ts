import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { ensureDatabase, isDatabaseConfigured } from "../config/database";
import { BrandProjectModel, BrandRunModel } from "../models";
import type {
  BusinessBrief,
  GenerationOptions,
  LangGraphStepKey,
  ProjectRecord,
  ProjectStatus,
  RunError,
  RunRecord,
  RunStatus,
  RunStepState,
} from "../types";
import { AppError } from "../utils/errors";

/**
 * Durable project/run repository.
 *
 * Uses MongoDB whenever it is reachable. When MONGODB_URI is absent or the
 * database is temporarily down, an in-memory store keeps the gateway usable
 * (matching the previous behaviour) so tests and UI-only development still work.
 */

const memoryProjects = new Map<string, ProjectRecord>();
const memoryRuns = new Map<string, RunRecord>();

export interface CreateProjectInput {
  name: string;
  businessBrief: BusinessBrief;
  status: ProjectStatus;
  latestRunId?: string | null;
}

export interface CreateRunInput {
  projectId: string;
  status: RunStatus;
  currentStep: LangGraphStepKey | null;
  steps: RunStepState[];
  requestId: string;
  inputSnapshot: BusinessBrief;
  options: GenerationOptions;
}

export type ProjectPatch = Partial<
  Pick<
    ProjectRecord,
    | "name"
    | "businessBrief"
    | "status"
    | "latestRunId"
    | "completedAt"
    | "updatedAt"
  >
>;

export type RunPatch = Partial<
  Pick<
    RunRecord,
    | "status"
    | "currentStep"
    | "steps"
    | "result"
    | "execution"
    | "error"
    | "completedAt"
    | "updatedAt"
  >
>;

type RawDocument = Record<string, unknown> & { _id: unknown; createdAt?: unknown; updatedAt?: unknown };

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(String(value ?? Date.now())).toISOString();
}

function normalizeBrief(value: unknown): BusinessBrief {
  const brief = (value ?? {}) as Partial<BusinessBrief>;
  return {
    ...(brief.businessName ? { businessName: brief.businessName } : {}),
    description: brief.description ?? "",
    industry: brief.industry ?? "",
    targetAudience: brief.targetAudience ?? "",
    tonePreferences: Array.isArray(brief.tonePreferences) ? brief.tonePreferences : [],
    valuesKeywords: Array.isArray(brief.valuesKeywords) ? brief.valuesKeywords : [],
    knownCompetitors: Array.isArray(brief.knownCompetitors) ? brief.knownCompetitors : [],
    colourPreferences: Array.isArray(brief.colourPreferences) ? brief.colourPreferences : [],
    colourAvoid: Array.isArray(brief.colourAvoid) ? brief.colourAvoid : [],
    practicalConstraints: Array.isArray(brief.practicalConstraints)
      ? brief.practicalConstraints
      : [],
  };
}

function toProjectRecord(value: RawDocument): ProjectRecord {
  return {
    projectId: String(value._id),
    name: String(value.name ?? ""),
    ownerId: value.ownerId ? String(value.ownerId) : null,
    businessBrief: normalizeBrief(value.businessBrief),
    status: (value.status as ProjectStatus) ?? "draft",
    latestRunId: value.latestRunId ? String(value.latestRunId) : null,
    createdAt: iso(value.createdAt),
    updatedAt: iso(value.updatedAt ?? value.createdAt),
    completedAt: value.completedAt ? iso(value.completedAt) : null,
  };
}

function toRunRecord(value: RawDocument): RunRecord {
  return {
    runId: String(value._id),
    projectId: String(value.projectId ?? ""),
    status: (value.status as RunStatus) ?? "queued",
    currentStep: (value.currentStep as LangGraphStepKey | null) ?? null,
    steps: Array.isArray(value.steps) ? (value.steps as RunStepState[]) : [],
    requestId: String(value.requestId ?? ""),
    inputSnapshot: normalizeBrief(value.inputSnapshot),
    options: (value.options as GenerationOptions) ?? {
      enableResearch: true,
      maxRefinementAttempts: 2,
    },
    result: (value.result as RunRecord["result"]) ?? null,
    execution: (value.execution as RunRecord["execution"]) ?? null,
    error: (value.error as RunError | null) ?? null,
    createdAt: iso(value.createdAt),
    updatedAt: iso(value.updatedAt ?? value.createdAt),
    completedAt: value.completedAt ? iso(value.completedAt) : null,
  };
}

async function mongoOperation<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof mongoose.Error.ValidationError) {
      throw new AppError(
        "VALIDATION_ERROR",
        400,
        "Request validation failed.",
        Object.entries(error.errors).map(([field, issue]) => ({
          field,
          issue: issue.message,
        })),
      );
    }
    console.error("MongoDB operation failed:", error);
    throw new AppError("DATABASE_UNAVAILABLE", 503);
  }
}

function isObjectId(value: string): boolean {
  return mongoose.isValidObjectId(value);
}

/**
 * Returns true when MongoDB should be used for this operation.
 *
 * - Tests / UI-only runs (no MONGODB_URI): false -> in-memory fallback.
 * - MONGODB_URI configured but unreachable: 503 DATABASE_UNAVAILABLE instead of
 *   silently splitting data between Mongo and memory.
 */
async function useMongo(): Promise<boolean> {
  if (await ensureDatabase()) return true;
  if (isDatabaseConfigured()) {
    throw new AppError("DATABASE_UNAVAILABLE", 503);
  }
  return false;
}

export const projectRepository = {
  async create(input: CreateProjectInput): Promise<ProjectRecord> {
    if (await useMongo()) {
      return mongoOperation(async () => {
        const document = await BrandProjectModel.create({
          name: input.name,
          businessBrief: input.businessBrief,
          status: input.status,
          latestRunId: input.latestRunId ?? null,
        });
        return toProjectRecord(document.toObject() as RawDocument);
      });
    }

    const now = new Date().toISOString();
    const project: ProjectRecord = {
      projectId: randomUUID(),
      name: input.name,
      ownerId: null,
      businessBrief: input.businessBrief,
      status: input.status,
      latestRunId: input.latestRunId ?? null,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };
    memoryProjects.set(project.projectId, project);
    return project;
  },

  async get(projectId: string): Promise<ProjectRecord | null> {
    if (await useMongo()) {
      if (!isObjectId(projectId)) return null;
      return mongoOperation(async () => {
        const document = await BrandProjectModel.findById(projectId).lean();
        return document ? toProjectRecord(document as RawDocument) : null;
      });
    }
    return memoryProjects.get(projectId) ?? null;
  },

  async list(): Promise<ProjectRecord[]> {
    if (await useMongo()) {
      return mongoOperation(async () => {
        const documents = await BrandProjectModel.find()
          .sort({ updatedAt: -1 })
          .lean();
        return documents.map((document) => toProjectRecord(document as RawDocument));
      });
    }
    return [...memoryProjects.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  },

  async update(projectId: string, patch: ProjectPatch): Promise<ProjectRecord | null> {
    const updatedAt = patch.updatedAt ?? new Date().toISOString();

    if (await useMongo()) {
      if (!isObjectId(projectId)) return null;
      return mongoOperation(async () => {
        const document = await BrandProjectModel.findByIdAndUpdate(
          projectId,
          { $set: { ...patch, updatedAt } },
          { new: true, runValidators: true },
        ).lean();
        return document ? toProjectRecord(document as RawDocument) : null;
      });
    }

    const existing = memoryProjects.get(projectId);
    if (!existing) return null;
    const updated: ProjectRecord = { ...existing, ...patch, updatedAt };
    memoryProjects.set(projectId, updated);
    return updated;
  },
};

export const runRepository = {
  async create(input: CreateRunInput): Promise<RunRecord> {
    if (await useMongo()) {
      return mongoOperation(async () => {
        const document = await BrandRunModel.create({
          projectId: input.projectId,
          status: input.status,
          currentStep: input.currentStep,
          steps: input.steps,
          requestId: input.requestId,
          inputSnapshot: input.inputSnapshot,
          options: input.options,
        });
        return toRunRecord(document.toObject() as RawDocument);
      });
    }

    const now = new Date().toISOString();
    const run: RunRecord = {
      runId: randomUUID(),
      projectId: input.projectId,
      status: input.status,
      currentStep: input.currentStep,
      steps: input.steps,
      requestId: input.requestId,
      inputSnapshot: input.inputSnapshot,
      options: input.options,
      result: null,
      execution: null,
      error: null,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };
    memoryRuns.set(run.runId, run);
    return run;
  },

  async get(projectId: string, runId: string): Promise<RunRecord | null> {
    if (await useMongo()) {
      if (!isObjectId(runId)) return null;
      return mongoOperation(async () => {
        const document = await BrandRunModel.findOne({
          _id: runId,
          projectId,
        }).lean();
        return document ? toRunRecord(document as RawDocument) : null;
      });
    }
    const run = memoryRuns.get(runId);
    return run && run.projectId === projectId ? run : null;
  },

  async getById(runId: string): Promise<RunRecord | null> {
    if (await useMongo()) {
      if (!isObjectId(runId)) return null;
      return mongoOperation(async () => {
        const document = await BrandRunModel.findById(runId).lean();
        return document ? toRunRecord(document as RawDocument) : null;
      });
    }
    return memoryRuns.get(runId) ?? null;
  },

  async list(projectId: string): Promise<RunRecord[]> {
    if (await useMongo()) {
      return mongoOperation(async () => {
        const documents = await BrandRunModel.find({ projectId })
          .sort({ createdAt: -1 })
          .lean();
        return documents.map((document) => toRunRecord(document as RawDocument));
      });
    }
    return [...memoryRuns.values()]
      .filter((run) => run.projectId === projectId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async update(runId: string, patch: RunPatch): Promise<RunRecord | null> {
    const updatedAt = patch.updatedAt ?? new Date().toISOString();

    if (await useMongo()) {
      if (!isObjectId(runId)) return null;
      return mongoOperation(async () => {
        const document = await BrandRunModel.findByIdAndUpdate(
          runId,
          { $set: { ...patch, updatedAt } },
          { new: true, runValidators: true },
        ).lean();
        return document ? toRunRecord(document as RawDocument) : null;
      });
    }

    const existing = memoryRuns.get(runId);
    if (!existing) return null;
    const updated: RunRecord = { ...existing, ...patch, updatedAt };
    memoryRuns.set(runId, updated);
    return updated;
  },
};

/** Test helper: clear the in-memory fallback collections. */
export function resetRepository(): void {
  memoryProjects.clear();
  memoryRuns.clear();
}
