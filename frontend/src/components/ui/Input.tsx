import { forwardRef, useId, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  requiredMark?: boolean;
  currentLength?: number;
  maxLength?: number;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    hint,
    requiredMark = false,
    currentLength,
    maxLength,
    id,
    className = '',
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-200"
        >
          {label}
          {requiredMark && (
            <span className="ml-1 text-[#A78BFA]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {typeof currentLength === 'number' && typeof maxLength === 'number' && (
          <span
            className={`rounded-md bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
              currentLength > maxLength
                ? 'font-medium text-rose-400'
                : 'text-[#8489AB]'
            }`}
          >
            {currentLength}/{maxLength}
          </span>
        )}
      </div>

      <input
        ref={ref}
        id={inputId}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={`block w-full rounded-xl border bg-[#111426] px-4 py-2.5 text-sm text-white placeholder:text-[#686D8E] shadow-inner transition-all duration-150 focus:outline-none focus:ring-2 ${
          error
            ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20'
            : 'border-white/10 hover:border-white/20 focus:border-[#8B5CF6] focus:ring-[#8B5CF6]/20'
        } disabled:cursor-not-allowed disabled:bg-[#0D1020] disabled:text-slate-500 ${className}`}
        {...props}
      />

      {error ? (
        <p id={errorId} className="text-xs font-medium text-rose-400">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs text-[#8489AB]">
            {hint}
          </p>
        )
      )}
    </div>
  );
});
