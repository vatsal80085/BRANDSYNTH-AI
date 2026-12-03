import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  FolderKanban,
  Globe2,
  Megaphone,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, CardContent } from '../components/ui';

const PIPELINE_NODES = [
  {
    code: 'INPUT',
    title: 'Business Brief',
    subtitle: 'Validated JSON brief',
    icon: FileText,
    accent: 'from-slate-400/20 to-slate-500/5 text-slate-200 border-white/15',
  },
  {
    code: 'NODE 01',
    title: 'Brand Discovery',
    subtitle: 'Profile & pain points',
    icon: Compass,
    accent: 'from-violet-500/25 to-indigo-500/10 text-[#C4B5FD] border-violet-400/30',
  },
  {
    code: 'NODE 02',
    title: 'Market Research',
    subtitle: 'Sprint 3 · Optional',
    icon: Globe2,
    accent: 'from-sky-500/20 to-indigo-500/5 text-sky-300 border-sky-400/25',
  },
  {
    code: 'NODE 03',
    title: 'Brand Strategy',
    subtitle: 'Positioning & taglines',
    icon: Megaphone,
    accent: 'from-violet-500/25 to-purple-500/10 text-[#C4B5FD] border-violet-400/30',
  },
  {
    code: 'NODE 04',
    title: 'Visual Identity',
    subtitle: 'HEX, type & logo brief',
    icon: Palette,
    accent: 'from-indigo-500/25 to-violet-500/10 text-indigo-200 border-indigo-400/30',
  },
  {
    code: 'NODE 05',
    title: 'Consistency Check',
    subtitle: 'Score & WCAG audit',
    icon: ShieldCheck,
    accent: 'from-emerald-500/20 to-teal-500/5 text-emerald-300 border-emerald-400/30',
  },
];

const WORKFLOW_FEATURES = [
  {
    step: '01',
    title: 'Brand Discovery Agent',
    badge: 'Implemented',
    badgeVariant: 'success' as const,
    icon: Compass,
    description:
      'Extracts structured business summary, core offering, audience segments, customer needs, pain points, differentiators, assumptions, and open questions.',
  },
  {
    step: '02',
    title: 'Market Research Agent',
    badge: 'Sprint 3 · Optional',
    badgeVariant: 'info' as const,
    icon: Globe2,
    description:
      'Surfaces competitor positioning, strengths, weaknesses, market trends, and positioning gaps with explicit confidence levels and unavailable-state fallback.',
  },
  {
    step: '03',
    title: 'Brand Strategy Agent',
    badge: 'Implemented',
    badgeVariant: 'success' as const,
    icon: Megaphone,
    description:
      'Synthesizes positioning statement, brand promise, voice & tone descriptors, copywriting do’s and don’ts, messaging pillars, 3–5 taglines, and name ideas.',
  },
  {
    step: '04',
    title: 'Visual Identity Agent',
    badge: 'Implemented',
    badgeVariant: 'success' as const,
    icon: Palette,
    description:
      'Produces validated HEX colour palettes, heading & body typography pairings with fallbacks, written logo concept directions, imagery style, and UI rules.',
  },
  {
    step: '05',
    title: 'Consistency Validator',
    badge: 'Validation Loop',
    badgeVariant: 'accent' as const,
    icon: ShieldCheck,
    description:
      'Evaluates completeness, HEX format, WCAG AA contrast, tone-to-palette alignment, tagline-to-voice fit, and internal contradictions on a 0–100 scale.',
  },
  {
    step: '06',
    title: 'Targeted Refinement',
    badge: 'Sprint 4 · Planned',
    badgeVariant: 'warning' as const,
    icon: SlidersHorizontal,
    description:
      'Planned revision workflow enabling section-level feedback (tone, taglines, palette, typography, positioning) without overwriting unaffected brand sections.',
  },
];

