"""Pydantic input and output models for each BrandSynth AI agent."""

from typing import Literal

from pydantic import Field

from app.schemas.brief import BusinessBriefInput
from app.schemas.common import HexColor, IssueSeverity, StrictDomainModel

# ---------------------------------------------------------------------------
# Brand Discovery Agent
# ---------------------------------------------------------------------------


class DiscoveryInput(StrictDomainModel):
    """Input payload consumed by BrandDiscoveryAgent."""

    brief: BusinessBriefInput


class BusinessProfile(StrictDomainModel):
    """Structured factual and strategic summary of the business."""

    business_name: str | None = None
    category: str = Field(..., min_length=2)
    core_offering: str = Field(..., min_length=5)
    value_proposition_seed: str = Field(..., min_length=5)
    geography: str = Field(..., min_length=2)
    goals: list[str] = Field(default_factory=list)
    constraints: list[str] = Field(default_factory=list)


class AudienceProfile(StrictDomainModel):
    """Structured target audience understanding and expectations."""

    primary_segment: str = Field(..., min_length=3)
    secondary_segments: list[str] = Field(default_factory=list)
    pain_points: list[str] = Field(..., min_length=1)
    desired_outcomes: list[str] = Field(..., min_length=1)
    tone_expectations: list[str] = Field(..., min_length=1)


class DiscoveryOutput(StrictDomainModel):
    """Validated structured output produced by BrandDiscoveryAgent."""

    business_profile: BusinessProfile
    audience_profile: AudienceProfile
    assumptions: list[str] = Field(default_factory=list)
    clarifying_questions: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Brand Strategy Agent
# ---------------------------------------------------------------------------


class BrandStrategyInput(StrictDomainModel):
    """Input payload consumed by BrandStrategyAgent."""

    business_profile: BusinessProfile
    audience_profile: AudienceProfile
    brand_attributes: list[str] = Field(default_factory=list)
    refinement_feedback: str | None = None


class BrandNameOption(StrictDomainModel):
    """Candidate brand name with brief rationale."""

    name: str = Field(..., min_length=2, max_length=60)
    rationale: str = Field(..., min_length=5)


class PositioningStatement(StrictDomainModel):
    """Structured brand positioning framework."""

    target_audience: str = Field(..., min_length=3)
    category: str = Field(..., min_length=2)
    differentiation: str = Field(..., min_length=5)
    reason_to_believe: str = Field(..., min_length=5)
    statement: str = Field(..., min_length=10)


class ToneOfVoice(StrictDomainModel):
    """Actionable verbal identity guidelines."""

    traits: list[str] = Field(..., min_length=2)
    dos: list[str] = Field(..., min_length=2)
    donts: list[str] = Field(..., min_length=2)
    sample_copy: str = Field(..., min_length=10)


class BrandStrategyOutput(StrictDomainModel):
    """Validated structured output produced by BrandStrategyAgent."""

    brand_name_options: list[BrandNameOption] = Field(..., min_length=2, max_length=5)
    mission: str = Field(..., min_length=10)
    vision: str = Field(..., min_length=10)
    values: list[str] = Field(..., min_length=3, max_length=6)
    positioning: PositioningStatement
    personality: list[str] = Field(..., min_length=3, max_length=6)
    tone_of_voice: ToneOfVoice
    taglines: list[str] = Field(..., min_length=2, max_length=5)


# ---------------------------------------------------------------------------
# Visual Identity Agent
# ---------------------------------------------------------------------------


class VisualIdentityInput(StrictDomainModel):
    """Input payload consumed by VisualIdentityAgent."""

    business_profile: BusinessProfile
    brand_strategy: BrandStrategyOutput
    design_constraints: list[str] = Field(default_factory=list)
    refinement_feedback: str | None = None


class ColorSwatch(StrictDomainModel):
    """Single brand color definition with validated HEX value."""

    role: Literal["primary", "secondary", "accent", "neutral_light", "neutral_dark"]
    name: str = Field(..., min_length=2)
    hex: HexColor
    usage: str = Field(..., min_length=5)


class TypographyRole(StrictDomainModel):
    """Typography recommendation bound to a clear hierarchy role."""

    role: Literal["heading", "body", "accent"]
    font_family: str = Field(..., min_length=2)
    category: Literal["serif", "sans-serif", "display", "monospace"]
    usage_rationale: str = Field(..., min_length=5)


class LogoConceptBrief(StrictDomainModel):
    """Textual logo direction brief (no raster/vector image generation in MVP)."""

    concept_name: str = Field(..., min_length=3)
    style: str = Field(..., min_length=3)
    symbolism: str = Field(..., min_length=5)
    composition_notes: str = Field(..., min_length=5)


class VisualIdentityOutput(StrictDomainModel):
    """Validated structured output produced by VisualIdentityAgent."""

    palette: list[ColorSwatch] = Field(..., min_length=3, max_length=6)
    typography: list[TypographyRole] = Field(..., min_length=2, max_length=4)
    logo_concepts: list[LogoConceptBrief] = Field(..., min_length=1, max_length=3)
    visual_keywords: list[str] = Field(..., min_length=3, max_length=8)


# ---------------------------------------------------------------------------
# Validation Summary (schema-aligned placeholder until Validator Agent lands)
# ---------------------------------------------------------------------------


class ValidationIssue(StrictDomainModel):
    """Individual validation finding."""

    issue_id: str
    severity: IssueSeverity
    affected_component: Literal["brand_strategy", "visual_identity"]
    field_path: str | None = None
    description: str
    evidence: str
    suggested_fix: str


class ValidationSummary(StrictDomainModel):
    """Validation status block returned in GenerateResponse."""

    passed: bool
    issues: list[ValidationIssue] = Field(default_factory=list)
    note: str | None = None
