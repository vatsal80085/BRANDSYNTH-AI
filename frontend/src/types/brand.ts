// ---------------------------------------------------------------------------
// API Error Contracts (aligned with backend/src/types/index.ts)
// ---------------------------------------------------------------------------

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'PAYLOAD_TOO_LARGE'
  | 'AI_SERVICE_UNAVAILABLE'
  | 'AI_SERVICE_TIMEOUT'
  | 'AI_OUTPUT_INVALID'
  | 'GENERATION_FAILED'
  | 'DATABASE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface ValidationErrorDetail {
  field: string;
  issue: string;
}

export interface ErrorPayload {
  code: ErrorCode;
  message: string;
  details?: ValidationErrorDetail[];
  requestId: string;
}

export interface ErrorEnvelope {
  error: ErrorPayload;
}

// ---------------------------------------------------------------------------
// Status Enums (aligned with backend/src/types/index.ts & ai-engine)
// ---------------------------------------------------------------------------

export type ProjectStatus = 'draft' | 'generating' | 'ready' | 'failed';

export type RunStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'completed_with_warnings'
  | 'failed';

export type RevisionStatus = 'revising' | 'completed' | 'failed';

export type LangGraphStepKey =
  | 'validate_brief'
  | 'discovery'
  | 'market_research'
  | 'brand_strategy'
  | 'visual_identity'
  | 'consistency_validator'
  | 'assemble_output';

export type StepProgressStatus = 'pending' | 'active' | 'completed' | 'failed' | 'skipped';

export interface RunStepState {
  key: LangGraphStepKey;
  label: string;
  description: string;
  status: StepProgressStatus;
  durationMs?: number;
}

// ---------------------------------------------------------------------------
// Business Brief (Creation Form Schema)
// ---------------------------------------------------------------------------

export interface BusinessBrief {
  businessName?: string;
  description: string;
  industry: string;
  targetAudience: string;
  tonePreferences: string[];
  valuesKeywords: string[];
  knownCompetitors: string[];
  colourPreferences: string[];
  colourAvoid: string[];
  practicalConstraints: string[];
}

// ---------------------------------------------------------------------------
// Brand Results Sections (Discovery, Market Research, Strategy, Visual, Validation)
// ---------------------------------------------------------------------------

export interface BrandDiscovery {
  businessSummary: string;
  coreOffering: string;
  audienceSegments: string[];
  customerNeeds: string[];
  painPoints: string[];
  brandValues: string[];
  brandPersonality: string[];
  differentiators: string[];
  assumptions: string[];
  openQuestions: string[];
}

export interface CompetitorInsight {
  name: string;
  positioning: string;
  strengths: string[];
  weaknesses: string[];
}

export interface MarketResearch {
  available: boolean;
  unavailableReason?: string;
  competitors: CompetitorInsight[];
  marketTrends: string[];
  positioningGaps: string[];
  opportunities: string[];
  confidenceLevel?: 'high' | 'medium' | 'low' | 'unavailable';
  researchDisclaimer?: string;
}

export interface BrandNameSuggestion {
  name: string;
  rationale: string;
}

export interface BrandStrategy {
  positioningStatement: string;
  brandPromise: string;
  voiceAndToneDescriptors: string[];
  dos: string[];
  donts: string[];
  messagingPillars: string[];
  taglines: string[];
  nameSuggestions?: BrandNameSuggestion[];
}

export type ColourRole = 'primary' | 'secondary' | 'accent' | 'neutral';

export interface BrandColourSwatch {
  role: ColourRole | string;
  name: string;
  hex: string;
  usage: string;
}

export interface TypographyPairingItem {
  role: 'heading' | 'body' | 'accent';
  fontFamily: string;
  category: 'serif' | 'sans-serif' | 'display' | 'monospace';
  fallbacks: string[];
  usageRationale: string;
}

export interface LogoConceptDirection {
  conceptName?: string;
  logoStyle: string;
  symbolIdea: string;
  wordmarkTreatment: string;
  compositionNotes?: string;
}

export interface VisualIdentity {
  palette: BrandColourSwatch[];
  colourRationale: string;
  typography: {
    heading: TypographyPairingItem;
    body: TypographyPairingItem;
    accent?: TypographyPairingItem;
  };
  logoConcept: LogoConceptDirection;
  imageryStyle: string;
  uiStyleGuidelines: string[];
}

export type ValidationOverallStatus = 'pass' | 'warn' | 'fail';

export type ValidationIssueSeverity = 'critical' | 'major' | 'minor';

export interface ValidationCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface ConsistencyValidationIssue {
  id: string;
  severity: ValidationIssueSeverity;
  category: string;
  message: string;
  affectedSection: string;
  suggestion: string;
}

export interface ConsistencyValidationReport {
  overallStatus: ValidationOverallStatus;
  validationScore: number; // 0-100
  checks: {
    completeness: ValidationCheckItem;
    hexColourFormat: ValidationCheckItem;
    wcagContrast: ValidationCheckItem;
    toneToPaletteAlignment: ValidationCheckItem;
    taglineToVoiceAlignment: ValidationCheckItem;
    audienceFit: ValidationCheckItem;
  };
  internalContradictions: string[];
  issues: ConsistencyValidationIssue[];
  actionableSuggestions: string[];
  note?: string;
}

export interface BrandIdentityResult {
  discovery: BrandDiscovery;
  marketResearch?: MarketResearch | null;
  strategy: BrandStrategy;
  visualIdentity: VisualIdentity;
  validation: ConsistencyValidationReport;
}

// ---------------------------------------------------------------------------
// API Resource Shapes
// ---------------------------------------------------------------------------

export interface BrandProjectSummary {
  projectId: string;
  name: string;
  industry: string;
  status: ProjectStatus;
  latestRunId?: string;
  taglinePreview?: string;
  validationStatus?: ValidationOverallStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BrandProjectDetail {
  projectId: string;
  name: string;
  status: ProjectStatus;
  businessBrief: BusinessBrief;
  latestRunId?: string;
  runStatus?: RunStatus;
  result?: BrandIdentityResult | null;
  revisions?: BrandRevisionSummary[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface CreateBrandProjectResponse {
  projectId: string;
  runId: string;
  name: string;
  status: ProjectStatus;
  runStatus: RunStatus;
  createdAt: string;
}

export interface BrandRunStatusResponse {
  runId: string;
  projectId: string;
  status: RunStatus;
  currentStep?: LangGraphStepKey | null;
  steps?: RunStepState[];
  error?: {
    code?: ErrorCode | string;
    message: string;
    failedStep?: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
}

// ---------------------------------------------------------------------------
// Sprint 4 (Planned) — Targeted Refinement Contracts
// ---------------------------------------------------------------------------

export type RefinableSection =
  | 'tone'
  | 'taglines'
  | 'colour_palette'
  | 'typography'
  | 'positioning';

export interface BrandRevisionRequest {
  section: RefinableSection;
  instruction: string;
}

export interface BrandRevisionSummary {
  revisionId: string;
  runId: string;
  section: RefinableSection;
  instruction: string;
  status: RevisionStatus;
  createdAt: string;
}

export interface BrandRevisionResponse {
  revisionId: string;
  projectId: string;
  runId: string;
  section: RefinableSection;
  status: RevisionStatus;
  updatedResult?: Partial<BrandIdentityResult>;
  createdAt: string;
}
