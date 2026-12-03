import { Compass, HelpCircle, Lightbulb, Users } from 'lucide-react';
import type { BrandDiscovery } from '../../types/brand';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui';

export interface DiscoveryCardProps {
  discovery: BrandDiscovery;
}

function BulletList({
  items,
  emptyText = 'None specified.',
}: {
  items: string[];
  emptyText?: string;
}) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-[#686D8E]">{emptyText}</p>;
  }
  return (
    <ul className="space-y-2 text-sm leading-relaxed text-[#C6C9E0]">
      {items.map((item, idx) => (
        <li key={idx} className="flex items-start gap-2.5">
          <span
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B5CF6] shadow-[0_0_8px_rgba(139,92,246,0.8)]"
            aria-hidden="true"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function DiscoveryCard({ discovery }: DiscoveryCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-[#A78BFA] ring-1 ring-violet-400/25">
              <Compass className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-lg">01 · Brand Discovery</CardTitle>
              <CardDescription>
                Structured business facts, audience segments, needs, and open questions
              </CardDescription>
            </div>
          </div>
          <Badge variant="accent">Discovery Agent</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-7">
        {/* Executive Summary & Core Offering */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Business Summary
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-100">
              {discovery.businessSummary}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/90 p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Core Offering
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-100">
              {discovery.coreOffering}
            </p>
          </div>
        </div>

        {/* Audience Segments, Customer Needs, Pain Points */}
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.06] bg-[#111426]/55 p-4">
            <h3 className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Audience Segments
            </h3>
            <BulletList items={discovery.audienceSegments} />
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-[#111426]/55 p-4">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
              Customer Needs
            </h3>
            <BulletList items={discovery.customerNeeds} />
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-[#111426]/55 p-4">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
              Pain Points
            </h3>
            <BulletList items={discovery.painPoints} />
          </div>
        </div>

        {/* Values & Personality */}
        <div className="grid gap-6 border-t border-white/[0.06] pt-6 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Brand Values
            </h3>
            <div className="flex flex-wrap gap-2">
              {discovery.brandValues.map((val) => (
                <Badge key={val} variant="info">
                  {val}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Brand Personality
            </h3>
            <div className="flex flex-wrap gap-2">
              {discovery.brandPersonality.map((trait) => (
                <Badge key={trait} variant="accent">
                  {trait}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Differentiators */}
        <div className="border-t border-white/[0.06] pt-6">
          <h3 className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
            <Lightbulb className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Key Differentiators
          </h3>
          <BulletList items={discovery.differentiators} />
        </div>

        {/* Assumptions & Open Questions */}
        <div className="grid gap-6 border-t border-white/[0.06] pt-6 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              Strategic Assumptions
            </h3>
            <BulletList
              items={discovery.assumptions}
              emptyText="No implicit assumptions recorded."
            />
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
              <HelpCircle className="h-3.5 w-3.5 text-[#8D92B5]" aria-hidden="true" />
              Open Questions
            </h3>
            <BulletList
              items={discovery.openQuestions}
              emptyText="No open questions identified."
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
