import {
  type HydratedDocument,
  type InferSchemaType,
  Schema,
  model,
} from "mongoose";
import {
  businessBriefSchema,
  runErrorSchema,
  runStepSchema,
} from "./common.schema";

/**
 * One generation attempt for a project. `inputSnapshot` is immutable so a run
 * can always be reproduced even if the project brief later changes.
 *
 * `result` stores the exact camelCase BrandIdentityResult returned by the AI
 * engine, including its embedded consistency validation report.
 */
const brandRunSchema = new Schema(
  {
    projectId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: [
        "queued",
        "running",
        "completed",
        "completed_with_warnings",
        "failed",
      ],
      default: "queued",
    },
    currentStep: { type: String, default: null },
    steps: { type: [runStepSchema], default: [] },
    requestId: { type: String, trim: true, default: "" },
    inputSnapshot: {
      type: businessBriefSchema,
      required: true,
    },
    options: {
      enableResearch: { type: Boolean, default: true },
      maxRefinementAttempts: { type: Number, min: 0, max: 3, default: 2 },
    },
    result: {
      type: Schema.Types.Mixed,
      default: null,
    },
    execution: {
      type: Schema.Types.Mixed,
      default: null,
    },
    error: {
      type: runErrorSchema,
      default: null,
    },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "brandRuns",
  },
);

// Project run history.
brandRunSchema.index({ projectId: 1, createdAt: -1 });
// Operational lookup of active/failed runs.
brandRunSchema.index({ status: 1, createdAt: -1 });

export type BrandRun = InferSchemaType<typeof brandRunSchema>;
export type BrandRunDocument = HydratedDocument<BrandRun>;

export const BrandRunModel = model<BrandRun>("BrandRun", brandRunSchema);
