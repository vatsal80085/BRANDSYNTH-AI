import type { ReactNode } from 'react';
import { FolderOpen } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="surface-card flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/12 text-[#A78BFA] ring-1 ring-violet-400/25">
        <span
          className="absolute inset-0 rounded-2xl bg-violet-500/15 blur-xl"
          aria-hidden="true"
        />
        <span className="relative">
          {icon ?? <FolderOpen className="h-6 w-6" aria-hidden="true" />}
        </span>
      </div>
      <h3 className="mt-5 font-display text-lg font-semibold text-white">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#9BA0C0]">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
