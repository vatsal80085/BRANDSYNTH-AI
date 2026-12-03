import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
  requiredMark?: boolean;
  currentLength?: number;
  minLength?: number;
  maxLength?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      label,
      error,
      hint,
      requiredMark = false,
      currentLength,
      minLength,
      maxLength,
      id,
      rows = 4,
      className = '',
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const errorId = `${textareaId}-error`;
    const hintId = `${textareaId}-hint`;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={textareaId}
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
                currentLength > maxLength ||
                (typeof minLength === 'number' &&
                  currentLength > 0 &&
                  currentLength < minLength)
                  ? 'font-medium text-amber-400'
                  : 'text-[#8489AB]'
              }`}
            >
              {currentLength}/{maxLength}
            </span>
          )}
        </div>

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={`block w-full rounded-xl border bg-[#111426] px-4 py-3 text-sm leading-relaxed text-white placeholder:text-[#686D8E] shadow-inner transition-all duration-150 focus:outline-none focus:ring-2 ${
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
  },
);
