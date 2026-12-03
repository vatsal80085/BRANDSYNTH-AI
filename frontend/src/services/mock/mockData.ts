import type {
  BrandIdentityResult,
  BrandProjectDetail,
  BrandProjectSummary,
  BusinessBrief,
} from '../../types/brand';

export const INITIAL_MOCK_PROJECTS: BrandProjectDetail[] = [
  {
    projectId: 'proj-milletcraft-001',
    name: 'MilletCraft',
    status: 'ready',
    latestRunId: 'run-milletcraft-001',
    runStatus: 'completed',
    createdAt: '2026-12-01T10:15:00.000Z',
    updatedAt: '2026-12-01T10:16:12.000Z',
    completedAt: '2026-12-01T10:16:12.000Z',
    businessBrief: {
      businessName: 'MilletCraft',
      description:
        'A plant-based snack startup selling roasted millet-based high-protein snacks for busy urban professionals seeking wholesome daily nutrition.',
      industry: 'Food and Beverage',
      targetAudience:
        'Health-conscious urban professionals in India aged 24–40',
      tonePreferences: ['energetic', 'trustworthy', 'accessible', 'warm'],
      valuesKeywords: ['wholesome', 'transparent', 'sustainable', 'daily fuel'],
      knownCompetitors: ['Yoga Bar', 'RiteBite Max Protein', 'Slurrp Farm'],
      colourPreferences: ['warm terracotta', 'natural green'],
      colourAvoid: ['neon pink', 'clinical blue'],
      practicalConstraints: [
        'Packaging must remain legible at small retail shelf sizes',
        'High-contrast nutrition callouts required',
      ],
    },
    result: {
      discovery: {
        businessSummary:
          'MilletCraft is a modern Indian nutrition brand transforming ancient grains into convenient, high-protein savory and lightly seasoned snacks for workday consumption.',
        coreOffering:
          'Roasted, baked millet-based protein snacks combining indigenous Indian millets with clean plant protein.',
        audienceSegments: [
          'Urban corporate & tech professionals seeking 4 PM desk snacks',
          'Fitness-oriented millennials replacing fried namkeen with clean protein',
          'Busy commuters buying single-serve grab-and-go nutrition packs',
        ],
        customerNeeds: [
          'Sustained afternoon energy without sugar crashes',
          'Honest ingredient labels free of palm oil and artificial sweeteners',
          'Savory Indian flavor familiarity in a modern nutrition format',
        ],
        painPoints: [
          'Protein bars taste overly sweet and chalky for daily savory snacking',
          'Traditional Indian snacks are high in refined flour and oil',
          'Distrust of exaggerated health claims on packaged foods',
        ],
        brandValues: ['Ingredient Transparency', 'Everyday Vitality', 'Local Grain Heritage', 'Accessibility'],
        brandPersonality: ['Energetic', 'Grounded', 'Credible', 'Approachable'],
        differentiators: [
          'Savory roasted millet crunch rather than sugar-heavy dessert bars',
          'Complete amino-acid plant protein disclosure per serving',
          'Locally sourced pearl and finger millet supply chain',
        ],
        assumptions: [
          'Initial distribution targets D2C e-commerce and quick-commerce platforms in Tier-1 Indian metros.',
          'Price positioning sits in the accessible-premium everyday snack bracket.',
        ],
        openQuestions: [
          'Which hero flavor SKU (spiced masala, herb sea salt, or peri-peri) will lead launch marketing?',
          'Will multipack boxes or single-serve impulse pouches drive primary trial?',
        ],
      },
      marketResearch: {
        available: true,
        competitors: [
          {
            name: 'Yoga Bar',
            positioning: 'Everyday clean-label breakfast and protein bars for urban Indians.',
            strengths: ['Strong retail distribution', 'Recognizable clean-ingredient trust'],
            weaknesses: ['Heavily skewed toward sweet bars and muesli rather than savory crunch'],
          },
          {
            name: 'Slurrp Farm',
            positioning: 'Millet-first nutrition designed primarily for children and families.',
            strengths: ['Deep millet credibility', 'Warm family storytelling'],
            weaknesses: ['Visual identity feels kid-centric rather than adult workday fuel'],
          },
        ],
        marketTrends: [
          'Rapid growth of quick-commerce snacking purchases in metro India',
          'Rising preference for indigenous grains (ragi, jowar, bajra) over imported oats',
          'Shift from sweet protein bars toward savory functional snacks',
        ],
        positioningGaps: [
          'Few brands combine adult workday credibility with savory millet-based protein',
          'Opportunity for bold, unpretentious packaging without clinical gym clichés',
        ],
        opportunities: [
          'Own the "4 PM Workday Crunch" ritual across quick-commerce banners',
          'Highlight protein-per-rupee and roasted grain clarity on front-of-pack',
        ],
        confidenceLevel: 'medium',
        researchDisclaimer:
          'Competitor notes reflect brief-supplied context and structured category synthesis; verify live shelf pricing and trademark clearance before launch.',
      },
      strategy: {
        positioningStatement:
          'For busy urban professionals in India who want satisfying afternoon fuel without junk ingredients, MilletCraft is the plant-based snack brand that delivers savory roasted millet protein with honest, grounded energy.',
        brandPromise:
          'Real Indian grains, clean plant protein, and bold crunch in every handful — never chalky, never hidden behind buzzwords.',
        voiceAndToneDescriptors: ['Energetic', 'Plain-spoken', 'Trustworthy', 'Warmly Confident'],
        dos: [
          'Lead with real ingredient percentages and protein grams upfront',
          'Use crisp, active verbs that reflect afternoon momentum',
          'Celebrate Indian millets with modern clarity rather than nostalgia alone',
        ],
        donts: [
          'Avoid aggressive bodybuilding clichés or unrealistic weight-loss promises',
          'Do not bury nutritional facts in fine print or vague superlatives',
        ],
        messagingPillars: [
          'Savory Protein Without the Sugar Crash',
          'Ancient Grains Rebuilt for Modern Workdays',
          'Nothing Artificial, Everything Disclosed',
        ],
        taglines: [
          'Real grains. Honest fuel.',
          'Crunch that works as hard as you do.',
          'The 4 PM upgrade.',
          'Millet-powered everyday energy.',
        ],
        nameSuggestions: [
          {
            name: 'MilletCraft',
            rationale: 'Preserves the founder-selected name while signaling deliberate grain craftsmanship.',
          },
          {
            name: 'GrainPulse',
            rationale: 'Connects indigenous grains with active daily energy.',
          },
          {
            name: 'RoastRoot',
            rationale: 'Highlights roasted texture and grounded agricultural roots.',
          },
        ],
      },
      visualIdentity: {
        palette: [
          {
            role: 'primary',
            name: 'Harvest Terracotta',
            hex: '#C84B28',
            usage: 'Primary brand mark, hero packaging bands, and primary call-to-action buttons',
          },
          {
            role: 'secondary',
            name: 'Millet Emerald',
            hex: '#245938',
            usage: 'Plant-protein badges, ingredient callout pills, and trust highlights',
          },
          {
            role: 'accent',
            name: 'Sunlit Amber',
            hex: '#E59A2B',
            usage: 'Flavor ribbons, key protein metrics, and energetic highlights',
          },
          {
            role: 'neutral',
            name: 'Oat Cream',
            hex: '#FBF7F0',
            usage: 'Primary breathable background canvas for web and pack panels',
          },
        ],
        colourRationale:
          'Warm terracotta and sunlit amber convey roasted warmth and energy while avoiding clinical blues or neon shades; deep millet emerald grounds natural plant-based credibility against a clean oat cream surface.',
        typography: {
          heading: {
            role: 'heading',
            fontFamily: 'Outfit',
            category: 'sans-serif',
            fallbacks: ['Plus Jakarta Sans', 'Segoe UI', 'sans-serif'],
            usageRationale:
              'Friendly geometric proportions that remain punchy and legible on quick-commerce thumbnails.',
          },
          body: {
            role: 'body',
            fontFamily: 'Nunito Sans',
            category: 'sans-serif',
            fallbacks: ['Inter', 'system-ui', 'sans-serif'],
            usageRationale:
              'Warm, open counters ideal for ingredient tables, mobile product cards, and nutrition copy.',
          },
        },
        logoConcept: {
          conceptName: 'MilletCraft Grain-Spark Lockup',
          logoStyle: 'Bold geometric emblem paired with clean rounded wordmark',
          symbolIdea:
            'A minimal stylized millet stalk composed of three upward-angled kernels forming a subtle forward spark.',
          wordmarkTreatment:
            'Custom-kerned Outfit Bold title-case wordmark in Harvest Terracotta or Deep Charcoal with tight tracking.',
          compositionNotes:
            'Designed to scale down cleanly to 24px app favicons and remain crisp in single-color foil or kraft pouch print.',
        },
        imageryStyle:
          'Overhead natural daylight photography of roasted millet puffs alongside raw whole grains, tactile matte bowls, and realistic desk-break contexts.',
        uiStyleGuidelines: [
          'Use rounded 12px cards with 1px warm stone borders (#E7E0D6) and generous padding.',
          'Keep nutrition badges high-contrast (>= 4.5:1) using Millet Emerald or dark espresso ink on Oat Cream.',
          'Reserve Sunlit Amber strictly for key highlights and protein callout badges.',
        ],
      },
      validation: {
        overallStatus: 'pass',
        validationScore: 94,
        checks: {
          completeness: {
            label: 'Completeness',
            passed: true,
            detail: 'All discovery, strategy, and visual identity fields populated.',
          },
          hexColourFormat: {
            label: 'HEX Colour Format',
            passed: true,
            detail: 'All 4 palette colours match valid #RRGGBB format.',
          },
          wcagContrast: {
            label: 'WCAG AA Contrast',
            passed: true,
            detail: 'Primary terracotta (#C84B28) and emerald (#245938) meet AA contrast against Oat Cream (#FBF7F0).',
          },
          toneToPaletteAlignment: {
            label: 'Tone-to-Palette Alignment',
            passed: true,
            detail: 'Warm, energetic terracotta & amber palette matches energetic/warm tone preferences.',
          },
          taglineToVoiceAlignment: {
            label: 'Tagline-to-Voice Alignment',
            passed: true,
            detail: 'Taglines stay concise, plain-spoken, and free of unverified claims.',
          },
          audienceFit: {
            label: 'Audience Fit',
            passed: true,
            detail: 'Workday snacking positioning aligns directly with urban Indian professionals.',
          },
        },
        internalContradictions: [],
        issues: [
          {
            id: 'val-mc-01',
            severity: 'minor',
            category: 'Contrast Advisory',
            message: 'Sunlit Amber (#E59A2B) should not be used for white-text buttons.',
            affectedSection: 'visualIdentity.palette',
            suggestion: 'Pair Sunlit Amber backgrounds exclusively with dark charcoal text (#1F1A17) to preserve WCAG AA contrast.',
          },
        ],
        actionableSuggestions: [
          'Confirm trademark availability for MilletCraft and GrainPulse before packaging print.',
          'Pair Sunlit Amber accent badges with dark text rather than white text.',
        ],
      },
    },
  },
  {
    projectId: 'proj-ledgerpulse-002',
    name: 'LedgerPulse',
    status: 'ready',
    latestRunId: 'run-ledgerpulse-002',
    runStatus: 'completed_with_warnings',
    createdAt: '2026-11-28T14:30:00.000Z',
    updatedAt: '2026-11-28T14:31:05.000Z',
    completedAt: '2026-11-28T14:31:05.000Z',
    businessBrief: {
      businessName: 'LedgerPulse',
      description:
        'Automated invoice reconciliation and real-time cash-flow forecasting platform built for SMB finance controllers and accounting teams.',
      industry: 'FinTech SaaS',
      targetAudience:
        'Finance controllers and CFOs at growing SMEs in Southeast Asia',
      tonePreferences: ['reliable', 'sharp', 'transparent'],
      valuesKeywords: ['accuracy', 'clarity', 'speed'],
      knownCompetitors: [],
      colourPreferences: ['deep navy', 'teal'],
      colourAvoid: ['bright yellow'],
      practicalConstraints: ['Must support high-contrast dashboard UI'],
    },
    result: {
      discovery: {
        businessSummary:
          'LedgerPulse eliminates manual spreadsheet reconciliation by syncing multi-bank feeds with automated invoice matching and forward cash-flow modeling.',
        coreOffering:
          'Automated B2B invoice reconciliation and 90-day cash-flow forecasting software.',
        audienceSegments: [
          'SME finance controllers managing multi-currency vendor invoices',
          'Fractional CFOs overseeing 5–20 growth-stage client books',
        ],
        customerNeeds: [
          'Audit-ready reconciliation trails with zero manual CSV stitching',
          'Immediate visibility into upcoming cash shortfalls',
        ],
        painPoints: [
          'Month-end close takes 7–10 days due to mismatched bank references',
          'Legacy ERP dashboards feel cluttered and slow',
        ],
        brandValues: ['Audit Accuracy', 'Operational Clarity', 'Predictability'],
        brandPersonality: ['Sharp', 'Dependable', 'Composed', 'Analytical'],
        differentiators: [
          '90-second automated ledger matching with explainable audit links',
          'Built specifically for multi-bank SME workflows in Southeast Asia',
        ],
        assumptions: [
          'Primary buyer is a finance controller rather than a solo freelancer.',
        ],
        openQuestions: [
          'Which local accounting suites (Xero, QuickBooks, Zoho Books) are prioritized for v1 connectors?',
        ],
      },
      marketResearch: {
        available: false,
        unavailableReason:
          'Market research was skipped for this run because no competitor references were provided and Sprint 3 live web research is not enabled.',
        competitors: [],
        marketTrends: [],
        positioningGaps: [],
        opportunities: [],
        confidenceLevel: 'unavailable',
        researchDisclaimer:
          'No external market research was retrieved for this project.',
      },
      strategy: {
        positioningStatement:
          'For SME finance controllers tired of slow spreadsheet closes, LedgerPulse is the FinTech reconciliation platform that delivers real-time cash clarity with verifiable accuracy.',
        brandPromise:
          'Close your books faster with every number traceable to its source transaction.',
        voiceAndToneDescriptors: ['Sharp', 'Transparent', 'Calmly Authoritative'],
        dos: [
          'State concrete time savings and reconciliation mechanics clearly',
          'Maintain calm, precise financial terminology',
        ],
        donts: [
          'Avoid playful consumer-app slang or exaggerated AI hype',
          'Never imply automated legal or tax sign-off',
        ],
        messagingPillars: [
          'Zero-Guesswork Reconciliation',
          '90-Day Cash Clarity',
          'Audit Trails Built In',
        ],
        taglines: [
          'Every rupee and dollar accounted for.',
          'Close faster. Forecast clearly.',
          'Cash-flow clarity without the spreadsheets.',
        ],
        nameSuggestions: [
          {
            name: 'LedgerPulse',
            rationale: 'Combines accounting rigor (Ledger) with real-time financial visibility (Pulse).',
          },
        ],
      },
      visualIdentity: {
        palette: [
          {
            role: 'primary',
            name: 'Deep Harbor Navy',
            hex: '#102A43',
            usage: 'Primary navigation, headings, and institutional trust anchors',
          },
          {
            role: 'secondary',
            name: 'Slate Steel',
            hex: '#334E68',
            usage: 'Secondary labels, table headers, and muted UI chrome',
          },
          {
            role: 'accent',
            name: 'Signal Teal',
            hex: '#0E9F6E',
            usage: 'Reconciled status badges, positive cash indicators, and primary CTAs',
          },
          {
            role: 'neutral',
            name: 'Crisp Alabaster',
            hex: '#F8FAFC',
            usage: 'Clean dashboard canvas and high-density table surfaces',
          },
        ],
        colourRationale:
          'Deep Harbor Navy anchors financial trust while Signal Teal communicates verified reconciliation and forward momentum without aggressive neon tones.',
        typography: {
          heading: {
            role: 'heading',
            fontFamily: 'Plus Jakarta Sans',
            category: 'sans-serif',
            fallbacks: ['Inter', 'system-ui', 'sans-serif'],
            usageRationale:
              'Clean geometric precision suited to modern B2B SaaS marketing and dashboard titles.',
          },
          body: {
            role: 'body',
            fontFamily: 'Inter',
            category: 'sans-serif',
            fallbacks: ['Segoe UI', 'sans-serif'],
            usageRationale:
              'Tabular numerals and crisp x-height ensure effortless scanning of financial tables.',
          },
          accent: {
            role: 'accent',
            fontFamily: 'JetBrains Mono',
            category: 'monospace',
            fallbacks: ['Consolas', 'monospace'],
            usageRationale:
              'Monospace alignment for invoice IDs, currency figures, and reconciliation hashes.',
          },
        },
        logoConcept: {
          conceptName: 'LedgerPulse Dual-Bar Pulse Mark',
          logoStyle: 'Minimalist geometric monogram',
          symbolIdea:
            'Two aligned ledger bars bridged by a single crisp pulse line representing real-time reconciliation.',
          wordmarkTreatment:
            'Semi-bold Plus Jakarta Sans wordmark in Deep Harbor Navy with subtle accent colour on the pulse line.',
          compositionNotes:
            'Horizontal lockup optimized for SaaS top navigation bars and invoice PDF headers.',
        },
        imageryStyle:
          'Clean UI product previews paired with uncluttered architectural workspace photography in cool natural tones.',
        uiStyleGuidelines: [
          'Use tabular-nums across all financial tables and KPI summaries.',
          'Maintain strict 8px grid alignment with subtle 1px #E2E8F0 borders.',
        ],
      },
      validation: {
        overallStatus: 'warn',
        validationScore: 86,
        checks: {
          completeness: {
            label: 'Completeness',
            passed: true,
            detail: 'Core strategy and visual identity complete; market research unavailable.',
          },
          hexColourFormat: {
            label: 'HEX Colour Format',
            passed: true,
            detail: 'All palette colours are valid 6-digit HEX codes.',
          },
          wcagContrast: {
            label: 'WCAG AA Contrast',
            passed: true,
            detail: 'Primary navy and slate meet WCAG AA/AAA text contrast on Crisp Alabaster.',
          },
          toneToPaletteAlignment: {
            label: 'Tone-to-Palette Alignment',
            passed: true,
            detail: 'Navy and teal palette aligns with reliable, sharp tone descriptors.',
          },
          taglineToVoiceAlignment: {
            label: 'Tagline-to-Voice Alignment',
            passed: false,
            detail: 'One tagline references "rupee and dollar" while target market is broad Southeast Asia.',
          },
          audienceFit: {
            label: 'Audience Fit',
            passed: true,
            detail: 'Messaging directly addresses SME finance controllers.',
          },
        },
        internalContradictions: [
          'Tagline 1 specifies "rupee and dollar", which may feel narrower than Southeast Asia.',
        ],
        issues: [
          {
            id: 'val-lp-01',
            severity: 'major',
            category: 'Regional Consistency',
            message: 'Tagline mentions "rupee and dollar" instead of region-neutral currency phrasing for Southeast Asia.',
            affectedSection: 'strategy.taglines',
            suggestion: 'Update tagline to "Every currency accounted for." or "Every ledger balanced in real time."',
          },
          {
            id: 'val-lp-02',
            severity: 'minor',
            category: 'Market Research',
            message: 'No competitor benchmarks were supplied or retrieved.',
            affectedSection: 'marketResearch',
            suggestion: 'Add known regional competitors to the brief if competitive differentiation is needed.',
          },
        ],
        actionableSuggestions: [
          'Replace currency-specific wording in Tagline 1 with multi-currency phrasing.',
          'Use Signal Teal with dark text or verify white-on-teal contrast at small badge sizes.',
        ],
      },
    },
  },
];

