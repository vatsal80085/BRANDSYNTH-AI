import { Schema } from "mongoose";

/**
 * Shared Mongoose sub-schemas.
 *
 * Shapes mirror the validated brief from `frontend/src/utils/validation.ts` and
 * the camelCase result emitted by the FastAPI engine. Deeply nested generated
 * content is stored as mixed JSON so a new agent field can ship without a
 * migration, while the durable, queryable fields stay strictly typed.
 */

const MAX_TAG_ITEMS = 10;

function tagList(maxItems: number, label: string) {
  return {
    type: [String],
    default: [] as string[],
    validate: {
      validator: (value: string[] | null | undefined) =>
        Array.isArray(value) && value.length <= maxItems,
      message: `${label} can contain at most ${maxItems} items`,
    },
  };
}

export const businessBriefSchema = new Schema(
  {
    businessName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: undefined,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 30,
      maxlength: 2000,
    },
    industry: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    targetAudience: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 500,
    },
    tonePreferences: tagList(5, "tonePreferences"),
    valuesKeywords: tagList(MAX_TAG_ITEMS, "valuesKeywords"),
    knownCompetitors: tagList(MAX_TAG_ITEMS, "knownCompetitors"),
    colourPreferences: tagList(MAX_TAG_ITEMS, "colourPreferences"),
    colourAvoid: tagList(MAX_TAG_ITEMS, "colourAvoid"),
    practicalConstraints: tagList(MAX_TAG_ITEMS, "practicalConstraints"),
  },
  { _id: false },
);

export const runStepSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      required: true,
      enum: ["pending", "active", "completed", "failed", "skipped"],
      default: "pending",
    },
    durationMs: { type: Number, min: 0, default: null },
  },
  { _id: false },
);

export const runErrorSchema = new Schema(
  {
    code: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    failedStep: { type: String, trim: true, default: null },
  },
  { _id: false },
);
