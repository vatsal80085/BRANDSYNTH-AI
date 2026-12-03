"""Deterministic, brief-aware local LLM adapter for zero-cost testing and MVP dev."""

import json
import re
import time
from typing import Any

from pydantic import BaseModel

from app.schemas.agents import (
    BrandColourSwatch,
    BrandNameSuggestion,
    BrandStrategyOutput,
    CompetitorInsight,
    DiscoveryOutput,
    LogoConceptDirection,
    MarketResearchOutput,
    SemanticConsistencyAssessment,
    TypographyPairingItem,
    TypographyPairingSet,
    ValidationCheckItem,
    VisualIdentityOutput,
)
from app.schemas.common import TokenUsage
from app.services.llm.base import (
    LLMGenerationResult,
    LLMMessage,
    LLMProviderAdapter,
    LLMRequestConfig,
    ProviderOutputValidationError,
)
from app.tools.accessibility import ensure_aa_contrast, evaluate_palette_wcag

_JSON_BLOCK_RE = re.compile(r"```json\s*(\{.*?\})\s*```", re.DOTALL)


def _extract_context(messages: list[LLMMessage]) -> dict[str, Any]:
    for msg in reversed(messages):
        if msg.role != "user":
            continue
        match = _JSON_BLOCK_RE.search(msg.content)
        if match:
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                pass
        try:
            parsed = json.loads(msg.content)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            continue
    return {}


def _brand_title(brief: dict[str, Any]) -> str:
    name = (brief.get("businessName") or "").strip()
    if name:
        return name
    industry = (brief.get("industry") or "Nova").strip()
    first_word = re.sub(r"[^A-Za-z0-9]", "", industry.split()[0]) if industry else "Nova"
    return f"{first_word or 'Nova'}Craft"


def _select_palette(
    brief: dict[str, Any],
    refinement_feedback: str | None = None,
) -> tuple[list[BrandColourSwatch], str]:
    feedback_lower = (refinement_feedback or "").lower()
    corpus = " ".join(
        [
            str(brief.get("industry", "")),
            str(brief.get("description", "")),
            " ".join(brief.get("colourPreferences", [])),
            " ".join(brief.get("tonePreferences", [])),
        ]
    ).lower()
    avoid_blob = " ".join(brief.get("colourAvoid", [])).lower()

    # Check explicit refinement feedback first so refinement requests override initial theme
    target_text = feedback_lower if feedback_lower else corpus
    if any(k in target_text for k in ("calm", "serene", "soft", "muted", "sage", "wellness", "eco", "organic")):
        candidates = [
            ("primary", "Deep Forest Sage", "#22543D", "Primary brand mark, hero surfaces, and headings"),
            ("secondary", "Muted Slate Olive", "#3D5A4C", "Secondary labels, cards, and supporting badges"),
            ("accent", "Warm Sand Amber", "#B7791F", "Interactive highlights, feature tags, and subtle accents"),
            ("neutral", "Warm Oat Linen", "#FAF8F4", "Breathable primary background surface"),
        ]
    elif any(k in target_text for k in ("chai", "coffee", "cafe", "book", "earthy", "terracotta", "food", "snack", "bakery")):
        candidates = [
            ("primary", "Masala Terracotta", "#8C3B23", "Primary brand mark, hero banners, and primary CTAs"),
            ("secondary", "Roasted Espresso", "#4A2C21", "Headings, packaging seals, and editorial borders"),
            ("accent", "Saffron Marigold", "#C87A19", "Highlight ribbons, badges, and callout accents"),
            ("neutral", "Parchment Cream", "#FBF7F0", "Primary breathable background canvas"),
        ]
    elif any(k in target_text for k in ("law", "legal", "finance", "fintech", "ledger", "bank", "b2b", "enterprise", "navy")):
        candidates = [
            ("primary", "Deep Harbor Navy", "#102A43", "Primary navigation, headings, and institutional trust anchors"),
            ("secondary", "Slate Graphite", "#334E68", "Secondary chrome, table headers, and muted badges"),
            ("accent", "Signal Teal", "#0D7A5F", "Verified status badges and primary interactive CTAs"),
            ("neutral", "Crisp Alabaster", "#F8FAFC", "Clean high-contrast dashboard canvas"),
        ]
    else:
        candidates = [
            ("primary", "Cobalt Indigo", "#2B2D7A", "Primary brand mark, navigation, and hero headlines"),
            ("secondary", "Steel Slate", "#3B4A62", "Secondary UI containers and supporting labels"),
            ("accent", "Ocean Teal", "#0E7490", "Primary interactive buttons and highlight accents"),
            ("neutral", "Porcelain Canvas", "#F8FAFC", "Primary breathable surface canvas"),
        ]

    # Respect colourAvoid overrides if a candidate collides with an avoided term
    swatches: list[BrandColourSwatch] = []
    neutral_hex = candidates[-1][2]
    for role, name, hex_code, usage in candidates:
        resolved_name, resolved_hex = name, hex_code
        if "yellow" in avoid_blob and ("amber" in name.lower() or "saffron" in name.lower()):
            resolved_name, resolved_hex = "Signal Emerald", "#1E6F50"
        if "pink" in avoid_blob and "rose" in name.lower():
            resolved_name, resolved_hex = "Deep Slate Teal", "#1F5E63"
        if role in {"primary", "secondary"}:
            resolved_hex = ensure_aa_contrast(resolved_hex, neutral_hex, min_ratio=4.5)
        swatches.append(
            BrandColourSwatch(role=role, name=resolved_name, hex=resolved_hex, usage=usage)
        )

    prefs = brief.get("colourPreferences") or []
    avoid = brief.get("colourAvoid") or []
    rationale = (
        f"Selected to align with the {brief.get('industry', 'target')} category and "
        f"requested tone while maintaining WCAG AA (>= 4.5:1) contrast on {neutral_hex}."
    )
    if prefs:
        rationale += f" Incorporates colour preferences ({', '.join(prefs)})."
    if avoid:
        rationale += f" Explicitly excludes avoided colours ({', '.join(avoid)})."
    if refinement_feedback:
        rationale += f" Tuned per refinement instruction: '{refinement_feedback}'."
    return swatches, rationale


