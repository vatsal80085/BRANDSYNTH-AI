import { Check, CircleAlert, Loader2 } from 'lucide-react';
import type { RunStepState } from '../../types/brand';

export interface ProgressStepsProps {
  steps: RunStepState[];
}

export function ProgressSteps({ steps }: ProgressStepsProps) {
  return (
    <ol className="relative space-y-3" aria-label="Generation workflow steps">
      {steps.map((step, index) => {
        const isCompleted = step.status === 'completed';
        const isActive = step.status === 'active';
        const isFailed = step.status === 'failed';
        const isSkipped = step.status === 'skipped';
        const hasNext = index < steps.length - 1;

        return (
          <li key={step.key} className="relative">
            {hasNext && (
              <span
                aria-hidden="true"
                className={`absolute left-[29px] top-12 -bottom-3 w-[2px] transition-colors duration-300 ${
                  isCompleted
                    ? 'bg-gradient-to-b from-emerald-400/70 to-violet-500/50'
                    : isActive
                      ? 'bg-gradient-to-b from-[#8B5CF6]/70 to-white/10'
                      : 'bg-white/[0.08]'
                }`}
              />
            )}

            <div
              className={`relative flex items-start gap-4 rounded-2xl border p-4 transition-all duration-300 ${
                isActive
                  ? 'border-[#8B5CF6]/50 bg-[#1B1F3A] shadow-[0_0_28px_-8px_rgba(139,92,246,0.45)]'
                  : isFailed
                    ? 'border-rose-500/45 bg-rose-950/25'
                    : isCompleted
                      ? 'border-emerald-500/25 bg-emerald-950/15'
                      : 'border-white/[0.07] bg-[#111426]/70'
              }`}
            >
              <div className="relative mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                {isCompleted && (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                {isActive && (
                  <>
                    <span
                      className="absolute inset-0 animate-ping rounded-full bg-[#8B5CF6]/35"
                      aria-hidden="true"
                    />
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] text-white shadow-[0_0_16px_rgba(139,92,246,0.7)]">
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    </span>
                  </>
                )}
                {isFailed && (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40">
                    <CircleAlert className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                {(step.status === 'pending' || isSkipped) && (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-[#171B30] font-mono text-xs text-[#8489AB]">
                    {index + 1}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className={`font-display text-sm font-semibold ${
                      isFailed
                        ? 'text-rose-200'
                        : isActive
                          ? 'text-white'
                          : isCompleted
                            ? 'text-emerald-100'
                            : 'text-[#B4B8D4]'
                    }`}
                  >
                    {step.label}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                      isActive
                        ? 'bg-violet-500/20 text-[#C4B5FD] ring-1 ring-violet-400/30'
                        : isCompleted
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : isFailed
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'text-[#7C81A6]'
                    }`}
                  >
                    {step.status === 'active' ? 'Running' : step.status}
                    {typeof step.durationMs === 'number' &&
                      step.status === 'completed' &&
                      ` · ${(step.durationMs / 1000).toFixed(2)}s`}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#9BA0C0]">
                  {step.description}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
