import { ApiError } from '../api/client';
import type {
  BrandProjectDetail,
  BrandProjectSummary,
  BrandRevisionResponse,
  BrandRunStatusResponse,
  BusinessBrief,
  CreateBrandProjectResponse,
  LangGraphStepKey,
  RunStepState,
} from '../../types/brand';
import {
  INITIAL_MOCK_PROJECTS,
  buildSummaryFromDetail,
  synthesizeMockResult,
} from './mockData';

const STORAGE_KEY = 'brandsynth_mock_projects_v1';

interface MockRunProgress {
  projectId: string;
  runId: string;
  pollCount: number;
  shouldFail: boolean;
  createdAt: string;
}

const mockRunProgressMap = new Map<string, MockRunProgress>();

const STEP_DEFINITIONS: Array<{
  key: LangGraphStepKey;
  label: string;
  description: string;
}> = [
  {
    key: 'validate_brief',
    label: 'Validate Business Brief',
    description: 'Verifying required fields, constraints, and normalized schema.',
  },
  {
    key: 'discovery',
    label: 'Brand Discovery Agent',
    description: 'Extracting business profile, audience segments, needs, and open questions.',
  },
  {
    key: 'market_research',
    label: 'Market Research Agent',
    description: 'Synthesizing competitor context and positioning opportunities.',
  },
  {
    key: 'brand_strategy',
    label: 'Brand Strategy Agent',
    description: 'Crafting positioning statement, voice & tone, pillars, and taglines.',
  },
  {
    key: 'visual_identity',
    label: 'Visual Identity Agent',
    description: 'Generating HEX colour palette, typography pairings, and logo concept brief.',
  },
  {
    key: 'consistency_validator',
    label: 'Consistency Validator',
    description: 'Checking WCAG contrast, HEX validity, and brief-to-output alignment.',
  },
];

function loadProjectsFromStorage(): BrandProjectDetail[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_MOCK_PROJECTS),
      );
      return structuredClone(INITIAL_MOCK_PROJECTS);
    }
    return JSON.parse(raw) as BrandProjectDetail[];
  } catch {
    return structuredClone(INITIAL_MOCK_PROJECTS);
  }
}