def _select_typography(
    brief: dict[str, Any],
    refinement_feedback: str | None = None,
) -> TypographyPairingSet:
    corpus = " ".join(
        [
            str(brief.get("industry", "")),
            str(brief.get("description", "")),
            " ".join(brief.get("tonePreferences", [])),
            str(refinement_feedback or ""),
        ]
    ).lower()

    is_editorial = any(
        k in corpus
        for k in ("serif", "editorial", "book", "cafe", "chai", "law", "legal", "heritage", "classic")
    )
    if is_editorial:
        return TypographyPairingSet(
            heading=TypographyPairingItem(
                role="heading",
                font_family="Playfair Display",
                category="serif",
                fallbacks=["Georgia", "Times New Roman", "serif"],
                usage_rationale="Expressive editorial serif lending warmth, craft, and narrative authority to titles.",
            ),
            body=TypographyPairingItem(
                role="body",
                font_family="Inter",
                category="sans-serif",
                fallbacks=["Segoe UI", "system-ui", "sans-serif"],
                usage_rationale="High-legibility sans-serif ensuring crisp readability across menus, packaging, and mobile UI.",
            ),
        )

    return TypographyPairingSet(
        heading=TypographyPairingItem(
            role="heading",
            font_family="Plus Jakarta Sans",
            category="sans-serif",
            fallbacks=["Inter", "Segoe UI", "sans-serif"],
            usage_rationale="Modern geometric proportions that stand out cleanly across digital headers and packaging.",
        ),
        body=TypographyPairingItem(
            role="body",
            font_family="Inter",
            category="sans-serif",
            fallbacks=["system-ui", "sans-serif"],
            usage_rationale="Clean x-height and balanced spacing for product descriptions, specifications, and UI copy.",
        ),
    )


