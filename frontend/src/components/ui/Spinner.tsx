import { Loader2 } from 'lucide-react';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface SpinnerProps {
  size?: SpinnerSize;
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<SpinnerSize, string> = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

export function Spinner({ size = 'md', label, className = '' }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-3 text-[#C4C7DF] ${className}`}
    >
      <span className="relative inline-flex items-center justify-center">
        <span
          className={`absolute rounded-full bg-violet-500/20 blur-md ${SIZE_CLASSES[size]}`}
          aria-hidden="true"
        />
        <Loader2
          className={`relative animate-spin text-[#A78BFA] ${SIZE_CLASSES[size]}`}
          aria-hidden="true"
        />
      </span>
      {label ? (
        <span className="text-sm font-medium">{label}</span>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </div>
  );
}