const HOW_IT_WORKS = [
  {
    num: '01',
    title: 'Submit a Structured Business Brief',
    detail:
      'Provide your business description, industry, target audience, tone preferences, values, colour guardrails, and practical constraints.',
  },
  {
    num: '02',
    title: 'Orchestrate Typed Multi-Agent Execution',
    detail:
      'BrandSynth AI runs specialized Discovery, Strategy, and Visual Identity agents sequentially over a shared typed LangGraph state.',
  },
  {
    num: '03',
    title: 'Monitor Real-Time Generation & Validation',
    detail:
      'Track queued, running, and completed pipeline steps live while the validator checks HEX codes, contrast, and brief alignment.',
  },
  {
    num: '04',
    title: 'Review an Agency-Ready Brand Package',
    detail:
      'Explore your structured brand identity across dedicated strategy, palette, typography specimen, logo direction, and validation views.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#111426]/85 px-6 py-14 shadow-[0_30px_90px_-30px_rgba(139,92,246,0.3)] sm:px-12 sm:py-20">
        {/* Subtle hero grid & glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(139,92,246,0.18),transparent_58%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/2 h-56 w-[640px] -translate-x-1/2 rounded-full bg-[#6366F1]/15 blur-[100px]"
        />

        <div className="relative mx-auto max-w-3xl text-center">
          <Badge variant="accent" dot>
            Multi-Agent LangGraph Brand Synthesis
          </Badge>

          <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
            BrandSynth AI builds{' '}
            <span className="animate-shimmer-flow bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#6366F1] bg-clip-text text-transparent">
              cohesive brand identities
            </span>{' '}
            from a single brief
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#A5A8C2] sm:text-lg">
            Transform an unstructured business idea into a validated brand
            strategy, HEX colour system, typography pairing, and written logo
            direction through coordinated Discovery, Strategy, Visual Identity,
            and Consistency Validation agents.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={() => navigate('/brands/new')}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Get Started
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate('/dashboard')}
              leftIcon={<FolderKanban className="h-4 w-4 text-[#A78BFA]" />}
            >
              Open Dashboard
            </Button>
          </div>
        </div>

        {/* Visual Multi-Agent Workflow Representation */}
        <div className="relative mt-14 rounded-2xl border border-white/[0.08] bg-[#090B16]/85 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#C4B5FD]">
              <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
              <span>Multi-Agent Branding Pipeline</span>
            </div>
            <span className="font-mono text-[11px] text-[#7C81A6]">
              Typed BrandState · Sequential Orchestration
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {PIPELINE_NODES.map((node, index) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.code}
                  className="group relative flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#171B30]/90 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400/40 hover:shadow-[0_10px_28px_-12px_rgba(139,92,246,0.45)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-gradient-to-br ${node.accent}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] text-[#7C81A6]">
                      {node.code}
                    </span>
                  </div>

                  <div className="mt-3">
                    <p className="font-display text-xs font-semibold text-white">
                      {node.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8D92B5]">
                      {node.subtitle}
                    </p>
                  </div>

                  {index < PIPELINE_NODES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden lg:block absolute -right-2 top-1/2 h-[2px] w-3 -translate-y-1/2 bg-gradient-to-r from-[#8B5CF6]/70 to-[#6366F1]/30"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="mt-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#A78BFA]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Platform Architecture
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Specialized brand agents with strict contracts
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#9BA0C0]">
            Every workflow node reads and writes typed schemas—ensuring
            foundational Sprint 1 generation, optional Sprint 3 research, and
            planned Sprint 4 refinement stay clearly separated.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.step}
                className="group flex flex-col hover:ring-1 hover:ring-violet-400/35 hover:-translate-y-0.5"
              >
                <CardContent className="flex flex-1 flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-[#A78BFA] ring-1 ring-violet-400/25 transition-transform duration-200 group-hover:scale-105">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <Badge variant={feature.badgeVariant}>
                        {feature.badge}
                      </Badge>
                    </div>

                    <div className="mt-5">
                      <span className="font-mono text-[11px] tracking-wider text-[#7C81A6]">
                        MODULE {feature.step}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold text-white">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#9BA0C0]">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="mt-20 rounded-3xl border border-white/[0.07] bg-[#111426]/80 p-8 sm:p-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#A78BFA]">
            How It Works
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            From business brief to validated identity in four steps
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.num}
              className="relative rounded-2xl border border-white/[0.07] bg-[#171B30]/80 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-[#A78BFA]">
                  {item.num}
                </span>
                <CheckCircle2
                  className="h-4 w-4 text-violet-400/50"
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9BA0C0]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.07] pt-8">
          <p className="text-sm text-[#A5A8C2]">
            Ready to synthesize your next brand system?
          </p>
          <Button
            size="md"
            onClick={() => navigate('/brands/new')}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Create a Brand Brief
          </Button>
        </div>
      </section>
    </div>
  );
}