function saveProjectsToStorage(projects: BrandProjectDetail[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildStepsForPoll(
  pollCount: number,
  shouldFail: boolean,
): {
  status: BrandRunStatusResponse['status'];
  currentStep: LangGraphStepKey | null;
  steps: RunStepState[];
} {
  if (pollCount <= 1) {
    return {
      status: 'queued',
      currentStep: 'validate_brief',
      steps: STEP_DEFINITIONS.map((step, index) => ({
        ...step,
        status: index === 0 ? 'active' : 'pending',
      })),
    };
  }

  if (shouldFail && pollCount >= 4) {
    const failedIndex = 2; // market_research / discovery failure simulation
    return {
      status: 'failed',
      currentStep: STEP_DEFINITIONS[failedIndex].key,
      steps: STEP_DEFINITIONS.map((step, index) => ({
        ...step,
        status:
          index < failedIndex
            ? 'completed'
            : index === failedIndex
              ? 'failed'
              : 'pending',
        durationMs: index < failedIndex ? 640 : undefined,
      })),
    };
  }

  const activeIndex = pollCount - 1;
  if (activeIndex >= STEP_DEFINITIONS.length) {
    return {
      status: 'completed',
      currentStep: 'assemble_output',
      steps: STEP_DEFINITIONS.map((step) => ({
        ...step,
        status: 'completed',
        durationMs: 780,
      })),
    };
  }

  return {
    status: 'running',
    currentStep: STEP_DEFINITIONS[activeIndex].key,
    steps: STEP_DEFINITIONS.map((step, index) => ({
      ...step,
      status:
        index < activeIndex
          ? 'completed'
          : index === activeIndex
            ? 'active'
            : 'pending',
      durationMs: index < activeIndex ? 720 : undefined,
    })),
  };
}

export const mockBrandService = {
  async listBrandProjects(): Promise<BrandProjectSummary[]> {
    await delay(250);
    const projects = loadProjectsFromStorage();
    return projects.map(buildSummaryFromDetail);
  },

  async createBrandProject(
    brief: BusinessBrief,
  ): Promise<CreateBrandProjectResponse> {
    await delay(300);
    const now = new Date().toISOString();
    const idSuffix = Date.now().toString(36);
    const projectId = `proj-${idSuffix}`;
    const runId = `run-${idSuffix}`;
    const shouldFail =
      brief.businessName?.trim().toUpperCase() === 'FAIL_TEST';

    const name =
      brief.businessName?.trim() ||
      `${brief.industry.split(/\s+/)[0] || 'New'} Brand`;

    const newProject: BrandProjectDetail = {
      projectId,
      name,
      status: 'generating',
      businessBrief: brief,
      latestRunId: runId,
      runStatus: 'queued',
      result: null,
      createdAt: now,
      updatedAt: now,
    };

    const projects = loadProjectsFromStorage();
    projects.unshift(newProject);
    saveProjectsToStorage(projects);

    mockRunProgressMap.set(runId, {
      projectId,
      runId,
      pollCount: 0,
      shouldFail,
      createdAt: now,
    });

    return {
      projectId,
      runId,
      name,
      status: 'generating',
      runStatus: 'queued',
      createdAt: now,
    };
  },

  async getBrandRunStatus(
    projectId: string,
    runId: string,
  ): Promise<BrandRunStatusResponse> {
    await delay(180);
    const projects = loadProjectsFromStorage();
    const project = projects.find((p) => p.projectId === projectId);

    if (!project) {
      throw new ApiError({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: `Brand project '${projectId}' was not found.`,
      });
    }

    if (project.status === 'ready' && project.result) {
      return {
        runId,
        projectId,
        status: project.runStatus ?? 'completed',
        currentStep: 'assemble_output',
        steps: STEP_DEFINITIONS.map((step) => ({
          ...step,
          status: 'completed',
          durationMs: 750,
        })),
        createdAt: project.createdAt,
        completedAt: project.completedAt ?? project.updatedAt,
      };
    }

    let tracker = mockRunProgressMap.get(runId);
    if (!tracker) {
      tracker = {
        projectId,
        runId,
        pollCount: 1,
        shouldFail: false,
        createdAt: project.createdAt,
      };
      mockRunProgressMap.set(runId, tracker);
    }

    tracker.pollCount += 1;
    const state = buildStepsForPoll(tracker.pollCount, tracker.shouldFail);
    const now = new Date().toISOString();

    if (state.status === 'failed') {
      project.status = 'failed';
      project.runStatus = 'failed';
      project.updatedAt = now;
      saveProjectsToStorage(projects);

      return {
        runId,
        projectId,
        status: 'failed',
        currentStep: state.currentStep,
        steps: state.steps,
        error: {
          code: 'GENERATION_FAILED',
          message:
            'Mock failure triggered during pipeline execution. Use Retry to restart the run.',
          failedStep: state.currentStep ?? undefined,
        },
        createdAt: tracker.createdAt,
        updatedAt: now,
      };
    }

    if (state.status === 'completed') {
      project.status = 'ready';
      project.runStatus = 'completed';
      project.result = synthesizeMockResult(project.businessBrief);
      project.updatedAt = now;
      project.completedAt = now;
      saveProjectsToStorage(projects);
    } else {
      project.runStatus = state.status;
      project.updatedAt = now;
      saveProjectsToStorage(projects);
    }

    return {
      runId,
      projectId,
      status: state.status,
      currentStep: state.currentStep,
      steps: state.steps,
      createdAt: tracker.createdAt,
      updatedAt: now,
      ...(state.status === 'completed' ? { completedAt: now } : {}),
    };
  },

  async getBrandProject(projectId: string): Promise<BrandProjectDetail> {
    await delay(220);
    const projects = loadProjectsFromStorage();
    const project = projects.find((p) => p.projectId === projectId);

    if (!project) {
      throw new ApiError({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: `Brand project '${projectId}' was not found.`,
      });
    }

    return project;
  },

  async createBrandRevision(): Promise<BrandRevisionResponse> {
    throw new ApiError({
      statusCode: 501,
      code: 'INTERNAL_ERROR',
      message:
        'Targeted refinement (Sprint 4) is planned and not simulated until backend support is implemented.',
    });
  },
};
