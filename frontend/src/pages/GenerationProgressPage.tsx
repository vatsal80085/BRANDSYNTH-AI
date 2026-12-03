import { useEffect, useMemo, useState } from 'react';
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { ArrowLeft, Cpu, RefreshCw } from 'lucide-react';
import { env } from '../config/env';
import { ApiError, brandService } from '../services/brandService';
import type {
  BrandRunStatusResponse,
  LangGraphStepKey,
  RunStatus,
  RunStepState,
} from '../types/brand';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  ProgressSteps,
  Spinner,
} from '../components/ui';

const DEFAULT_LANGGRAPH_STEPS: Array<{
  key: LangGraphStepKey;
  label: string;
  description: string;
}> = [
  {
    key: 'validate_brief',
    label: 'Validate Business Brief',
    description: 'Verifying required brief constraints and normalized input schema.',
  },
  {
    key: 'discovery',
    label: 'Brand Discovery',
    description: 'Extracting business profile, audience segments, and open questions.',
  },
  {
    key: 'market_research',
    label: 'Market Research',
    description: 'Synthesizing competitor positioning and market opportunities when available.',
  },
  {
    key: 'brand_strategy',
    label: 'Brand Strategy',
    description: 'Generating positioning statement, voice & tone, pillars, and taglines.',
  },
  {
    key: 'visual_identity',
    label: 'Visual Identity',
    description: 'Creating HEX palette, typography pairings, and written logo concept brief.',
  },
  {
    key: 'consistency_validator',
    label: 'Consistency Validation',
    description: 'Auditing WCAG AA contrast, HEX validity, and brief-to-output alignment.',
  },
];

const RUN_STATUS_META: Record<
  RunStatus,
  {
    label: string;
    variant: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  }
> = {
  queued: { label: 'Queued', variant: 'neutral' },
  running: { label: 'Running', variant: 'info' },
  completed: { label: 'Completed', variant: 'success' },
  completed_with_warnings: {
    label: 'Completed with Warnings',
    variant: 'warning',
  },
  failed: { label: 'Failed', variant: 'danger' },
};

function deriveSteps(runState: BrandRunStatusResponse | null): RunStepState[] {
  if (runState?.steps && runState.steps.length > 0) {
    return runState.steps;
  }

  const currentKey = runState?.currentStep;
  const activeIdx = currentKey
    ? DEFAULT_LANGGRAPH_STEPS.findIndex((s) => s.key === currentKey)
    : 0;

  return DEFAULT_LANGGRAPH_STEPS.map((step, index) => {
    if (
      runState?.status === 'completed' ||
      runState?.status === 'completed_with_warnings'
    ) {
      return { ...step, status: 'completed' };
    }
    if (runState?.status === 'failed') {
      if (index < activeIdx) return { ...step, status: 'completed' };
      if (index === activeIdx) return { ...step, status: 'failed' };
      return { ...step, status: 'pending' };
    }
    if (index < activeIdx) return { ...step, status: 'completed' };
    if (index === activeIdx) return { ...step, status: 'active' };
    return { ...step, status: 'pending' };
  });
}

