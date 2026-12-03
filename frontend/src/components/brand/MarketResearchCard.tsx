import { Globe2, Info, TrendingUp } from 'lucide-react';
import type { MarketResearch } from '../../types/brand';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui';

export interface MarketResearchCardProps {
  research?: MarketResearch | null;
}

const CONFIDENCE_VARIANT = {
  high: 'success',
  medium: 'info',
  low: 'warning',
  unavailable: 'neutral',
} as const;

export function MarketResearchCard({ research }: MarketResearchCardProps) {
  const isAvailable = Boolean(research && research.available);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/25">
              <Globe2 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-lg">02 · Market Research</CardTitle>
              <CardDescription>
                Optional Sprint 3 module — competitor context, market trends, and positioning gaps
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="neutral">Sprint 3 · Optional</Badge>
            {isAvailable && research?.confidenceLevel && (
              <Badge variant={CONFIDENCE_VARIANT[research.confidenceLevel]}>
                Confidence: {research.confidenceLevel}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!isAvailable ? (
          <div className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-[#111426]/85 p-5 text-sm text-[#9BA0C0]">
            <Info
              className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#8D92B5]"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-white">
                Market Research Unavailable
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#8D92B5]">
                {research?.unavailableReason ??
                  'External market research was not included in this generation run. Brand discovery, strategy, visual identity, and consistency validation remain complete.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {research!.competitors.length > 0 && (
              <div>
                <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
                  Competitor Landscape
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {research!.competitors.map((comp) => (
                    <div
                      key={comp.name}
                      className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 p-5"
                    >
                      <p className="font-display text-base font-semibold text-white">
                        {comp.name}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#9BA0C0]">
                        {comp.positioning}
                      </p>

                      <div className="mt-4 grid gap-3 border-t border-white/[0.06] pt-3.5 sm:grid-cols-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                            Strengths
                          </p>
                          <ul className="mt-1.5 space-y-1 text-xs text-[#C6C9E0]">
                            {comp.strengths.map((s, idx) => (
                              <li key={idx}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                            Weaknesses
                          </p>
                          <ul className="mt-1.5 space-y-1 text-xs text-[#C6C9E0]">
                            {comp.weaknesses.map((w, idx) => (
                              <li key={idx}>• {w}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-white/[0.06] bg-[#111426]/55 p-4">
                <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Market Trends
                </h3>
                <ul className="space-y-1.5 text-sm text-[#C6C9E0]">
                  {research!.marketTrends.map((trend, idx) => (
                    <li key={idx}>• {trend}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/[0.06] bg-[#111426]/55 p-4">
                <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
                  Positioning Gaps
                </h3>
                <ul className="space-y-1.5 text-sm text-[#C6C9E0]">
                  {research!.positioningGaps.map((gap, idx) => (
                    <li key={idx}>• {gap}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/[0.06] bg-[#111426]/55 p-4">
                <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
                  Opportunities
                </h3>
                <ul className="space-y-1.5 text-sm text-[#C6C9E0]">
                  {research!.opportunities.map((opp, idx) => (
                    <li key={idx}>• {opp}</li>
                  ))}
                </ul>
              </div>
            </div>

            {research?.researchDisclaimer && (
              <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-200/90">
                <strong className="font-semibold text-amber-200">
                  Research Disclaimer:
                </strong>{' '}
                {research.researchDisclaimer}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
