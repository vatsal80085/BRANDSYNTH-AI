import { z } from "zod";
import { AppError } from "../utils/errors";

/**
 * Request validators mirrored from `frontend/src/utils/validation.ts`.
 * Boundaries and messages intentionally match the Brief Studio form so the
 * server rejects exactly what the browser would.
 */
export const BRIEF_LIMITS = {
  businessNameMin: 2,
  businessNameMax: 80,
  descriptionMin: 30,
  descriptionMax: 2000,
  industryMin: 2,
  industryMax: 60,
  targetAudienceMin: 10,
  targetAudienceMax: 500,
  tonePreferencesMax: 5,
  tagListMax: 10,
  tagItemMaxLength: 80,
} as const;

const tagArraySchema = (maxItems: number, label: string) =>
  z
    .array(
      z
        .string()
        .trim()
        .min(1, `${label} items cannot be empty.`)
        .max(
          BRIEF_LIMITS.tagItemMaxLength,
          `Each ${label.toLowerCase()} item must be at most ${BRIEF_LIMITS.tagItemMaxLength} characters.`,
        ),
    )
    .max(maxItems, `You can add at most ${maxItems} ${label.toLowerCase()} values.`);

export const businessBriefSchema = z.strictObject({
  businessName: z
    .string()
    .trim()
    .refine(
      (value) =>
        value.length === 0 ||
        (value.length >= BRIEF_LIMITS.businessNameMin &&
          value.length <= BRIEF_LIMITS.businessNameMax),
      {
        message: `Business name must be between ${BRIEF_LIMITS.businessNameMin} and ${BRIEF_LIMITS.businessNameMax} characters when provided.`,
      },
    )
    .optional(),
  description: z
    .string()
    .trim()
    .min(
      BRIEF_LIMITS.descriptionMin,
      `Business description must be at least ${BRIEF_LIMITS.descriptionMin} characters.`,
    )
    .max(
      BRIEF_LIMITS.descriptionMax,
      `Business description must be at most ${BRIEF_LIMITS.descriptionMax} characters.`,
    ),
  industry: z
    .string()
    .trim()
    .min(
      BRIEF_LIMITS.industryMin,
      `Industry must be at least ${BRIEF_LIMITS.industryMin} characters.`,
    )
    .max(
      BRIEF_LIMITS.industryMax,
      `Industry must be at most ${BRIEF_LIMITS.industryMax} characters.`,
    ),
  targetAudience: z
    .string()
    .trim()
    .min(
      BRIEF_LIMITS.targetAudienceMin,
      `Target audience must be at least ${BRIEF_LIMITS.targetAudienceMin} characters.`,
    )
    .max(
      BRIEF_LIMITS.targetAudienceMax,
      `Target audience must be at most ${BRIEF_LIMITS.targetAudienceMax} characters.`,
    ),
  tonePreferences: tagArraySchema(
    BRIEF_LIMITS.tonePreferencesMax,
    "Tone preferences",
  ).default([]),
  valuesKeywords: tagArraySchema(
    BRIEF_LIMITS.tagListMax,
    "Values keywords",
  ).default([]),
  knownCompetitors: tagArraySchema(
    BRIEF_LIMITS.tagListMax,
    "Known competitors",
  ).default([]),
  colourPreferences: tagArraySchema(
    BRIEF_LIMITS.tagListMax,
    "Colour preferences",
  ).default([]),
  colourAvoid: tagArraySchema(
    BRIEF_LIMITS.tagListMax,
    "Colours to avoid",
  ).default([]),
  practicalConstraints: tagArraySchema(
    BRIEF_LIMITS.tagListMax,
    "Practical constraints",
  ).default([]),
});

export type ValidatedBusinessBrief = z.infer<typeof businessBriefSchema>;

/** POST /api/v1/brand-projects accepts the brief directly (frontend contract). */
export const createProjectSchema = businessBriefSchema;

export const generationOptionsSchema = z
  .strictObject({
    enableResearch: z.boolean().default(true),
    maxRefinementAttempts: z.number().int().min(0).max(3).default(2),
  })
  .default({ enableResearch: true, maxRefinementAttempts: 2 });

/**
 * Parse an unknown request body with a zod schema and convert failures into the
 * shared AppError / VALIDATION_ERROR envelope with field-level details.
 */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body ?? {});

  if (!result.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      400,
      "Request validation failed.",
      result.error.issues.map((issue) => ({
        field: issue.path.length ? issue.path.join(".") : "body",
        issue: issue.message,
      })),
    );
  }

  return result.data;
}