export function buildSummaryFromDetail(
  detail: BrandProjectDetail,
): BrandProjectSummary {
  return {
    projectId: detail.projectId,
    name: detail.name,
    industry: detail.businessBrief.industry,
    status: detail.status,
    latestRunId: detail.latestRunId,
    taglinePreview: detail.result?.strategy.taglines[0],
    validationStatus: detail.result?.validation.overallStatus,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  };
}

export function synthesizeMockResult(brief: BusinessBrief): BrandIdentityResult {
  const brandTitle =
    brief.businessName?.trim() ||
    `${brief.industry.split(/\s+/)[0] || 'Nova'}Craft`;
  const tones =
    brief.tonePreferences.length > 0
      ? brief.tonePreferences
      : ['trustworthy', 'modern', 'clear'];
  const values =
    brief.valuesKeywords.length > 0
      ? brief.valuesKeywords
      : ['Clarity', 'Reliability', 'Craft'];

  const lowerCorpus = `${brief.industry} ${brief.description} ${brief.colourPreferences.join(' ')}`.toLowerCase();
  const isEcoOrFood =
    lowerCorpus.includes('food') ||
    lowerCorpus.includes('green') ||
    lowerCorpus.includes('sustain') ||
    lowerCorpus.includes('organic') ||
    lowerCorpus.includes('wellness');

  const palette = isEcoOrFood
    ? [
        {
          role: 'primary',
          name: 'Forest Sage',
          hex: '#245938',
          usage: 'Primary brand mark, hero surfaces, and trust anchors',
        },
        {
          role: 'secondary',
          name: 'Terracotta Clay',
          hex: '#C84B28',
          usage: 'Secondary accents, category labels, and callouts',
        },
        {
          role: 'accent',
          name: 'Warm Ochre',
          hex: '#D9822B',
          usage: 'Interactive highlights and badge accents',
        },
        {
          role: 'neutral',
          name: 'Warm Linen',
          hex: '#FAF7F2',
          usage: 'Clean page surfaces and generous whitespace',
        },
      ]
    : [
        {
          role: 'primary',
          name: 'Cobalt Indigo',
          hex: '#312E81',
          usage: 'Primary navigation, brand mark, and key headers',
        },
        {
          role: 'secondary',
          name: 'Slate Blue',
          hex: '#475569',
          usage: 'Secondary UI chrome, supporting cards, and captions',
        },
        {
          role: 'accent',
          name: 'Electric Cyan',
          hex: '#0284C7',
          usage: 'Call-to-action buttons and active highlights',
        },
        {
          role: 'neutral',
          name: 'Porcelain White',
          hex: '#F8FAFC',
          usage: 'Primary light canvas and card backgrounds',
        },
      ];

  const hasCompetitors = brief.knownCompetitors.length > 0;

  return {
    discovery: {
      businessSummary: `${brandTitle} operates in ${brief.industry}, built around: ${brief.description}`,
      coreOffering: brief.description,
      audienceSegments: [
        brief.targetAudience,
        `Early adopters in ${brief.industry} seeking ${tones[0]} experiences`,
      ],
      customerNeeds: [
        `Clear, dependable value tailored to ${brief.targetAudience}`,
        `Consistent ${tones.slice(0, 2).join(' and ')} communication across touchpoints`,
      ],
      painPoints: [
        `Fragmented alternatives in ${brief.industry} with unclear differentiation`,
        'Lack of transparent brand positioning and visual cohesion',
      ],
      brandValues: values,
      brandPersonality: tones,
      differentiators: [
        `Focused execution tailored specifically for ${brief.targetAudience}`,
        ...(brief.practicalConstraints.length > 0
          ? [`Designed within key constraints: ${brief.practicalConstraints.join('; ')}`]
          : ['Cohesive verbal and visual identity system']),
      ],
      assumptions: [
        ...(brief.businessName
          ? []
          : ['No fixed business name provided; candidate naming options generated.']),
        'Initial launch channels prioritize digital web and mobile touchpoints.',
      ],
      openQuestions: [
        'Which primary acquisition channel will reach your target audience first?',
        'Are trademark and domain availability checks completed for the preferred name?',
      ],
    },
    marketResearch: hasCompetitors
      ? {
          available: true,
          competitors: brief.knownCompetitors.slice(0, 3).map((comp) => ({
            name: comp,
            positioning: `Established ${brief.industry} competitor noted in your business brief.`,
            strengths: ['Existing market familiarity', 'Established customer base'],
            weaknesses: [
              `Less tailored to ${brief.targetAudience} with a ${tones[0]} voice`,
            ],
          })),
          marketTrends: [
            `Growing expectation for ${tones[0]} and transparent brands in ${brief.industry}`,
            'Shift toward cohesive digital-first brand systems',
          ],
          positioningGaps: [
            `Opportunity to differentiate from ${brief.knownCompetitors[0]} through sharper audience focus`,
          ],
          opportunities: [
            `Anchor brand messaging around ${values[0]} and ${tones[0]} proof points`,
          ],
          confidenceLevel: 'low',
          researchDisclaimer:
            'Generated in local mock mode from brief-supplied competitor names; verify market claims with live Sprint 3 research when enabled.',
        }
      : {
          available: false,
          unavailableReason:
            'No known competitors were provided and live Sprint 3 Market Research is not enabled in mock mode.',
          competitors: [],
          marketTrends: [],
          positioningGaps: [],
          opportunities: [],
          confidenceLevel: 'unavailable',
          researchDisclaimer:
            'Market research data is optional and unavailable for this brief.',
        },
    strategy: {
      positioningStatement: `For ${brief.targetAudience}, ${brandTitle} is the ${brief.industry} brand that delivers ${brief.description.slice(0, 120)}${brief.description.length > 120 ? '…' : ''} with a ${tones.join(', ')} experience.`,
      brandPromise: `Deliver dependable ${brief.industry.toLowerCase()} value grounded in ${values.slice(0, 3).join(', ').toLowerCase()}.`,
      voiceAndToneDescriptors: tones,
      dos: [
        `Maintain a ${tones[0]} and concrete voice tailored to ${brief.targetAudience}`,
        'Back every positioning claim with specific product outcomes',
      ],
      donts: [
        'Avoid generic clichés or unsubstantiated superlatives',
        ...(brief.colourAvoid.length > 0
          ? [`Avoid visual cues tied to excluded colours (${brief.colourAvoid.join(', ')})`]
          : ['Avoid inconsistent shifts in tone across channels']),
      ],
      messagingPillars: [
        `${values[0]} at the Core`,
        `Built for ${brief.targetAudience.slice(0, 48)}`,
        `${tones[0].charAt(0).toUpperCase() + tones[0].slice(1)} by Design`,
      ],
      taglines: [
        `${brandTitle}: ${values[0]} in every detail.`,
        `Built for ${brief.targetAudience.split(' ').slice(0, 5).join(' ')}.`,
        `${brief.industry}, made ${tones[0]}.`,
      ],
      nameSuggestions: brief.businessName
        ? [
            {
              name: brief.businessName,
              rationale: 'Preserves your submitted business name.',
            },
            {
              name: `${brandTitle} Studio`,
              rationale: 'Optional descriptor variation for expanded offerings.',
            },
          ]
        : [
            {
              name: brandTitle,
              rationale: 'Derived from your core industry and positioning cues.',
            },
            {
              name: `True${brandTitle}`,
              rationale: 'Emphasizes authenticity and audience trust.',
            },
          ],
    },
    visualIdentity: {
      palette,
      colourRationale: `Selected to reflect ${tones.join(', ')} personality traits${brief.colourPreferences.length > 0 ? ` while incorporating preferences (${brief.colourPreferences.join(', ')})` : ''}${brief.colourAvoid.length > 0 ? ` and avoiding ${brief.colourAvoid.join(', ')}` : ''}.`,
      typography: {
        heading: {
          role: 'heading',
          fontFamily: 'Plus Jakarta Sans',
          category: 'sans-serif',
          fallbacks: ['Inter', 'Segoe UI', 'sans-serif'],
          usageRationale: 'Modern geometric hierarchy suited to clear brand headlines.',
        },
        body: {
          role: 'body',
          fontFamily: 'Inter',
          category: 'sans-serif',
          fallbacks: ['system-ui', 'sans-serif'],
          usageRationale: 'High legibility across web copy, UI labels, and documentation.',
        },
      },
      logoConcept: {
        conceptName: `${brandTitle} Monogram & Wordmark`,
        logoStyle: 'Clean geometric symbol paired with balanced sans-serif wordmark',
        symbolIdea: `An abstract emblem connecting ${brief.industry.toLowerCase()} precision with ${tones[0]} momentum.`,
        wordmarkTreatment: `Balanced medium-weight Plus Jakarta Sans wordmark in ${palette[0].hex}.`,
        compositionNotes: 'Works horizontally in headers and as a standalone icon at 24px favicon scale.',
      },
      imageryStyle: `Crisp, natural-light editorial visuals highlighting ${brief.industry.toLowerCase()} workflows and real customer context.`,
      uiStyleGuidelines: [
        'Use generous card padding and clear visual hierarchy between strategy and visual tokens.',
        'Maintain WCAG AA contrast (>= 4.5:1) for all primary text and interactive controls.',
      ],
    },
    validation: {
      overallStatus: 'pass',
      validationScore: 91,
      checks: {
        completeness: {
          label: 'Completeness',
          passed: true,
          detail: 'All required discovery, strategy, and visual identity sections are present.',
        },
        hexColourFormat: {
          label: 'HEX Colour Format',
          passed: true,
          detail: 'All generated palette colours use valid #RRGGBB HEX codes.',
        },
        wcagContrast: {
          label: 'WCAG AA Contrast',
          passed: true,
          detail: 'Primary and neutral pairings achieve >= 4.5:1 contrast.',
        },
        toneToPaletteAlignment: {
          label: 'Tone-to-Palette Alignment',
          passed: true,
          detail: 'Colour mood aligns with requested tone preferences.',
        },
        taglineToVoiceAlignment: {
          label: 'Tagline-to-Voice Alignment',
          passed: true,
          detail: 'Taglines match voice descriptors and avoid prohibited clichés.',
        },
        audienceFit: {
          label: 'Audience Fit',
          passed: true,
          detail: 'Positioning and messaging directly target the specified audience.',
        },
      },
      internalContradictions: [],
      issues: [],
      actionableSuggestions: [
        'Verify domain and trademark availability before finalizing launch assets.',
      ],
      note: 'Generated via local mock workflow.',
    },
  };
}