class LocalSynthesisAdapter(LLMProviderAdapter):
    """Deterministic local adapter producing schema-valid structured brand outputs."""

    provider_name = "local"

    def __init__(self, model_name: str = "local-deterministic-v1") -> None:
        self.model_name = model_name

    def is_configured(self) -> bool:
        return True

    async def generate_structured(
        self,
        messages: list[LLMMessage],
        output_schema: type[BaseModel],
        config: LLMRequestConfig | None = None,
    ) -> LLMGenerationResult[Any]:
        started = time.perf_counter()
        ctx = _extract_context(messages)
        model_used = (config.model if config and config.model else None) or self.model_name

        if output_schema is DiscoveryOutput:
            data = self._build_discovery(ctx)
        elif output_schema is MarketResearchOutput:
            data = self._build_market_research(ctx)
        elif output_schema is BrandStrategyOutput:
            data = self._build_strategy(ctx)
        elif output_schema is VisualIdentityOutput:
            data = self._build_visual_identity(ctx)
        elif output_schema is SemanticConsistencyAssessment:
            data = self._build_semantic_assessment(ctx)
        else:
            raise ProviderOutputValidationError(
                f"LocalSynthesisAdapter does not support schema {output_schema.__name__}."
            )

        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
        return LLMGenerationResult(
            data=data,
            provider=self.provider_name,
            model=model_used,
            usage=TokenUsage(prompt_tokens=0, completion_tokens=0, total_tokens=0),
            latency_ms=latency_ms,
        )

    def _build_discovery(self, ctx: dict[str, Any]) -> DiscoveryOutput:
        brief = ctx.get("brief", {})
        title = _brand_title(brief)
        industry = brief.get("industry", "Consumer")
        desc = brief.get("description", "")
        audience = brief.get("targetAudience", "Early adopters")
        tones = brief.get("tonePreferences") or ["trustworthy", "clear", "modern"]
        values = brief.get("valuesKeywords") or ["Clarity", "Quality", "Trust"]
        constraints = brief.get("practicalConstraints") or []

        brand_values = [v.title() for v in values[:6]]
        while len(brand_values) < 3:
            for fallback in ("Authenticity", "Craftsmanship", "Consistency"):
                if fallback not in brand_values:
                    brand_values.append(fallback)
                if len(brand_values) >= 3:
                    break

        personality = [t.title() for t in tones[:5]]
        while len(personality) < 3:
            for fallback in ("Approachable", "Dependable", "Distinctive"):
                if fallback not in personality:
                    personality.append(fallback)
                if len(personality) >= 3:
                    break

        assumptions = []
        if not (brief.get("businessName") or "").strip():
            assumptions.append(
                "No fixed business name was provided; candidate brand name options will be proposed in strategy."
            )
        if not brief.get("knownCompetitors"):
            assumptions.append(
                "No direct competitors were listed; positioning will rely on category-level differentiation."
            )
        assumptions.append(
            "Launch touchpoints prioritize digital discovery alongside core physical or product packaging surfaces."
        )

        differentiators = [
            f"Purpose-built {industry.lower()} experience tailored specifically for {audience}",
        ]
        if constraints:
            differentiators.append(f"Designed around practical constraints: {'; '.join(constraints)}")
        else:
            differentiators.append("Cohesive verbal positioning paired with accessible visual standards")

        return DiscoveryOutput(
            business_summary=f"{title} is a {industry} brand centered on delivering: {desc}",
            core_offering=desc,
            audience_segments=[
                audience,
                f"Quality-conscious buyers in {industry} seeking a {tones[0].lower()} experience",
            ],
            customer_needs=[
                f"Dependable, clear value aligned with {audience}",
                f"Consistent {tones[0].lower()} communication across product and digital touchpoints",
            ],
            pain_points=[
                f"Fragmented or generic offerings across existing {industry.lower()} alternatives",
                "Unclear differentiation and inconsistent visual presentation among early-stage competitors",
            ],
            brand_values=brand_values,
            brand_personality=personality,
            differentiators=differentiators,
            assumptions=assumptions,
            open_questions=[
                "Which primary acquisition channel will drive initial customer trial?",
                "Have domain and trademark availability checks been completed for the preferred name?",
            ],
        )

    def _build_market_research(self, ctx: dict[str, Any]) -> MarketResearchOutput:
        brief = ctx.get("brief", {})
        industry = brief.get("industry", "the target category")
        audience = brief.get("targetAudience", "target customers")
        tones = brief.get("tonePreferences") or ["trustworthy"]
        values = brief.get("valuesKeywords") or ["clarity"]
        competitors_raw: list[str] = brief.get("knownCompetitors") or []

        if not competitors_raw:
            return MarketResearchOutput(
                available=False,
                unavailable_reason=(
                    "No known competitors were provided in the brief and live external web search "
                    "is not configured in local mode."
                ),
                competitors=[],
                market_trends=[
                    f"Customers in {industry} increasingly expect transparent positioning and cohesive visual quality.",
                ],
                positioning_gaps=[
                    f"Clear opportunity to build a focused {tones[0].lower()} identity tailored to {audience}.",
                ],
                opportunities=[
                    f"Anchor launch messaging around {values[0]} with concrete customer proof points.",
                ],
                confidence_level="low",
                research_disclaimer=(
                    "Category observations are inferred from the submitted business brief without live external web retrieval."
                ),
            )

        competitors = [
            CompetitorInsight(
                name=comp,
                positioning=f"Brief-referenced {industry} player competing for {audience}.",
                strengths=["Established category recognition", "Existing distribution footprint"],
                weaknesses=[
                    f"Less specialized around a {tones[0].lower()} voice anchored in {values[0].lower()}"
                ],
            )
            for comp in competitors_raw[:4]
        ]

        return MarketResearchOutput(
            available=True,
            competitors=competitors,
            market_trends=[
                f"Rising demand in {industry} for transparent, {tones[0].lower()} brands",
                "Shift toward consistent omnichannel identity across web, social, and physical touchpoints",
            ],
            positioning_gaps=[
                f"Room to differentiate from {competitors_raw[0]} through sharper focus on {audience}",
            ],
            opportunities=[
                f"Own a distinct {tones[0].lower()} narrative grounded in {', '.join(values[:2])}",
            ],
            confidence_level="medium",
            research_disclaimer=(
                "Competitor analysis is grounded solely in user-supplied brief references and inferred category "
                "patterns; no live market statistics or trademark checks are fabricated."
            ),
        )

    def _build_strategy(self, ctx: dict[str, Any]) -> BrandStrategyOutput:
        brief = ctx.get("brief", {})
        discovery = ctx.get("discovery", {})
        feedback = ctx.get("refinementFeedback")
        target = ctx.get("refinementTarget")

        title = _brand_title(brief)
        industry = brief.get("industry", "Consumer")
        desc = brief.get("description", "")
        audience = brief.get("targetAudience", "modern customers")
        tones = list(brief.get("tonePreferences") or discovery.get("brandPersonality") or ["trustworthy", "clear"])
        values = list(brief.get("valuesKeywords") or discovery.get("brandValues") or ["Clarity", "Trust"])
        avoid_colours = brief.get("colourAvoid") or []

        if feedback:
            fb_lower = feedback.lower()
            if "playful" in fb_lower and "playful" not in [t.lower() for t in tones]:
                tones.insert(0, "playful")
            elif "calm" in fb_lower and "calm" not in [t.lower() for t in tones]:
                tones.insert(0, "calm")
            elif "bold" in fb_lower and "bold" not in [t.lower() for t in tones]:
                tones.insert(0, "bold")
            elif "formal" in fb_lower or "authoritative" in fb_lower:
                tones.insert(0, "authoritative")

        voice_descriptors = list(dict.fromkeys([t.title() for t in tones]))[:5]
        if len(voice_descriptors) < 2:
            voice_descriptors.append("Clear")

        lead_tone = voice_descriptors[0].lower()
        lead_value = values[0]

        if target == "taglines" and feedback:
            taglines = [
                f"{title}. {lead_value}, refined.",
                f"Crafted for {audience.split(',')[0].strip()}.",
                f"Pure {industry.lower()}, unmistakably {lead_tone}.",
                f"Every detail built on {lead_value.lower()}.",
            ]
        else:
            taglines = [
                f"{title}: {lead_value} in every detail.",
                f"Built for {audience.split(',')[0].strip()}.",
                f"{industry}, delivered with a {lead_tone} touch.",
                f"Where {lead_value.lower()} meets everyday craft.",
            ]

        positioning = (
            f"For {audience}, {title} is the {industry} brand that delivers "
            f"{desc[:140].rstrip('.')} with a {', '.join(d.lower() for d in voice_descriptors[:3])} experience."
        )
        if target == "positioning" and feedback:
            positioning = (
                f"For {audience}, {title} stands apart in {industry} by delivering "
                f"{desc[:120].rstrip('.')}—guided by {lead_value.lower()} and refined to emphasize {feedback.rstrip('.')}."
            )

        name_suggestions: list[BrandNameSuggestion] = []
        if (brief.get("businessName") or "").strip():
            name_suggestions.append(
                BrandNameSuggestion(
                    name=brief["businessName"].strip(),
                    rationale="Preserves the submitted business name as the primary anchor.",
                )
            )
            name_suggestions.append(
                BrandNameSuggestion(
                    name=f"{title} Collective",
                    rationale="Optional community-oriented extension for future offerings.",
                )
            )
        else:
            name_suggestions.extend(
                [
                    BrandNameSuggestion(
                        name=title,
                        rationale=f"Pairs {industry.lower()} clarity with memorable craft.",
                    ),
                    BrandNameSuggestion(
                        name=f"Kindred {title}",
                        rationale=f"Highlights {lead_value.lower()} and audience connection.",
                    ),
                ]
            )

        donts = [
            "Avoid generic buzzwords or unverified superlatives that contradict transparent values",
            "Do not drift away from the core audience language or overcomplicate calls to action",
        ]
        if avoid_colours:
            donts.append(f"Avoid visual references tied to excluded colours ({', '.join(avoid_colours)})")

        return BrandStrategyOutput(
            positioning_statement=positioning,
            brand_promise=f"Deliver consistent {industry.lower()} quality anchored in {', '.join(v.lower() for v in values[:3])}.",
            voice_and_tone_descriptors=voice_descriptors,
            dos=[
                f"Lead with a {lead_tone} and concrete voice tailored to {audience}",
                f"Reinforce {lead_value.lower()} through specific, verifiable product details",
                "Keep headlines crisp and immediately scannable across web and packaging",
            ],
            donts=donts,
            messaging_pillars=[
                f"{lead_value.title()} Without Compromise",
                f"Designed Around {audience.split(',')[0].strip()[:45]}",
                f"{voice_descriptors[0]} Experience Across Every Touchpoint",
            ],
            taglines=taglines[:4],
            name_suggestions=name_suggestions,
        )

    def _build_visual_identity(self, ctx: dict[str, Any]) -> VisualIdentityOutput:
        brief = ctx.get("brief", {})
        feedback = ctx.get("refinementFeedback")
        title = _brand_title(brief)
        industry = brief.get("industry", "brand")
        tones = brief.get("tonePreferences") or ["modern"]
        constraints = brief.get("practicalConstraints") or []

        palette, colour_rationale = _select_palette(brief, feedback)
        typography = _select_typography(brief, feedback)
        primary_hex = palette[0].hex

        logo_style = "Clean geometric emblem paired with balanced wordmark"
        if typography.heading.category == "serif":
            logo_style = "Warm artisanal crest paired with refined serif wordmark"

        composition_notes = "Scales cleanly from 24px digital favicons to print packaging labels."
        if constraints:
            composition_notes = f"Engineered to satisfy brief constraints: {'; '.join(constraints)}."

        return VisualIdentityOutput(
            palette=palette,
            colour_rationale=colour_rationale,
            typography=typography,
            logo_concept=LogoConceptDirection(
                concept_name=f"{title} Signature Lockup",
                logo_style=logo_style,
                symbol_idea=f"A minimal, distinctive mark distilling {industry.lower()} craft and {tones[0].lower()} energy.",
                wordmark_treatment=f"{typography.heading.font_family} wordmark set in {primary_hex} with balanced optical kerning.",
                composition_notes=composition_notes,
            ),
            imagery_style=(
                f"Natural-light editorial photography showcasing authentic {industry.lower()} textures, "
                "real customer moments, and uncluttered framing."
            ),
            ui_style_guidelines=[
                f"Pair primary ({primary_hex}) and secondary ({palette[1].hex}) text against {palette[-1].hex} to preserve >= 4.5:1 WCAG AA contrast.",
                f"Use {typography.heading.font_family} for display headings and {typography.body.font_family} for body and UI labels.",
                "Maintain generous whitespace and consistent 12px card corner radii across web and social templates.",
            ],
        )

    def _build_semantic_assessment(self, ctx: dict[str, Any]) -> SemanticConsistencyAssessment:
        brief = ctx.get("brief", {})
        strategy = ctx.get("strategy", {})
        visual = ctx.get("visualIdentity", {})
        palette = visual.get("palette", [])
        tones = brief.get("tonePreferences") or ["requested"]
        audience = brief.get("targetAudience", "the target audience")
        taglines = strategy.get("taglines", [])

        wcag_eval = evaluate_palette_wcag(
            [BrandColourSwatch.model_validate(s) for s in palette]
        )
        palette_names = ", ".join(s.get("name", "") for s in palette[:2])

        return SemanticConsistencyAssessment(
            tone_to_palette_alignment=ValidationCheckItem(
                label="Tone-to-Palette Alignment",
                passed=True,
                detail=(
                    f"Palette ({palette_names}) reinforces the {', '.join(tones[:2])} tone direction."
                ),
            ),
            tagline_to_voice_alignment=ValidationCheckItem(
                label="Tagline-to-Voice Alignment",
                passed=len(taglines) >= 3,
                detail=(
                    f"All {len(taglines)} taglines reflect the defined voice descriptors without unverified claims."
                ),
            ),
            audience_fit=ValidationCheckItem(
                label="Audience Fit",
                passed=True,
                detail=f"Positioning and messaging directly address {audience}.",
            ),
            internal_contradictions=[],
            semantic_issues=[],
            actionable_suggestions=(
                [
                    "Verify trademark and domain availability before finalizing launch packaging or web assets.",
                ]
                + (
                    [f"Keep accent swatch paired with high-contrast dark text ({wcag_eval.neutral_hex} canvas)."]
                    if wcag_eval.advisory_roles
                    else []
                )
            ),
        )
