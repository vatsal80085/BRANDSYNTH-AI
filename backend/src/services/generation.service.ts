import type { Env } from "../config/env";
import type {
  BusinessBrief,
  ExecutionMetadata,
  GenerationOptions,
  LangGraphStepKey,
  RunStatus,
  RunStepState,
} from "../types";
import { AppError } from "../utils/errors";
import { generateBrand } from "./ai.service";
import { projectRepository, runRepository } from "./project.repository";

export interface PipelineStepDefinition {
  key: LangGraphStepKey;
  label: string;
  description: string;
}

/** Same labels/order the browser renders on the generation progress page. */
export const PIPELINE_STEPS: PipelineStepDefinition[] = [
  {
    key: "validate_brief",
    label: "Validate Brief",
    description: "Checking required fields, lengths, and normalized tags.",
  },
  {
    key: "discovery",
    label: "Brand Discovery",
    description: "Deriving the business profile, audience, and brand values.",
  },
  {
    key: "market_research",
    label: "Market Research",
    description: "Scanning category context and competitor positioning.",
  },
  {
    key: "brand_strategy",
    label: "Brand Strategy",
    description: "Building positioning, promise, voice, and taglines.",
  },
  {
    key: "visual_identity",
    label: "Visual Identity",
    description: "Selecting palette, typography, and logo direction.",
  },
  {
    key: "consistency_validator",
    label: "Consistency Validation",
    description:
      "Auditing WCAG AA contrast, HEX validity, and brief-to-output alignment.",
  },
  {
    key: "assemble_output",
    label: "Assemble Output",
    description: "Packaging the validated brand identity package.",
  },
];

function initialSteps(): RunStepState[] {
  return PIPELINE_STEPS.map((step, index) => ({
    ...step,
    status: index === 0 ? "completed" : index === 1 ? "active" : "pending",
  }));
}

function completedSteps(execution: ExecutionMetadata | null): RunStepState[] {
  if (execution?.steps && execution.steps.length > 0) {
    return execution.steps;
  }
  return PIPELINE_STEPS.map((step) => ({
    ...step,
    status: "completed",
    durationMs: execution?.durationMs,
  }));
}

export interface StartGenerationInput {
  projectId: string;
  runId: string;
  requestId: string;
  brief: BusinessBrief;
  options: GenerationOptions;
}

/**
 * Fire-and-forget async job. The HTTP layer returns 202 immediately and the
 * browser polls GET /brand-projects/:projectId/runs/:runId for progress.
 */
export function startGeneration(
  config: Env,
  input: StartGenerationInput,
): void {
  void executeGeneration(config, input);
}

async function executeGeneration(
  config: Env,
  input: StartGenerationInput,
): Promise<void> {
  const { projectId, runId, requestId, brief, options } = input;
  const startedAt = new Date().toISOString();

  try {
    await runRepository.update(runId, {
      status: "running",
      currentStep: "discovery",
      steps: initialSteps(),
      updatedAt: startedAt,
    });

    const ai = await generateBrand(config, requestId, {
      runId,
      projectId,
      brief,
      options,
    });

    const completedAt = new Date().toISOString();
    const finalStatus: RunStatus =
      ai.status === "failed" ? "failed" : ai.status;

    await runRepository.update(runId, {
      status: finalStatus,
      currentStep: null,
      steps: completedSteps(ai.execution),
      result: ai.result,
      execution: ai.execution,
      error:
        finalStatus === "failed"
          ? {
              code: "GENERATION_FAILED",
              message: "The AI engine could not complete brand generation.",
            }
          : null,
      completedAt,
      updatedAt: completedAt,
    });

    await projectRepository.update(projectId, {
      businessBrief: brief,
      status: finalStatus === "failed" ? "failed" : "ready",
      completedAt,
      updatedAt: completedAt,
    });
  } catch (error) {
    const completedAt = new Date().toISOString();
    const appError =
      error instanceof AppError
        ? error
        : new AppError("GENERATION_FAILED", 500);

    console.error(`Brand generation failed for run ${runId}:`, appError.message);

    try {
      await runRepository.update(runId, {
        status: "failed",
        currentStep: null,
        steps: PIPELINE_STEPS.map((step, index) => ({
          ...step,
          status: index === 0 ? "completed" : index === 1 ? "failed" : "pending",
        })),
        error: {
          code: appError.code,
          message: appError.message,
          failedStep: "discovery",
        },
        completedAt,
        updatedAt: completedAt,
      });

      await projectRepository.update(projectId, {
        status: "failed",
        completedAt,
        updatedAt: completedAt,
      });
    } catch (persistError) {
      console.error(
        `Failed to persist generation failure for run ${runId}:`,
        persistError,
      );
    }
  }
}
