import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Palette,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { ApiError, brandService } from '../services/brandService';
import type { BrandProjectDetail, ProjectStatus } from '../types/brand';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Spinner,
} from '../components/ui';
import {
  DiscoveryCard,
  LogoConceptCard,
  MarketResearchCard,
  PaletteSwatches,
  RefinementPanel,
  StrategyCard,
  TypographyPreview,
  ValidationReport,
} from '../components/brand';

const STATUS_META: Record<
  ProjectStatus,
  { label: string; variant: 'neutral' | 'info' | 'success' | 'danger' }
> = {
  draft: { label: 'Draft', variant: 'neutral' },
  generating: { label: 'Generating', variant: 'info' },
  ready: { label: 'Ready', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
};

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d);
}

export function BrandResultsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<BrandProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!projectId) return;

    async function load() {
      try {
        const detail = await brandService.getBrandProject(projectId!);
        if (cancelled) return;
        setProject(detail);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err
            : new ApiError({
                statusCode: 500,
                code: 'INTERNAL_ERROR',
                message: 'Unable to load brand results.',
              }),
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [projectId, reloadTick]);

  function handleRetryLoad() {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-10">
        <div className="surface-card flex min-h-[340px] flex-col items-center justify-center rounded-2xl">
          <Spinner size="lg" label="Loading brand identity presentation..." />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-10">
        <ErrorState
          title="Unable to load brand project"
          message={error?.message ?? 'Brand project could not be found.'}
          code={error?.code}
          requestId={error?.requestId}
          onRetry={handleRetryLoad}
          secondaryAction={
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/dashboard')}
            >
              Back to Dashboard
            </Button>
          }
        />
      </div>
    );
  }

  // Never display incomplete AI output as final results
  if (
    project.status === 'generating' ||
    (project.status === 'draft' && !project.result)
  ) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-10">
        <Card glow>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{project.name}</CardTitle>
              <Badge variant="info" dot>
                Generation In Progress
              </Badge>
            </div>
            <CardDescription>
              Brand presentation is hidden until all multi-agent pipeline steps finish.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <Spinner label="Waiting for pipeline completion..." />
            <div className="flex items-center gap-2.5">
              {project.latestRunId && (
                <Button
                  size="sm"
                  onClick={() =>
                    navigate(
                      `/brands/${encodeURIComponent(project.projectId)}/generating?runId=${encodeURIComponent(project.latestRunId!)}`,
                    )
                  }
                >
                  Open Progress Monitor
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/dashboard')}
              >
                Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (project.status === 'failed' || !project.result) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-10">
        <ErrorState
          title={`${project.name} — Generation Incomplete`}
          message="This brand generation run failed or has no completed output yet. Review your brief or create a fresh generation run."
          code="GENERATION_FAILED"
          secondaryAction={
            <div className="flex flex-wrap gap-2">
              {project.latestRunId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    navigate(
                      `/brands/${encodeURIComponent(project.projectId)}/generating?runId=${encodeURIComponent(project.latestRunId!)}`,
                    )
                  }
                >
                  View Run Status
                </Button>
              )}
              <Button size="sm" onClick={() => navigate('/brands/new')}>
                Create New Brief
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const { result, businessBrief } = project;
  const statusMeta = STATUS_META[project.status] ?? STATUS_META.ready;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      {/* Agency Presentation Cover Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#171B30] via-[#111426] to-[#171B30] p-6 shadow-[0_24px_70px_-30px_rgba(139,92,246,0.35)] sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#8B5CF6]/15 blur-[90px]"
        />

        <div className="relative">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9BA0C0] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Dashboard
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="accent" dot>
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Brand Identity Presentation
                </Badge>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                <Badge variant="neutral">{businessBrief.industry}</Badge>
              </div>

              <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {project.name}
              </h1>

              {result.strategy.taglines[0] && (
                <p className="max-w-2xl text-base italic text-[#C4B5FD]">
                  &ldquo;{result.strategy.taglines[0]}&rdquo;
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-[#7C81A6]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Completed {formatDate(project.completedAt ?? project.updatedAt)}
                </span>
                {project.latestRunId && (
                  <span className="font-mono">Run: {project.latestRunId}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Mini Colour Signature Preview */}
              <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#090B16]/80 p-2">
                {result.visualIdentity.palette.map((swatch, idx) => (
                  <span
                    key={`${swatch.hex}-${idx}`}
                    title={`${swatch.name} (${swatch.hex})`}
                    className="h-6 w-6 rounded-md ring-1 ring-white/15"
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/brands/new')}
                leftIcon={<PlusCircle className="h-4 w-4" />}
              >
                New Brand Project
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Section Quick-Jump Bar */}
      <nav
        aria-label="Brand results sections"
        className="glass-panel sticky top-16 z-20 mt-6 flex flex-wrap gap-2 rounded-2xl border border-white/[0.07] p-2.5 lg:top-4"
      >
        {[
          { href: '#discovery', label: '01 Discovery' },
          { href: '#market-research', label: '02 Market Research' },
          { href: '#strategy', label: '03 Brand Strategy' },
          { href: '#visual-identity', label: '04 Visual Identity' },
          { href: '#validation', label: '05 Validation' },
        ].map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="rounded-xl px-3.5 py-1.5 text-xs font-medium text-[#B4B8D4] transition-colors hover:bg-violet-500/18 hover:text-white"
          >
            {link.label}
          </a>
        ))}
      </nav>

      {/* Presentation Sections */}
      <div className="mt-8 space-y-8">
        <section id="discovery" className="scroll-mt-24">
          <DiscoveryCard discovery={result.discovery} />
        </section>

        <section id="market-research" className="scroll-mt-24">
          <MarketResearchCard research={result.marketResearch} />
        </section>

        <section id="strategy" className="scroll-mt-24">
          <StrategyCard strategy={result.strategy} />
        </section>

        <section id="visual-identity" className="scroll-mt-24">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/25">
                    <Palette className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <CardTitle className="text-lg">
                      04 · Visual Identity System
                    </CardTitle>
                    <CardDescription>
                      HEX colour palette, typography specimen pairings, written logo concept brief, and UI style rules
                    </CardDescription>
                  </div>
                </div>
                <Badge variant="accent">Visual Identity Agent</Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-7">
              <PaletteSwatches
                palette={result.visualIdentity.palette}
                colourRationale={result.visualIdentity.colourRationale}
              />

              <TypographyPreview
                typography={result.visualIdentity.typography}
                brandName={project.name}
              />

              <LogoConceptCard
                logoConcept={result.visualIdentity.logoConcept}
                imageryStyle={result.visualIdentity.imageryStyle}
                uiStyleGuidelines={result.visualIdentity.uiStyleGuidelines}
              />
            </CardContent>
          </Card>
        </section>

        <section id="validation" className="scroll-mt-24">
          <ValidationReport validation={result.validation} />
        </section>

        <section id="refinement" className="scroll-mt-24">
          <RefinementPanel />
        </section>

        {/* Submitted Business Brief Snapshot */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
              <CardTitle className="text-base">
                Submitted Business Brief Reference
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid gap-5 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-[#111426]/80 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#7C81A6]">
                Description
              </p>
              <p className="mt-2 leading-relaxed text-[#D1D5EB]">
                {businessBrief.description}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-[#111426]/80 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#7C81A6]">
                Target Audience
              </p>
              <p className="mt-2 leading-relaxed text-[#D1D5EB]">
                {businessBrief.targetAudience}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
