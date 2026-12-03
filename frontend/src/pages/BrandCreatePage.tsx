import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Palette,
  Sparkles,
  Target,
} from 'lucide-react';
import { ApiError, brandService } from '../services/brandService';
import {
  BRIEF_LIMITS,
  businessBriefSchema,
  normalizeBusinessBrief,
  type BusinessBriefFormValues,
} from '../utils/validation';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  TagInput,
  Textarea,
} from '../components/ui';

const TONE_SUGGESTIONS = [
  'trustworthy',
  'energetic',
  'accessible',
  'minimalist',
  'authoritative',
  'warm',
  'playful',
  'refined',
];

const VALUE_SUGGESTIONS = [
  'transparency',
  'sustainability',
  'craftsmanship',
  'innovation',
  'accessibility',
  'reliability',
];

const KNOWN_FORM_FIELDS = new Set<keyof BusinessBriefFormValues>([
  'businessName',
  'description',
  'industry',
  'targetAudience',
  'tonePreferences',
  'valuesKeywords',
  'knownCompetitors',
  'colourPreferences',
  'colourAvoid',
  'practicalConstraints',
]);

export function BrandCreatePage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ApiError | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BusinessBriefFormValues>({
    resolver: zodResolver(businessBriefSchema),
    mode: 'onBlur',
    defaultValues: {
      businessName: '',
      description: '',
      industry: '',
      targetAudience: '',
      tonePreferences: [],
      valuesKeywords: [],
      knownCompetitors: [],
      colourPreferences: [],
      colourAvoid: [],
      practicalConstraints: [],
    },
  });

  const [
    businessNameVal,
    descriptionVal,
    industryVal,
    targetAudienceVal,
    tonePrefsVal,
  ] = useWatch({
    control,
    name: [
      'businessName',
      'description',
      'industry',
      'targetAudience',
      'tonePreferences',
    ],
  });

  const industryOk =
    (industryVal ?? '').trim().length >= BRIEF_LIMITS.industryMin;
  const descriptionOk =
    (descriptionVal ?? '').trim().length >= BRIEF_LIMITS.descriptionMin;
  const audienceOk =
    (targetAudienceVal ?? '').trim().length >= BRIEF_LIMITS.targetAudienceMin;

  async function onSubmit(values: BusinessBriefFormValues) {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const normalizedBrief = normalizeBusinessBrief(values);
      const response = await brandService.createBrandProject(normalizedBrief);

      navigate(
        `/brands/${encodeURIComponent(response.projectId)}/generating?runId=${encodeURIComponent(response.runId)}`,
        {
          replace: true,
        },
      );
    } catch (err) {
      const apiError =
        err instanceof ApiError
          ? err
          : new ApiError({
              statusCode: 500,
              code: 'INTERNAL_ERROR',
              message: 'Failed to submit business brief.',
            });

      if (apiError.details && apiError.details.length > 0) {
        for (const detail of apiError.details) {
          const rootField = detail.field.split('.')[0] as keyof BusinessBriefFormValues;
          if (KNOWN_FORM_FIELDS.has(rootField)) {
            setError(rootField, { type: 'server', message: detail.issue });
          }
        }
      }

      setSubmitError(apiError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      {/* Studio Header */}
      <div className="mb-8 border-b border-white/[0.07] pb-6">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#9BA0C0] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </button>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Business Brief Studio
            </h1>
            <p className="mt-1.5 text-sm text-[#9BA0C0]">
              Define your business context, tone preferences, and visual
              constraints to launch the multi-agent pipeline.
            </p>
          </div>
          <Badge variant="accent" dot>
            Structured Brief Intake
          </Badge>
        </div>
      </div>

      {submitError && (
        <div className="mb-6">
          <ErrorState
            title="Could not start brand generation"
            message={submitError.message}
            code={submitError.code}
            requestId={submitError.requestId}
          />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_290px] lg:items-start">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          {/* Section 01 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 font-mono text-xs font-semibold text-[#A78BFA] ring-1 ring-violet-400/25">
                  01
                </span>
                <div>
                  <CardTitle>Core Business Context</CardTitle>
                  <CardDescription>
                    Foundational details consumed by the Discovery and Strategy agents
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Business Name (Optional)"
                  placeholder="e.g., MilletCraft"
                  currentLength={(businessNameVal ?? '').trim().length}
                  maxLength={BRIEF_LIMITS.businessNameMax}
                  hint={`Optional (${BRIEF_LIMITS.businessNameMin}–${BRIEF_LIMITS.businessNameMax} chars if entered). Leave blank for name suggestions.`}
                  error={errors.businessName?.message}
                  {...register('businessName')}
                />

                <Input
                  label="Industry"
                  requiredMark
                  placeholder="e.g., Food and Beverage, FinTech SaaS"
                  currentLength={(industryVal ?? '').trim().length}
                  maxLength={BRIEF_LIMITS.industryMax}
                  hint={`${BRIEF_LIMITS.industryMin}–${BRIEF_LIMITS.industryMax} characters`}
                  error={errors.industry?.message}
                  {...register('industry')}
                />
              </div>

              <Textarea
                label="Business & Product Description"
                requiredMark
                rows={4}
                placeholder="Describe what your business offers, key differentiators, and the problem you solve..."
                currentLength={(descriptionVal ?? '').trim().length}
                minLength={BRIEF_LIMITS.descriptionMin}
                maxLength={BRIEF_LIMITS.descriptionMax}
                hint={`Required (${BRIEF_LIMITS.descriptionMin}–${BRIEF_LIMITS.descriptionMax} characters)`}
                error={errors.description?.message}
                {...register('description')}
              />

              <Textarea
                label="Target Audience"
                requiredMark
                rows={2}
                placeholder="e.g., Health-conscious urban professionals in India aged 24–40 seeking convenient workday protein"
                currentLength={(targetAudienceVal ?? '').trim().length}
                minLength={BRIEF_LIMITS.targetAudienceMin}
                maxLength={BRIEF_LIMITS.targetAudienceMax}
                hint={`Required (${BRIEF_LIMITS.targetAudienceMin}–${BRIEF_LIMITS.targetAudienceMax} characters)`}
                error={errors.targetAudience?.message}
                {...register('targetAudience')}
              />
            </CardContent>
          </Card>

          {/* Section 02 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/25">
                  <Target className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle>Brand Direction & Positioning</CardTitle>
                  <CardDescription>
                    Voice descriptors, values, and competitor references
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <Controller
                name="tonePreferences"
                control={control}
                render={({ field }) => (
                  <TagInput
                    label="Tone Preferences"
                    value={field.value}
                    onChange={field.onChange}
                    maxTags={BRIEF_LIMITS.tonePreferencesMax}
                    maxItemLength={BRIEF_LIMITS.tagItemMaxLength}
                    suggestions={TONE_SUGGESTIONS}
                    placeholder="Add up to 5 tone descriptors (press Enter)"
                    hint={`Up to ${BRIEF_LIMITS.tonePreferencesMax} values allowed.`}
                    error={errors.tonePreferences?.message}
                  />
                )}
              />

              <Controller
                name="valuesKeywords"
                control={control}
                render={({ field }) => (
                  <TagInput
                    label="Values Keywords"
                    value={field.value}
                    onChange={field.onChange}
                    maxTags={BRIEF_LIMITS.tagListMax}
                    maxItemLength={BRIEF_LIMITS.tagItemMaxLength}
                    suggestions={VALUE_SUGGESTIONS}
                    placeholder="Add core brand values (e.g., transparency, craft)"
                    hint="Keywords representing what the brand stands for."
                    error={errors.valuesKeywords?.message}
                  />
                )}
              />

              <Controller
                name="knownCompetitors"
                control={control}
                render={({ field }) => (
                  <TagInput
                    label="Known Competitors"
                    value={field.value}
                    onChange={field.onChange}
                    maxTags={BRIEF_LIMITS.tagListMax}
                    maxItemLength={BRIEF_LIMITS.tagItemMaxLength}
                    placeholder="Add competitor names if known"
                    hint="Optional competitor names to guide positioning differentiation."
                    error={errors.knownCompetitors?.message}
                  />
                )}
              />
            </CardContent>
          </Card>

          {/* Section 03 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-[#A78BFA] ring-1 ring-violet-400/25">
                  <Palette className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle>Visual Preferences & Constraints</CardTitle>
                  <CardDescription>
                    Palette direction and real-world design constraints for the Visual Identity agent
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Controller
                  name="colourPreferences"
                  control={control}
                  render={({ field }) => (
                    <TagInput
                      label="Colour Preferences"
                      value={field.value}
                      onChange={field.onChange}
                      maxTags={BRIEF_LIMITS.tagListMax}
                      maxItemLength={BRIEF_LIMITS.tagItemMaxLength}
                      placeholder="e.g., warm terracotta, forest green"
                      hint="Preferred hues or colour moods."
                      error={errors.colourPreferences?.message}
                    />
                  )}
                />

                <Controller
                  name="colourAvoid"
                  control={control}
                  render={({ field }) => (
                    <TagInput
                      label="Colours to Avoid"
                      value={field.value}
                      onChange={field.onChange}
                      maxTags={BRIEF_LIMITS.tagListMax}
                      maxItemLength={BRIEF_LIMITS.tagItemMaxLength}
                      placeholder="e.g., neon pink, clinical blue"
                      hint="Colours excluded from the generated palette."
                      error={errors.colourAvoid?.message}
                    />
                  )}
                />
              </div>

              <Controller
                name="practicalConstraints"
                control={control}
                render={({ field }) => (
                  <TagInput
                    label="Practical Constraints"
                    value={field.value}
                    onChange={field.onChange}
                    maxTags={BRIEF_LIMITS.tagListMax}
                    maxItemLength={BRIEF_LIMITS.tagItemMaxLength}
                    placeholder="e.g., Legible at 24px favicon size, high-contrast packaging"
                    hint="Channel, packaging, accessibility, or domain constraints."
                    error={errors.practicalConstraints?.message}
                  />
                )}
              />
            </CardContent>
          </Card>

          <div className="flex flex-col-reverse items-stretch justify-between gap-3 pt-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || submitting}
              onClick={() => navigate('/dashboard')}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              size="lg"
              loading={isSubmitting || submitting}
              disabled={isSubmitting || submitting}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              {isSubmitting || submitting
                ? 'Submitting Brief...'
                : 'Generate Brand Identity'}
            </Button>
          </div>
        </form>

        {/* Studio Checklist Rail */}
        <aside className="lg:sticky lg:top-8">
          <Card glow>
            <CardHeader className="py-4">
              <CardTitle className="text-sm">Brief Readiness</CardTitle>
              <CardDescription className="text-xs">
                Required fields for pipeline validation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {[
                {
                  label: 'Industry (2–60 chars)',
                  done: industryOk,
                },
                {
                  label: 'Description (30–2000 chars)',
                  done: descriptionOk,
                },
                {
                  label: 'Target Audience (10–500 chars)',
                  done: audienceOk,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#111426]/80 px-3 py-2.5"
                >
                  <span
                    className={
                      item.done ? 'text-slate-100' : 'text-[#8D92B5]'
                    }
                  >
                    {item.label}
                  </span>
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-white/20" />
                  )}
                </div>
              ))}

              <div className="border-t border-white/[0.06] pt-3 text-[11px] leading-relaxed text-[#8489AB]">
                <p>
                  <strong className="text-slate-300">Tone slots used:</strong>{' '}
                  {(tonePrefsVal ?? []).length}/{BRIEF_LIMITS.tonePreferencesMax}
                </p>
                <p className="mt-1">
                  All whitespace is automatically trimmed before submission to{' '}
                  <code className="text-[#A78BFA]">POST /brand-projects</code>.
                </p>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
