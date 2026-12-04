import {
  type HydratedDocument,
  type InferSchemaType,
  Schema,
  model,
} from "mongoose";
import { businessBriefSchema } from "./common.schema";

/**
 * A user's brand project: the durable container for a business brief and its
 * generation runs.
 */
const brandProjectSchema = new Schema(
  {
    // Nullable for guest MVP; a users collection is only created once auth lands.
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    businessBrief: {
      type: businessBriefSchema,
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "generating", "ready", "failed"],
      default: "draft",
    },
    latestRunId: {
      type: String,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "brandProjects",
  },
);

// Dashboard lookup: a user's projects, most recently updated first.
brandProjectSchema.index({ ownerId: 1, updatedAt: -1 });

export type BrandProject = InferSchemaType<typeof brandProjectSchema>;
export type BrandProjectDocument = HydratedDocument<BrandProject>;

export const BrandProjectModel = model<BrandProject>(
  "BrandProject",
  brandProjectSchema,
);
