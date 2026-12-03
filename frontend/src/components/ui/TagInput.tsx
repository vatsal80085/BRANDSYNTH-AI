import { useId, useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';

export interface TagInputProps {
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  maxTags?: number;
  maxItemLength?: number;
  suggestions?: string[];
  disabled?: boolean;
}

export function TagInput({
  label,
  value,
  onChange,
  placeholder = 'Type a value and press Enter',
  hint,
  error,
  maxTags = 10,
  maxItemLength = 80,
  suggestions = [],
  disabled = false,
}: TagInputProps) {
  const inputId = useId();
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isAtLimit = value.length >= maxTags;
  const displayError = error ?? localError ?? undefined;

  function addTag(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;

    if (trimmed.length > maxItemLength) {
      setLocalError(`Each item must be at most ${maxItemLength} characters.`);
      return;
    }

    if (value.length >= maxTags) {
      setLocalError(`Maximum of ${maxTags} items reached.`);
      return;
    }

    const exists = value.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) {
      setLocalError(`"${trimmed}" is already added.`);
      return;
    }

    setLocalError(null);
    onChange([...value, trimmed]);
    setDraft('');
  }

  function removeTag(index: number) {
    setLocalError(null);
    onChange(value.filter((_, idx) => idx !== index));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag(draft);
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      removeTag(value.length - 1);
    }
  }

  const unusedSuggestions = suggestions.filter(
    (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()),
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-200"
        >
          {label}
        </label>
        <span className="rounded-md bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#8489AB]">
          {value.length}/{maxTags}
        </span>
      </div>

      <div
        className={`rounded-xl border bg-[#111426] p-2.5 shadow-inner transition-all duration-150 focus-within:ring-2 ${
          displayError
            ? 'border-rose-500/60 focus-within:border-rose-400 focus-within:ring-rose-500/20'
            : 'border-white/10 hover:border-white/20 focus-within:border-[#8B5CF6] focus-within:ring-[#8B5CF6]/20'
        }`}
      >
        {value.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2">
            {value.map((tag, index) => (
              <span
                key={`${tag}-${index}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/18 px-2.5 py-1 text-xs font-medium text-[#D8CCFF] ring-1 ring-inset ring-violet-400/30 transition-colors hover:bg-violet-500/25"
              >
                <span>{tag}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => removeTag(index)}
                    aria-label={`Remove ${tag}`}
                    className="cursor-pointer rounded p-0.5 text-[#A78BFA] transition-colors hover:bg-violet-400/20 hover:text-white focus:outline-none"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            id={inputId}
            type="text"
            value={draft}
            disabled={disabled || isAtLimit}
            onChange={(e) => {
              setDraft(e.target.value);
              if (localError) setLocalError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              isAtLimit ? `Limit of ${maxTags} items reached` : placeholder
            }
            aria-invalid={Boolean(displayError)}
            className="w-full bg-transparent px-1.5 py-1 text-sm text-white placeholder:text-[#686D8E] focus:outline-none disabled:cursor-not-allowed disabled:text-slate-500"
          />
          <button
            type="button"
            disabled={disabled || isAtLimit || draft.trim().length === 0}
            onClick={() => addTag(draft)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-[#171B30] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>

      {unusedSuggestions.length > 0 && !isAtLimit && !disabled && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-medium text-[#7C81A6]">
            Quick add:
          </span>
          {unusedSuggestions.slice(0, 6).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addTag(suggestion)}
              className="cursor-pointer rounded-full border border-white/10 bg-[#171B30]/80 px-2.5 py-0.5 text-[11px] text-[#B4B8D4] transition-all hover:border-violet-400/45 hover:bg-violet-500/15 hover:text-white"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      )}

      {displayError ? (
        <p className="text-xs font-medium text-rose-400">{displayError}</p>
      ) : (
        hint && <p className="text-xs text-[#8489AB]">{hint}</p>
      )}
    </div>
  );
}
