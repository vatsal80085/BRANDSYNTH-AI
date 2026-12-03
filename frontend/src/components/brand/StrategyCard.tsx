import {
  CheckCircle2,
  Megaphone,
  MessageSquareQuote,
  XCircle,
} from 'lucide-react';
import type { BrandStrategy } from '../../types/brand';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui';

export interface StrategyCardProps {
  strategy: BrandStrategy;
}

export function StrategyCard({ strategy }: StrategyCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-[#A78BFA] ring-1 ring-violet-400/25">
              <Megaphone className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-lg">03 · Brand Strategy</CardTitle>
              <CardDescription>
                Editorial positioning statement, brand promise, voice guidelines, pillars, and taglines
              </CardDescription>
            </div>
          </div>
          <Badge variant="accent">Strategy Agent</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-7">
        {/* Positioning Statement Spotlight */}
        <div className="relative overflow-hidden rounded-2xl border border-violet-400/30 bg-gradient-to-br from-[#8B5CF6]/15 via-[#171B30] to-[#6366F1]/12 p-6 shadow-[0_14px_34px_-16px_rgba(139,92,246,0.4)]">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#C4B5FD]">
            Positioning Statement
          </span>
          <p className="mt-3 font-display text-lg font-medium leading-relaxed text-white sm:text-xl">
            {strategy.positioningStatement}
          </p>
        </div>

        {/* Brand Promise & Voice Descriptors */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Brand Promise
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-100">
              {strategy.brandPromise}
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Voice & Tone Descriptors
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {strategy.voiceAndToneDescriptors.map((descriptor) => (
                <Badge key={descriptor} variant="info">
                  {descriptor}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Verbal Do's & Don'ts */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-5">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Copywriting Do&apos;s
            </h3>
            <ul className="space-y-2 text-sm text-[#D1D5EB]">
              {strategy.dos.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-rose-500/25 bg-rose-950/20 p-5">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
              <XCircle className="h-4 w-4 text-rose-400" aria-hidden="true" />
              Copywriting Don&apos;ts
            </h3>
            <ul className="space-y-2 text-sm text-[#D1D5EB]">
              {strategy.donts.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-rose-400">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Messaging Pillars */}
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
            Messaging Pillars
          </h3>
          <div className="grid gap-3.5 sm:grid-cols-3">
            {strategy.messagingPillars.map((pillar, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/[0.08] bg-[#111426]/85 p-4 transition-colors hover:border-violet-400/35"
              >
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
                  Pillar 0{idx + 1}
                </span>
                <p className="mt-1.5 font-display text-sm font-semibold text-white">
                  {pillar}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Taglines */}
        <div>
          <h3 className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
            <MessageSquareQuote className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
            Tagline Directions
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {strategy.taglines.map((tagline, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#111426]/80 px-4 py-3.5"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/18 font-mono text-xs font-semibold text-[#C4B5FD] ring-1 ring-violet-400/30">
                  {idx + 1}
                </span>
                <p className="font-display text-sm font-medium text-white">
                  &ldquo;{tagline}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Candidate Name Suggestions */}
        {strategy.nameSuggestions && strategy.nameSuggestions.length > 0 && (
          <div className="border-t border-white/[0.06] pt-6">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Candidate Brand Names
            </h3>
            <div className="grid gap-3.5 md:grid-cols-3">
              {strategy.nameSuggestions.map((item) => (
                <div
                  key={item.name}
                  className="rounded-2xl border border-white/[0.07] bg-[#111426]/85 p-4"
                >
                  <p className="font-display text-base font-semibold text-white">
                    {item.name}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9BA0C0]">
                    {item.rationale}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
