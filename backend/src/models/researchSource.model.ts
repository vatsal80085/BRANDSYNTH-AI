import {
  type HydratedDocument,
  type InferSchemaType,
  Schema,
  model,
} from "mongoose";

/**
 * A source backing research claims for a run. Only used once source-backed
 * research is implemented (`enableResearch`).
 */
const researchSourceSchema = new Schema(
  {
    runId: {
      type: Schema.Types.ObjectId,
      ref: "BrandRun",
      required: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      match: [/^https?:\/\/\S+$/i, "url must be an absolute http(s) URL"],
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    publisher: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    retrievedAt: {
      type: Date,
      default: Date.now,
    },
    claimIds: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: false,
    versionKey: false,
    collection: "researchSources",
  },
);

// Look up all sources for a run.
researchSourceSchema.index({ runId: 1 });
// Prevent storing the same URL twice for the same run.
researchSourceSchema.index({ runId: 1, url: 1 }, { unique: true });

export type ResearchSource = InferSchemaType<typeof researchSourceSchema>;
export type ResearchSourceDocument = HydratedDocument<ResearchSource>;

export const ResearchSourceModel = model<ResearchSource>(
  "ResearchSource",
  researchSourceSchema,
);
