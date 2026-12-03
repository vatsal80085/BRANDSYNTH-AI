import { Image, LayoutGrid, PenTool } from 'lucide-react';
import type { LogoConceptDirection } from '../../types/brand';
import { Badge } from '../ui';

export interface LogoConceptCardProps {
  logoConcept: LogoConceptDirection;
  imageryStyle: string;
  uiStyleGuidelines: string[];
}

export function LogoConceptCard({
  logoConcept,
  imageryStyle,
  uiStyleGuidelines,
}: LogoConceptCardProps) {
  return (
    <div className="space-y-5 border-t border-white/[0.06] pt-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PenTool className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-white">
            Written Logo Concept Direction
          </h3>
        </div>
        <Badge variant="neutral">Concept Brief · No Raster Generation</Badge>
      </div>

      <div className="space-y-4 rounded-2xl border border-violet-400/20 bg-[#111426]/90 p-5">
        {logoConcept.conceptName && (
          <p className="font-display text-base font-semibold text-white">
            {logoConcept.conceptName}
          </p>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/[0.07] bg-[#171B30]/85 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
              Logo Style
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">
              {logoConcept.logoStyle}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#171B30]/85 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
              Symbol Idea
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">
              {logoConcept.symbolIdea}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#171B30]/85 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
              Wordmark Treatment
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">
              {logoConcept.wordmarkTreatment}
            </p>
          </div>
        </div>

        {logoConcept.compositionNotes && (
          <p className="rounded-xl border border-white/[0.06] bg-[#090B16]/70 px-4 py-3 text-xs leading-relaxed text-[#B4B8D4]">
            <strong className="font-semibold text-white">
              Composition Notes:
            </strong>{' '}
            {logoConcept.compositionNotes}
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/85 p-5">
          <h4 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
            <Image className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
            Imagery Style Direction
          </h4>
          <p className="mt-2.5 text-sm leading-relaxed text-[#D1D5EB]">
            {imageryStyle}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/85 p-5">
          <h4 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
            <LayoutGrid className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
            UI Style Guidelines
          </h4>
          {uiStyleGuidelines.length > 0 ? (
            <ul className="mt-2.5 space-y-2 text-sm text-[#D1D5EB]">
              {uiStyleGuidelines.map((guide, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B5CF6]"
                    aria-hidden="true"
                  />
                  <span>{guide}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-sm text-[#7C81A6]">
              No additional UI guidelines provided.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
