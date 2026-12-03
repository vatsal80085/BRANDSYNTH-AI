import { z } from 'zod';
import type { BusinessBrief } from '../types/brand';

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

export function cleanTagList(values: string[], maxItems: number): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= maxItems) break;
  }

  return cleaned;
}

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

export const businessBriefSchema = z.object({
  businessName: z
    .string()
    .trim()
    .refine(
      (val) =>
        val.length === 0 ||
        (val.length >= BRIEF_LIMITS.businessNameMin &&
          val.length <= BRIEF_LIMITS.businessNameMax),
      {
        message: `Business name must be between ${BRIEF_LIMITS.businessNameMin} and ${BRIEF_LIMITS.businessNameMax} characters when provided.`,
      },
    ),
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
    'Tone preferences',
  ),
  valuesKeywords: tagArraySchema(BRIEF_LIMITS.tagListMax, 'Values keywords'),
  knownCompetitors: tagArraySchema(BRIEF_LIMITS.tagListMax, 'Known competitors'),
  colourPreferences: tagArraySchema(BRIEF_LIMITS.tagListMax, 'Colour preferences'),
  colourAvoid: tagArraySchema(BRIEF_LIMITS.tagListMax, 'Colours to avoid'),
  practicalConstraints: tagArraySchema(
    BRIEF_LIMITS.tagListMax,
    'Practical constraints',
  ),
});

export type BusinessBriefFormValues = z.infer<typeof businessBriefSchema>;

export function normalizeBusinessBrief(
  values: BusinessBriefFormValues,
): BusinessBrief {
  const trimmedName = values.businessName.trim();
  return {
    ...(trimmedName ? { businessName: trimmedName } : {}),
    description: values.description.trim(),
    industry: values.industry.trim(),
    targetAudience: values.targetAudience.trim(),
    tonePreferences: cleanTagList(
      values.tonePreferences,
      BRIEF_LIMITS.tonePreferencesMax,
    ),
    valuesKeywords: cleanTagList(
      values.valuesKeywords,
      BRIEF_LIMITS.tagListMax,
    ),
    knownCompetitors: cleanTagList(
      values.knownCompetitors,
      BRIEF_LIMITS.tagListMax,
    ),
    colourPreferences: cleanTagList(
      values.colourPreferences,
      BRIEF_LIMITS.tagListMax,
    ),
    colourAvoid: cleanTagList(values.colourAvoid, BRIEF_LIMITS.tagListMax),
    practicalConstraints: cleanTagList(
      values.practicalConstraints,
      BRIEF_LIMITS.tagListMax,
    ),
  };
}
