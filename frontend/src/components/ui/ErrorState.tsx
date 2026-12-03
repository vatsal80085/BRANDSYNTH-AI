import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  code?: string;
  requestId?: string;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: ReactNode;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  code,
  requestId,
  onRetry,
  retryLabel = 'Try again',
  secondaryAction,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-500/30 bg-rose-950/25 p-6 text-left shadow-[0_12px_32px_-16px_rgba(244,63,94,0.35)] backdrop-blur-sm"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="font-display text-base font-semibold text-rose-100">
              {title}
            </h3>
            {code && (
              <span className="rounded-md bg-rose-500/20 px-2 py-0.5 font-mono text-[11px] font-medium text-rose-200 ring-1 ring-rose-400/25">
                {code}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-rose-200/85">
            {message}
          </p>
          {requestId && (
            <p className="mt-2 font-mono text-xs text-rose-300/70">
              Request ID: {requestId}
            </p>
          )}
          {(onRetry || secondaryAction) && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {onRetry && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={onRetry}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  {retryLabel}
                </Button>
              )}
              {secondaryAction}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
