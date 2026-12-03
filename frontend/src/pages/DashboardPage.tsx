import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Layers,
  PlusCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { ApiError, brandService } from '../services/brandService';
import type {
  BrandProjectSummary,
  ProjectStatus,
  ValidationOverallStatus,
} from '../types/brand';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Spinner,
} from '../components/ui';

const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; variant: 'neutral' | 'info' | 'success' | 'danger' }
> = {
  draft: { label: 'Draft', variant: 'neutral' },
  generating: { label: 'Generating', variant: 'info' },
  ready: { label: 'Ready', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
};

const VALIDATION_META: Record<
  ValidationOverallStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' }
> = {
  pass: { label: 'Pass', variant: 'success' },
  warn: { label: 'Warnings', variant: 'warning' },
  fail: { label: 'Fail', variant: 'danger' },
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<BrandProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const items = await brandService.listBrandProjects();
        if (cancelled) return;
        setProjects(items);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err
            : new ApiError({
                statusCode: 500,
                code: 'INTERNAL_ERROR',
                message: 'Failed to load brand projects.',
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
  }, [reloadTick]);

  function handleRefresh() {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }

  const sortedProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      const timeA = new Date(a.createdAt || a.updatedAt).getTime();
      const timeB = new Date(b.createdAt || b.updatedAt).getTime();
      return timeB - timeA;
    });
  }, [projects]);

  const readyCount = useMemo(
    () => projects.filter((p) => p.status === 'ready').length,
    [projects],
  );
  const activeCount = useMemo(
    () => projects.filter((p) => p.status === 'generating').length,
    [projects],
  );

  function handleOpenProject(project: BrandProjectSummary) {
    if (project.status === 'generating' && project.latestRunId) {
      navigate(
        `/brands/${encodeURIComponent(project.projectId)}/generating?runId=${encodeURIComponent(project.latestRunId)}`,
      );
      return;
    }
    navigate(`/brands/${encodeURIComponent(project.projectId)}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      {/* Workspace Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-white/[0.07] pb-7 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#A78BFA]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Brand Studio Workspace</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Brand Projects
          </h1>
          <p className="mt-1.5 text-sm text-[#9BA0C0]">
            Inspect generated brand packages, monitor active synthesis runs, or
            launch a new brief.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="md"
            onClick={handleRefresh}
            disabled={loading}
            leftIcon={
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
            }
          >
            Refresh
          </Button>
          <Button
            size="md"
            onClick={() => navigate('/brands/new')}
            leftIcon={<PlusCircle className="h-4 w-4" />}
          >
            New Brand Project
          </Button>
        </div>
      </div>

      {/* Compact Metrics Strip (derived strictly from loaded projects) */}
      {!loading && !error && sortedProjects.length > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 px-4 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#7C81A6]">
              Saved Projects
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-white">
              {sortedProjects.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 px-4 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#7C81A6]">
              Ready Packages
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-emerald-300">
              {readyCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 px-4 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#7C81A6]">
              In Progress
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#A78BFA]">
              {activeCount}
            </p>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="mt-7">
        {loading && (
          <div className="space-y-6">
            <div className="surface-card flex min-h-[140px] flex-col items-center justify-center rounded-2xl p-6">
              <Spinner size="lg" label="Loading saved brand projects..." />
            </div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="h-56 animate-pulse rounded-2xl border border-white/[0.06] bg-[#171B30]/60 p-6"
                >
                  <div className="h-5 w-24 rounded-full bg-white/[0.07]" />
                  <div className="mt-5 h-6 w-2/3 rounded-lg bg-white/[0.08]" />
                  <div className="mt-2 h-3.5 w-1/3 rounded bg-white/[0.05]" />
                  <div className="mt-6 h-10 w-full rounded-lg bg-white/[0.04]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && error && (
          <ErrorState
            title="Unable to load brand projects"
            message={error.message}
            code={error.code}
            requestId={error.requestId}
            onRetry={handleRefresh}
            retryLabel="Retry loading"
            secondaryAction={
              <Link
                to="/brands/new"
                className="text-xs font-medium text-rose-200 underline underline-offset-4 hover:text-white"
              >
                Create a Brand Brief instead
              </Link>
            }
          />
        )}

        {!loading && !error && sortedProjects.length === 0 && (
          <EmptyState
            title="No brand projects yet"
            description="Create your first structured Business Brief to run the BrandSynth AI Discovery, Strategy, Visual Identity, and Validation pipeline."
            icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
            action={
              <Button
                onClick={() => navigate('/brands/new')}
                leftIcon={<PlusCircle className="h-4 w-4" />}
              >
                Create Your First Brand
              </Button>
            }
          />
        )}

        {!loading && !error && sortedProjects.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {sortedProjects.map((project) => {
              const statusMeta =
                PROJECT_STATUS_META[project.status] ?? PROJECT_STATUS_META.draft;
              const validationMeta = project.validationStatus
                ? VALIDATION_META[project.validationStatus]
                : null;

              return (
                <Card
                  key={project.projectId}
                  className="group flex flex-col hover:-translate-y-0.5 hover:ring-1 hover:ring-violet-400/35 hover:shadow-[0_18px_38px_-16px_rgba(139,92,246,0.3)]"
                >
                  <CardContent className="flex flex-1 flex-col justify-between space-y-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant={statusMeta.variant} dot>
                          {statusMeta.label}
                        </Badge>
                        {validationMeta && (
                          <Badge variant={validationMeta.variant}>
                            Validation: {validationMeta.label}
                          </Badge>
                        )}
                      </div>

                      <h2 className="mt-4 font-display text-lg font-semibold tracking-tight text-white transition-colors group-hover:text-[#D8CCFF]">
                        {project.name}
                      </h2>
                      <p className="mt-1 inline-block rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-medium text-[#A78BFA]">
                        {project.industry}
                      </p>

                      {project.taglinePreview ? (
                        <p className="mt-3.5 line-clamp-2 text-sm italic leading-relaxed text-[#B4B8D4]">
                          &ldquo;{project.taglinePreview}&rdquo;
                        </p>
                      ) : (
                        <p className="mt-3.5 text-sm leading-relaxed text-[#7C81A6]">
                          {project.status === 'generating'
                            ? 'Multi-agent pipeline currently running...'
                            : project.status === 'failed'
                              ? 'Generation run failed. Open project to review or restart.'
                              : 'Open project to inspect brief and status.'}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3.5 border-t border-white/[0.06] pt-4">
                      <div className="flex items-center gap-1.5 text-xs text-[#7C81A6]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Created {formatDate(project.createdAt)}</span>
                      </div>

                      <Button
                        variant={
                          project.status === 'ready' ? 'primary' : 'outline'
                        }
                        size="sm"
                        className="w-full"
                        onClick={() => handleOpenProject(project)}
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        {project.status === 'generating'
                          ? 'Monitor Progress'
                          : 'Open Brand Package'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
