import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow-[0_8px_24px_-6px_rgba(139,92,246,0.55)] ring-1 ring-inset ring-white/15 hover:brightness-110 hover:shadow-[0_12px_28px_-4px_rgba(139,92,246,0.7)] active:translate-y-px focus-visible:outline-[#A78BFA] disabled:opacity-50',
  secondary:
    'bg-[#1D223B] text-white ring-1 ring-inset ring-white/10 hover:bg-[#252C4B] hover:ring-violet-400/30 focus-visible:outline-[#A78BFA] disabled:opacity-50',
  outline:
    'border border-white/12 bg-[#111426]/80 text-slate-200 hover:border-violet-400/40 hover:bg-[#171B30] hover:text-white focus-visible:outline-[#A78BFA] disabled:text-slate-500 disabled:opacity-50',
  ghost:
    'bg-transparent text-[#9BA0C0] hover:bg-white/[0.06] hover:text-white focus-visible:outline-[#A78BFA] disabled:opacity-50',
  danger:
    'bg-rose-600/90 text-white ring-1 ring-inset ring-rose-400/30 shadow-[0_8px_20px_-6px_rgba(244,63,94,0.45)] hover:bg-rose-500 focus-visible:outline-rose-400 disabled:opacity-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4.5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-sm sm:text-base gap-2.5 rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex cursor-pointer items-center justify-center font-medium tracking-tight transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
}
