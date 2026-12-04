/**
 * Shared TypeScript contract types for the Express gateway.
 *
 * These mirror `frontend/src/types/brand.ts` and the camelCase JSON emitted by
 * the FastAPI engine (`ai-engine/app/schemas`). Keep this file free of runtime
 * code so it can be imported by controllers, services, and tests alike.
 */

// ---------------------------------------------------------------------------
// Error envelope
// ---------------------------------------------------------------------------

export interface ValidationErrorDetail {
  field: string; // dot-path, e.g. "tonePreferences.0"
  issue: string;
}

export interface ErrorPayload {
  code: ErrorCode;
  message: string;
  details?: ValidationErrorDetail[]; // only for VALIDATION_ERROR
  requestId: string;
}

export interface ErrorEnvelope {
  error: ErrorPayload;
}

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "AI_SERVICE_UNAVAILABLE"
  | "AI_SERVICE_TIMEOUT"
  | "AI_OUTPUT_INVALID"
  | "GENERATION_FAILED"
  | "DATABASE_UNAVAILABLE"
  | "INTERNAL_ERROR";

// ---------------------------------------------------------------------------
// Status enums and pipeline progress
// ---------------------------------------------------------------------------

export type ProjectStatus = "draft" | "generating" | "ready" | "failed";

export type RunStatus =
  | "queued"
  | "running"
  | "completed"
  | "completed_with_warnings"
  | "failed";

export type LangGraphStepKey =
  | "validate_brief"
  | "discovery"
  | "market_research"
  | "brand_strategy"
  | "visual_identity"
  | "consistency_validator"
  | "assemble_output";

export type StepProgressStatus =
  | "pending"
  | "active"
  | "completed"
  | "failed"
  | "skipped";

export interface RunStepState {
  key: LangGraphStepKey;
  label: string;
  description: string;
  status: StepProgressStatus;
  durationMs?: number;
}

// ---------------------------------------------------------------------------
// Health endpoint
// ---------------------------------------------------------------------------

export type DependencyStatus = "connected" | "disconnected";
export type AiServiceStatus = "reachable" | "unreachable";

export interface HealthResponse {
  service: "express-gateway";
  status: "ok" | "degraded";
  timestamp: string; // ISO 8601 UTC
  dependencies: {
    database: DependencyStatus;
    aiService: AiServiceStatus;
  };
}

// ---------------------------------------------------------------------------
// Business brief (matches frontend Brief Studio form)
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

export interface GenerationOptions {
  enableResearch: boolean;
  maxRefinementAttempts: number;
}

// ---------------------------------------------------------------------------
// Brand identity result (matches ai-engine GenerateResponse.result)
// ---------------------------------------------------------------------------

export type ValidationOverallStatus = "pass" | "warn" | "fail";
export type ValidationIssueSeverity = "critical" | "major" | "minor";

export type ColourRole = "primary" | "secondary" | "accent" | "neutral";

export interface BrandColourSwatch {
  role: ColourRole | string;
  name: string;
  hex: string;
  usage: string;
}

export interface TypographyPairingItem {
  role: "heading" | "body" | "accent";
  fontFamily: string;
  category: "serif" | "sans-serif" | "display" | "monospace";
  fallbacks: string[];
  usageRationale: string;
}

export interface LogoConceptDirection {
  conceptName?: string | null;
  logoStyle: string;
  symbolIdea: string;
  wordmarkTreatment: string;
  compositionNotes?: string | null;
}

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
  unavailableReason?: string | null;
  competitors: CompetitorInsight[];
  marketTrends: string[];
  positioningGaps: string[];
  opportunities: string[];
  confidenceLevel?: "high" | "medium" | "low" | "unavailable";
  researchDisclaimer?: string | null;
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

export interface VisualIdentity {
  palette: BrandColourSwatch[];
  colourRationale: string;
  typography: {
    heading: TypographyPairingItem;
    body: TypographyPairingItem;
    accent?: TypographyPairingItem | null;
  };
  logoConcept: LogoConceptDirection;
  imageryStyle: string;
  uiStyleGuidelines: string[];
}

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
  validationScore: number;
  checks: Record<string, ValidationCheckItem>;
  internalContradictions: string[];
  issues: ConsistencyValidationIssue[];
  actionableSuggestions: string[];
  note?: string | null;
}

export interface BrandIdentityResult {
  discovery: BrandDiscovery;
  marketResearch?: MarketResearch | null;
  strategy: BrandStrategy;
  visualIdentity: VisualIdentity;
  validation: ConsistencyValidationReport;
}

export interface ExecutionMetadata {
  model: string;
  promptVersion: string;
  durationMs: number;
  modelCalls?: number;
  refinementAttempts?: number;
  steps?: RunStepState[];
  logs?: unknown[];
}

// ---------------------------------------------------------------------------
// Internal AI engine response (FastAPI /internal/v1/generate)
// ---------------------------------------------------------------------------

export interface AiGenerateResponse {
  runId: string;
  projectId?: string | null;
  status: RunStatus;
  result: BrandIdentityResult;
  execution: ExecutionMetadata;
}

// ---------------------------------------------------------------------------
// Persisted domain records (MongoDB-backed, in-memory fallback)
// ---------------------------------------------------------------------------

export interface ProjectRecord {
  projectId: string;
  name: string;
  ownerId: string | null;
  businessBrief: BusinessBrief;
  status: ProjectStatus;
  latestRunId: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface RunError {
  code: string;
  message: string;
  failedStep?: string;
}

export interface RunRecord {
  runId: string;
  projectId: string;
  status: RunStatus;
  currentStep: LangGraphStepKey | null;
  steps: RunStepState[];
  requestId: string;
  inputSnapshot: BusinessBrief;
  options: GenerationOptions;
  result: BrandIdentityResult | null;
  execution: ExecutionMetadata | null;
  error: RunError | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

// ---------------------------------------------------------------------------
// Browser-facing response DTOs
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
  revisions?: unknown[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}
