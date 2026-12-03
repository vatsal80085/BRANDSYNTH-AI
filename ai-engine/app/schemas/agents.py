"""Pydantic input and output models for all five BrandSynth AI agents."""

from typing import Literal

from pydantic import Field, field_validator

from app.schemas.brief import BusinessBriefInput
from app.schemas.common import (
    HexColor,
    StrictDomainModel,
    ValidationIssueSeverity,
    ValidationOverallStatus,
    normalize_hex_value,
)

# ---------------------------------------------------------------------------
# 1. Brand Discovery Agent
# ---------------------------------------------------------------------------


class DiscoveryInput(StrictDomainModel):
    """Input payload consumed by BrandDiscoveryAgent."""

    brief: BusinessBriefInput


class DiscoveryOutput(StrictDomainModel):
    """Validated structured output produced by BrandDiscoveryAgent."""

    business_summary: str = Field(..., min_length=15)
    core_offering: str = Field(..., min_length=10)
    audience_segments: list[str] = Field(..., min_length=1, max_length=6)
    customer_needs: list[str] = Field(..., min_length=1, max_length=6)
    pain_points: list[str] = Field(..., min_length=1, max_length=6)
    brand_values: list[str] = Field(..., min_length=3, max_length=6)
    brand_personality: list[str] = Field(..., min_length=3, max_length=5)
    differentiators: list[str] = Field(..., min_length=1, max_length=6)
    assumptions: list[str] = Field(default_factory=list)
    open_questions: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 2. Market Research Agent
# ---------------------------------------------------------------------------


class MarketResearchInput(StrictDomainModel):
    """Input payload consumed by MarketResearchAgent."""

    brief: BusinessBriefInput
    discovery: DiscoveryOutput


class CompetitorInsight(StrictDomainModel):
    """Structured competitor profile grounded in brief notes or category context."""

    name: str = Field(..., min_length=2)
    positioning: str = Field(..., min_length=5)
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)


class MarketResearchOutput(StrictDomainModel):
    """Validated structured output produced by MarketResearchAgent."""

    available: bool
    unavailable_reason: str | None = None
    competitors: list[CompetitorInsight] = Field(default_factory=list)
    market_trends: list[str] = Field(default_factory=list)
    positioning_gaps: list[str] = Field(default_factory=list)
    opportunities: list[str] = Field(default_factory=list)
    confidence_level: Literal["high", "medium", "low", "unavailable"] = "low"
    research_disclaimer: str | None = None


# ---------------------------------------------------------------------------
# 3. Brand Strategy Agent
# ---------------------------------------------------------------------------


class BrandStrategyInput(StrictDomainModel):
    """Input payload consumed by BrandStrategyAgent."""

    brief: BusinessBriefInput
    discovery: DiscoveryOutput
    market_research: MarketResearchOutput | None = None
    refinement_feedback: str | None = None
    refinement_target: str | None = None
    previous_strategy: "BrandStrategyOutput | None" = None


class BrandNameSuggestion(StrictDomainModel):
    """Candidate brand name with strategic rationale."""

    name: str = Field(..., min_length=2, max_length=80)
    rationale: str = Field(..., min_length=5)


class BrandStrategyOutput(StrictDomainModel):
    """Validated structured output produced by BrandStrategyAgent."""

    positioning_statement: str = Field(..., min_length=15)
    brand_promise: str = Field(..., min_length=10)
    voice_and_tone_descriptors: list[str] = Field(..., min_length=2, max_length=6)
    dos: list[str] = Field(..., min_length=2, max_length=6)
    donts: list[str] = Field(..., min_length=2, max_length=6)
    messaging_pillars: list[str] = Field(..., min_length=2, max_length=5)
    taglines: list[str] = Field(..., min_length=3, max_length=5)
    name_suggestions: list[BrandNameSuggestion] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 4. Visual Identity Agent
# ---------------------------------------------------------------------------


class VisualIdentityInput(StrictDomainModel):
    """Input payload consumed by VisualIdentityAgent."""

    brief: BusinessBriefInput
    discovery: DiscoveryOutput
    strategy: BrandStrategyOutput
    refinement_feedback: str | None = None
    refinement_target: str | None = None
    previous_visual_identity: "VisualIdentityOutput | None" = None


