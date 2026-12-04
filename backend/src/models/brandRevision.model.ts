import {
  type HydratedDocument,
  type InferSchemaType,
  Schema,
  model,
} from "mongoose";

/**
 * An immutable snapshot of one refined component of a run (for example the
 * palette or the taglines), capturing both the previous and new values.
 */
const brandRevisionSchema = new Schema(
  {
    runId: {
      type: Schema.Types.ObjectId,
      ref: "BrandRun",
      required: true,
    },
    component: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    userFeedback: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    previousValue: {
      type: Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
    collection: "brandRevisions",
  },
);

// Revision history for a run.
brandRevisionSchema.index({ runId: 1, createdAt: -1 });

export type BrandRevision = InferSchemaType<typeof brandRevisionSchema>;
export type BrandRevisionDocument = HydratedDocument<BrandRevision>;

export const BrandRevisionModel = model<BrandRevision>(
  "BrandRevision",
  brandRevisionSchema,
);
