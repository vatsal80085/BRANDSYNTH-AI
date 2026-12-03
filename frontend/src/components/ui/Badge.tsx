import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'accent';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-white/[0.06] text-[#B4B8D4] ring-white/10',
  info: 'bg-indigo-500/15 text-indigo-300 ring-indigo-400/25',
  success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25',
  warning: 'bg-amber-500/15 text-amber-300 ring-amber-400/25',
  danger: 'bg-rose-500/15 text-rose-300 ring-rose-400/25',
  accent: 'bg-violet-500/18 text-[#C4B5FD] ring-violet-400/30',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-400',
  info: 'bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]',
  success: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
  warning: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
  danger: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]',
  accent: 'bg-[#A78BFA] shadow-[0_0_8px_rgba(167,139,250,0.85)]',
};

export function Badge({
  variant = 'neutral',
  dot = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
