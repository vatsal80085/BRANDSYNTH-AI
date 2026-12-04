import type {
  BrandIdentityResult,
  BusinessBrief,
  ExecutionMetadata,
} from "../src/types";

export const businessBrief: BusinessBrief = {
  businessName: "Chai & Chapters",
  description:
    "A cozy neighbourhood cafe and bookstore serving specialty chai, local snacks, and curated fiction in a warm reading-friendly space.",
  industry: "Cafe and Bookstore",
  targetAudience:
    "Young professionals, students, and book lovers in Pune who want a calm third place to read and work.",
  tonePreferences: ["warm", "literary", "grounded"],
  valuesKeywords: ["community", "slow living", "curiosity"],
  knownCompetitors: ["Third Wave Coffee", "Pagdandi Books"],
  colourPreferences: ["terracotta", "forest green"],
  colourAvoid: ["neon pink"],
  practicalConstraints: ["budget-friendly signage", "print-first identity"],
};

export const brandResult: BrandIdentityResult = {
  discovery: {
    businessSummary:
      "Chai & Chapters is a neighbourhood cafe and bookstore blending specialty chai with curated fiction.",
    coreOffering: "Specialty chai, local snacks, and curated books in a calm space.",
    audienceSegments: ["Students", "Remote workers", "Book lovers"],
    customerNeeds: ["A calm third place", "Good chai", "A sense of community"],
    painPoints: ["Noisy cafes", "Limited reading-friendly spaces"],
    brandValues: ["Community", "Slow living", "Curiosity"],
    brandPersonality: ["Warm", "Literary", "Grounded"],
    differentiators: ["Book-first curation", "Neighbourhood warmth"],
    assumptions: ["The cafe operates in Pune."],
    openQuestions: ["Will the store host reading events?"],
  },
  marketResearch: null,
  strategy: {
    positioningStatement:
      "For Pune readers who want a calm third place, Chai & Chapters pairs specialty chai with curated books.",
    brandPromise: "A warm corner where every chapter comes with chai.",
    voiceAndToneDescriptors: ["Warm", "Literary", "Grounded"],
    dos: ["Speak like a thoughtful host", "Celebrate slow reading"],
    donts: ["Avoid hype language", "Avoid corporate jargon"],
    messagingPillars: ["Community", "Slow living", "Curated stories"],
    taglines: [
      "Chai & Chapters: community in every detail.",
      "Where community meets everyday craft.",
      "Read slowly, sip warmly.",
    ],
    nameSuggestions: [
      { name: "Chai & Chapters", rationale: "Blends the cafe and bookstore." },
    ],
  },
  visualIdentity: {
    palette: [
      {
        role: "primary",
        name: "Terracotta",
        hex: "#C26D4C",
        usage: "Primary brand surfaces and signage",
      },
      {
        role: "secondary",
        name: "Forest Green",
        hex: "#2F5D46",
        usage: "Reading nooks and secondary panels",
      },
      {
        role: "neutral",
        name: "Warm Cream",
        hex: "#F5EBDD",
        usage: "Backgrounds and packaging",
      },
    ],
    colourRationale:
      "Terracotta and forest green evoke warmth, bookshelves, and calm.",
    typography: {
      heading: {
        role: "heading",
        fontFamily: "Fraunces",
        category: "serif",
        fallbacks: ["Georgia", "serif"],
        usageRationale: "Literary display voice.",
      },
      body: {
        role: "body",
        fontFamily: "Inter",
        category: "sans-serif",
        fallbacks: ["Arial", "sans-serif"],
        usageRationale: "Clean reading on menus and screens.",
      },
    },
    logoConcept: {
      conceptName: "Open Chapter",
      logoStyle: "Hand-drawn wordmark",
      symbolIdea: "An open book shaped like a steaming chai cup.",
      wordmarkTreatment: "Rounded serif wordmark",
      compositionNotes: "Horizontal lockup for signage.",
    },
    imageryStyle: "Warm natural-light photography of books and chai.",
    uiStyleGuidelines: ["Generous whitespace", "Warm cream surfaces"],
  },
  validation: {
    overallStatus: "pass",
    validationScore: 94,
    checks: {},
    internalContradictions: [],
    issues: [],
    actionableSuggestions: [],
    note: null,
  },
};

export const execution: ExecutionMetadata = {
  model: "local-deterministic-v1",
  promptVersion: "v1",
  durationMs: 12,
  modelCalls: 4,
  refinementAttempts: 0,
  steps: [],
  logs: [],
};
