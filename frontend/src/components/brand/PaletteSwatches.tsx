import { useState } from 'react';
import { Check, Copy, Palette } from 'lucide-react';
import type { BrandColourSwatch } from '../../types/brand';
import { Badge } from '../ui';

export interface PaletteSwatchesProps {
  palette: BrandColourSwatch[];
  colourRationale: string;
}

export function PaletteSwatches({
  palette,
  colourRationale,
}: PaletteSwatchesProps) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  async function handleCopyHex(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(
        () => setCopiedHex((prev) => (prev === hex ? null : prev)),
        1500,
      );
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-white">
            Brand Colour System
          </h3>
        </div>
        <span className="text-xs text-[#7C81A6]">Click any HEX code to copy</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {palette.map((swatch, idx) => (
          <div
            key={`${swatch.role}-${swatch.hex}-${idx}`}
            className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111426] transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400/35"
          >
            <div
              className="relative h-28 w-full border-b border-white/[0.08]"
              style={{ backgroundColor: swatch.hex }}
              aria-label={`${swatch.name} swatch (${swatch.hex})`}
            >
              <Badge
                variant="neutral"
                className="absolute left-3 top-3 border border-black/15 bg-black/55 text-white capitalize backdrop-blur-md"
              >
                {swatch.role.replace('_', ' ')}
              </Badge>
            </div>

            <div className="space-y-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyHex(swatch.hex)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white/[0.05] px-2.5 py-1 font-mono text-base font-bold tracking-tight text-white ring-1 ring-white/10 transition-colors hover:bg-violet-500/20 hover:ring-violet-400/40"
                  title={`Copy ${swatch.hex}`}
                >
                  <span>{swatch.hex.toUpperCase()}</span>
                  {copiedHex === swatch.hex ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#8D92B5]" />
                  )}
                </button>
              </div>

              <div>
                <p className="font-display text-sm font-semibold text-white">
                  {swatch.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#9BA0C0]">
                  {swatch.usage}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/85 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
          Colour System Rationale
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#D1D5EB]">
          {colourRationale}
        </p>
      </div>
    </div>
  );
}