class BrandColourSwatch(StrictDomainModel):
    """Single brand colour swatch with validated #RRGGBB HEX value."""

    role: Literal["primary", "secondary", "accent", "neutral"] | str
    name: str = Field(..., min_length=2)
    hex: HexColor
    usage: str = Field(..., min_length=5)

    @field_validator("hex", mode="before")
    @classmethod
    def _normalize_hex(cls, value: str) -> str:
        return normalize_hex_value(str(value))


class TypographyPairingItem(StrictDomainModel):
    """Typography recommendation bound to a clear hierarchy role."""

    role: Literal["heading", "body", "accent"]
    font_family: str = Field(..., min_length=2)
    category: Literal["serif", "sans-serif", "display", "monospace"]
    fallbacks: list[str] = Field(..., min_length=1, max_length=5)
    usage_rationale: str = Field(..., min_length=5)


class TypographyPairingSet(StrictDomainModel):
    """Heading, body, and optional accent typography pairings."""

    heading: TypographyPairingItem
    body: TypographyPairingItem
    accent: TypographyPairingItem | None = None


class LogoConceptDirection(StrictDomainModel):
    """Written logo direction brief (no raster/vector image generation in MVP)."""

    concept_name: str | None = None
    logo_style: str = Field(..., min_length=3)
    symbol_idea: str = Field(..., min_length=5)
    wordmark_treatment: str = Field(..., min_length=5)
    composition_notes: str | None = None


class VisualIdentityOutput(StrictDomainModel):
    """Validated structured output produced by VisualIdentityAgent."""

    palette: list[BrandColourSwatch] = Field(..., min_length=3, max_length=6)
    colour_rationale: str = Field(..., min_length=10)
    typography: TypographyPairingSet
    logo_concept: LogoConceptDirection
    imagery_style: str = Field(..., min_length=10)
    ui_style_guidelines: list[str] = Field(..., min_length=1, max_length=6)


# ---------------------------------------------------------------------------
# 5. Consistency Validation Agent
# ---------------------------------------------------------------------------


class ConsistencyValidatorInput(StrictDomainModel):
    """Input payload consumed by ConsistencyValidatorAgent."""

    brief: BusinessBriefInput
    discovery: DiscoveryOutput
    market_research: MarketResearchOutput | None = None
    strategy: BrandStrategyOutput
    visual_identity: VisualIdentityOutput


class ValidationCheckItem(StrictDomainModel):
    """Individual deterministic or semantic validation check result."""

    label: str
    passed: bool
    detail: str


class ValidationChecks(StrictDomainModel):
    """Six structured validation checks rendered by ValidationReport UI."""

    completeness: ValidationCheckItem
    hex_colour_format: ValidationCheckItem
    wcag_contrast: ValidationCheckItem
    tone_to_palette_alignment: ValidationCheckItem
    tagline_to_voice_alignment: ValidationCheckItem
    audience_fit: ValidationCheckItem


class ConsistencyValidationIssue(StrictDomainModel):
    """Actionable consistency issue with severity and affected section."""

    id: str = Field(..., min_length=2)
    severity: ValidationIssueSeverity
    category: str = Field(..., min_length=2)
    message: str = Field(..., min_length=5)
    affected_section: str = Field(..., min_length=2)
    suggestion: str = Field(..., min_length=5)


class SemanticConsistencyAssessment(StrictDomainModel):
    """Model-assisted semantic alignment checks merged with deterministic checks."""

    tone_to_palette_alignment: ValidationCheckItem
    tagline_to_voice_alignment: ValidationCheckItem
    audience_fit: ValidationCheckItem
    internal_contradictions: list[str] = Field(default_factory=list)
    semantic_issues: list[ConsistencyValidationIssue] = Field(default_factory=list)
    actionable_suggestions: list[str] = Field(default_factory=list)


class ConsistencyValidationReport(StrictDomainModel):
    """Complete consistency validation report matching frontend ValidationReport."""

    overall_status: ValidationOverallStatus
    validation_score: int = Field(..., ge=0, le=100)
    checks: ValidationChecks
    internal_contradictions: list[str] = Field(default_factory=list)
    issues: list[ConsistencyValidationIssue] = Field(default_factory=list)
    actionable_suggestions: list[str] = Field(default_factory=list)
    note: str | None = None
