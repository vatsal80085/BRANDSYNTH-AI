import { Type } from 'lucide-react';
import type { TypographyPairingItem, VisualIdentity } from '../../types/brand';
import { Badge } from '../ui';

export interface TypographyPreviewProps {
  typography: VisualIdentity['typography'];
  brandName?: string;
}

function TypographyRoleCard({
  item,
  sampleText,
  isHeading,
}: {
  item: TypographyPairingItem;
  sampleText: string;
  isHeading?: boolean;
}) {
  const fontStack = [
    `"${item.fontFamily}"`,
    ...item.fallbacks.map((fb) => (fb.includes(' ') ? `"${fb}"` : fb)),
  ].join(', ');

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111426] p-5 transition-colors hover:border-violet-400/30">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Badge variant="accent" className="capitalize">
            {item.role}
          </Badge>
          <span className="font-display text-base font-semibold text-white">
            {item.fontFamily}
          </span>
        </div>
        <span className="rounded-md bg-white/[0.06] px-2.5 py-0.5 font-mono text-[11px] text-[#B4B8D4]">
          {item.category}
        </span>
      </div>

      {/* Editorial Specimen Box */}
      <div
        className="mt-4 rounded-xl border border-white/[0.07] bg-[#090B16]/90 p-5 text-white"
        style={{ fontFamily: fontStack }}
      >
        <div className="mb-2 flex items-baseline justify-between border-b border-white/[0.06] pb-2">
          <span className="text-3xl font-bold tracking-tight text-[#C4B5FD]">
            Aa Bb Cc
          </span>
          <span className="font-mono text-[11px] text-[#7C81A6]">
            {item.role.toUpperCase()} SPECIMEN
          </span>
        </div>
        <p
          className={
            isHeading
              ? 'pt-2 text-2xl font-bold tracking-tight text-white'
              : 'pt-2 text-sm leading-relaxed text-[#D1D5EB]'
          }
        >
          {sampleText}
        </p>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-[#9BA0C0]">
        {item.usageRationale}
      </p>

      {item.fallbacks.length > 0 && (
        <p className="mt-2.5 text-[11px] text-[#7C81A6]">
          <span className="font-semibold text-[#A5A8C2]">Fallback stack:</span>{' '}
          <span className="font-mono text-[#B4B8D4]">
            {item.fallbacks.join(', ')}
          </span>
        </p>
      )}
    </div>
  );
}

export function TypographyPreview({
  typography,
  brandName = 'BrandSynth AI',
}: TypographyPreviewProps) {
  return (
    <div className="space-y-4 border-t border-white/[0.06] pt-7">
      <div className="flex items-center gap-2">
        <Type className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold text-white">
          Typography Pairings
        </h3>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TypographyRoleCard
          item={typography.heading}
          sampleText={`${brandName} — Crafted for Clarity & Distinction`}
          isHeading
        />
        <TypographyRoleCard
          item={typography.body}
          sampleText="Readable body typography maintains crisp hierarchy across product stories, documentation, and high-density digital interfaces."
        />
      </div>

      {typography.accent && (
        <TypographyRoleCard
          item={typography.accent}
          sampleText="SKU-042 · 18g Protein · #8B5CF6"
        />
      )}
    </div>
  );
}
