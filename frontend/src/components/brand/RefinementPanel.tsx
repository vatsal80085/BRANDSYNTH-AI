import { Lock, SlidersHorizontal } from 'lucide-react';
import type { RefinableSection } from '../../types/brand';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui';

const PLANNED_SECTIONS: Array<{ id: RefinableSection; label: string }> = [
  { id: 'tone', label: 'Tone' },
  { id: 'taglines', label: 'Taglines' },
  { id: 'colour_palette', label: 'Colour palette' },
  { id: 'typography', label: 'Typography' },
  { id: 'positioning', label: 'Positioning' },
];

export function RefinementPanel() {
  return (
    <Card className="border border-dashed border-white/15 bg-[#111426]/65">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-[#9BA0C0] ring-1 ring-white/10">
              <SlidersHorizontal className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-lg">
                Targeted Refinement
              </CardTitle>
              <CardDescription>
                Re-run only affected LangGraph agents while preserving approved brand sections
              </CardDescription>
            </div>
          </div>
          <Badge variant="warning">Sprint 4 · Planned</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#090B16]/80 p-4 text-xs text-[#9BA0C0]">
          <Lock
            className="mt-0.5 h-4 w-4 shrink-0 text-[#7C81A6]"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-slate-200">
              Backend Refinement Endpoint Not Yet Implemented
            </p>
            <p className="mt-1 leading-relaxed">
              Targeted refinement via{' '}
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-[#C4B5FD]">
                POST /api/v1/brand-projects/:projectId/revisions
              </code>{' '}
              is a planned Sprint 4 feature and is not yet available in the Express gateway or FastAPI AI engine. Controls remain disabled so refinement is never simulated.
            </p>
          </div>
        </div>

        <fieldset disabled className="space-y-4 opacity-50">
          <div>
            <p className="mb-2 text-xs font-medium text-[#B4B8D4]">
              Target Brand Section (Planned)
            </p>
            <div className="flex flex-wrap gap-2">
              {PLANNED_SECTIONS.map((section) => (
                <span
                  key={section.id}
                  className="rounded-lg border border-white/10 bg-[#171B30] px-3 py-1.5 text-xs font-medium text-[#9BA0C0]"
                >
                  {section.label}
                </span>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="planned-refinement-instruction"
              className="mb-1.5 block text-xs font-medium text-[#B4B8D4]"
            >
              Refinement Instruction
            </label>
            <textarea
              id="planned-refinement-instruction"
              rows={2}
              readOnly
              placeholder="e.g., Make the colour palette calmer while preserving high contrast."
              className="w-full rounded-xl border border-white/10 bg-[#090B16] px-3.5 py-2.5 text-sm text-[#7C81A6]"
            />
          </div>

          <Button type="button" variant="outline" size="sm" disabled>
            Refine Selected Section (Sprint 4)
          </Button>
        </fieldset>
      </CardContent>
    </Card>
  );
}