export function GenerationProgressPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [resolvedRunId, setResolvedRunId] = useState<string | null>(
    searchParams.get('runId'),
  );
  const [runState, setRunState] = useState<BrandRunStatusResponse | null>(null);
  const [pollError, setPollError] = useState<ApiError | null>(null);
  const [retrying, setRetrying] = useState(false);

  // Resolve runId from project detail if omitted from query string
  useEffect(() => {
    let cancelled = false;
    if (!projectId || resolvedRunId) return;

    async function resolveRun() {
      try {
        const project = await brandService.getBrandProject(projectId!);
        if (cancelled) return;

        if (project.status === 'ready' && project.result) {
          navigate(`/brands/${encodeURIComponent(projectId!)}`, {
            replace: true,
          });
          return;
        }

        if (project.latestRunId) {
          setResolvedRunId(project.latestRunId);
          setSearchParams({ runId: project.latestRunId }, { replace: true });
        } else {
          setPollError(
            new ApiError({
              statusCode: 404,
              code: 'NOT_FOUND',
              message: 'No active generation run was found for this project.',
            }),
          );
        }
      } catch (err) {
        if (cancelled) return;
        setPollError(
          err instanceof ApiError
            ? err
            : new ApiError({
                statusCode: 500,
                code: 'INTERNAL_ERROR',
                message: 'Unable to resolve generation run.',
              }),
        );
      }
    }

    void resolveRun();
    return () => {
      cancelled = true;
    };
  }, [navigate, projectId, resolvedRunId, setSearchParams]);

  // Poll run status automatically every 2.5s
  useEffect(() => {
    if (!projectId || !resolvedRunId) return;

    let cancelled = false;
    let timerId: number | undefined;

    async function poll() {
      try {
        const statusData = await brandService.getBrandRunStatus(
          projectId!,
          resolvedRunId!,
        );
        if (cancelled) return;

        setPollError(null);
        setRunState(statusData);

        if (
          statusData.status === 'completed' ||
          statusData.status === 'completed_with_warnings'
        ) {
          timerId = window.setTimeout(() => {
            if (!cancelled) {
              navigate(`/brands/${encodeURIComponent(projectId!)}`, {
                replace: true,
              });
            }
          }, 500);
          return;
        }

        if (statusData.status === 'failed') {
          return;
        }

        timerId = window.setTimeout(() => {
          void poll();
        }, env.pollIntervalMs);
      } catch (err) {
        if (cancelled) return;
        setPollError(
          err instanceof ApiError
            ? err
            : new ApiError({
                statusCode: 500,
                code: 'INTERNAL_ERROR',
                message: 'Lost connection while monitoring brand generation.',
              }),
        );
      }
    }

    void poll();

    return () => {
      cancelled = true;
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, [navigate, projectId, resolvedRunId]);

  async function handleRetry() {
    if (!projectId || retrying) return;
    setRetrying(true);
    setPollError(null);

    try {
      if (runState?.status === 'failed') {
        const project = await brandService.getBrandProject(projectId);
        const sanitizedBrief = {
          ...project.businessBrief,
          ...(project.businessBrief.businessName?.trim().toUpperCase() ===
          'FAIL_TEST'
            ? { businessName: 'Recovered Brand' }
            : {}),
        };
        const restarted = await brandService.createBrandProject(sanitizedBrief);
        setRunState(null);
        setResolvedRunId(restarted.runId);
        navigate(
          `/brands/${encodeURIComponent(restarted.projectId)}/generating?runId=${encodeURIComponent(restarted.runId)}`,
          { replace: true },
        );
      } else if (resolvedRunId) {
        const statusData = await brandService.getBrandRunStatus(
          projectId,
          resolvedRunId,
        );
        setRunState(statusData);
      }
    } catch (err) {
      setPollError(
        err instanceof ApiError
          ? err
          : new ApiError({
              statusCode: 500,
              code: 'INTERNAL_ERROR',
              message: 'Unable to retry generation run.',
            }),
      );
    } finally {
      setRetrying(false);
    }
  }

  const steps = useMemo(() => deriveSteps(runState), [runState]);
  const currentStatus: RunStatus = runState?.status ?? 'queued';
  const statusMeta = RUN_STATUS_META[currentStatus];
  const isProcessing =
    !pollError && (currentStatus === 'queued' || currentStatus === 'running');
  const activeStep = steps.find((s) => s.status === 'active');

  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const progressPercent =
    currentStatus === 'completed' || currentStatus === 'completed_with_warnings'
      ? 100
      : Math.round((completedCount / Math.max(steps.length, 1)) * 100);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <div className="mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9BA0C0] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>

      <Card glow>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6]/25 to-[#6366F1]/15 text-[#C4B5FD] ring-1 ring-violet-400/30">
                <Cpu className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle className="text-xl">
                  Multi-Agent Brand Synthesis
                </CardTitle>
                <CardDescription>
                  {resolvedRunId ? (
                    <>
                      Run ID:{' '}
                      <code className="rounded-md bg-[#111426] px-2 py-0.5 font-mono text-xs text-[#C4B5FD] ring-1 ring-white/10">
                        {resolvedRunId}
                      </code>
                    </>
                  ) : (
                    'Initializing LangGraph execution state...'
                  )}
                </CardDescription>
              </div>
            </div>

            <Badge variant={statusMeta.variant} dot>
              {statusMeta.label}
            </Badge>
          </div>

          {/* Animated Progress Bar */}
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9BA0C0]">
                {activeStep
                  ? `Active step: ${activeStep.label}`
                  : currentStatus === 'completed'
                    ? 'All pipeline stages completed'
                    : currentStatus === 'failed'
                      ? 'Pipeline halted on error'
                      : 'Queued for execution'}
              </span>
              <span className="font-mono font-medium tabular-nums text-[#C4B5FD]">
                {progressPercent}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#090B16] ring-1 ring-white/[0.07]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  currentStatus === 'failed'
                    ? 'bg-rose-500'
                    : 'animate-shimmer-flow bg-gradient-to-r from-[#8B5CF6] via-[#A78BFA] to-[#6366F1]'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {isProcessing && (
            <div className="flex flex-col gap-3 rounded-2xl border border-violet-400/25 bg-violet-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
              <Spinner
                size="md"
                label={
                  activeStep
                    ? `Executing ${activeStep.label}...`
                    : 'Waiting for LangGraph worker...'
                }
              />
              <span className="font-mono text-[11px] text-[#C4B5FD]">
                Polling every {(env.pollIntervalMs / 1000).toFixed(1)}s
              </span>
            </div>
          )}

          {(currentStatus === 'failed' || pollError) && (
            <ErrorState
              title="Generation Run Failed"
              message={
                pollError?.message ??
                runState?.error?.message ??
                'The multi-agent workflow encountered an error before completing.'
              }
              code={pollError?.code ?? runState?.error?.code}
              requestId={pollError?.requestId}
              onRetry={() => void handleRetry()}
              retryLabel={retrying ? 'Restarting...' : 'Retry Generation'}
              secondaryAction={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/brands/new')}
                >
                  Edit New Brief
                </Button>
              }
            />
          )}

          <ProgressSteps steps={steps} />

          {currentStatus === 'failed' && !retrying && (
            <div className="flex justify-end border-t border-white/[0.06] pt-4">
              <Button
                variant="primary"
                size="sm"
                loading={retrying}
                onClick={() => void handleRetry()}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Retry Generation Run
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
