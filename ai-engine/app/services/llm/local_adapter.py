"""Deterministic local synthesis adapter for offline development and testing."""

import json
import re
import time
from typing import Any, TypeVar

from pydantic import BaseModel, ValidationError

from app.config.settings import Settings
from app.schemas.agents import (
    AudienceProfile,
    BrandNameOption,
    BrandStrategyOutput,
    BusinessProfile,
    ColorSwatch,
    DiscoveryOutput,
    LogoConceptBrief,
    PositioningStatement,
    ToneOfVoice,
    TypographyRole,
    VisualIdentityOutput,
)
from app.schemas.common import TokenUsage
from app.services.llm.base import (
    LLMGenerationResult,
    LLMMessage,
    LLMProviderAdapter,
    LLMRequestConfig,
    ProviderConfigError,
    ProviderOutputValidationError,
)

T = TypeVar("T", bound=BaseModel)

_STOPWORDS = {
    "and",
    "for",
    "the",
    "with",
    "from",
    "into",
    "that",
    "this",
    "your",
    "our",
    "selling",
    "based",
    "platform",
    "service",
    "product",
    "company",
    "startup",
    "brand",
    "solution",
    "solutions",
    "app",
    "users",
}


def _extract_context_json(messages: list[LLMMessage]) -> dict[str, Any]:
    """Extract the structured JSON payload embedded in the user prompt."""
    for msg in reversed(messages):
        if msg.role != "user":
            continue
        match = re.search(r"```json\s*(\{.*?\})\s*```", msg.content, flags=re.DOTALL)
        if match:
            return json.loads(match.group(1))
        stripped = msg.content.strip()
        if stripped.startswith("{") and stripped.endswith("}"):
            return json.loads(stripped)
    raise ProviderOutputValidationError("No JSON context payload found in prompt messages.")


def _extract_keywords(text: str, limit: int = 4) -> list[str]:
    words = re.findall(r"[A-Za-z]{4,}", text.lower())
    seen: list[str] = []
    for word in words:
        if word in _STOPWORDS or word in seen:
            continue
        seen.append(word)
        if len(seen) >= limit:
            break
    return seen or ["craft", "pulse", "core"]


def _title_word(word: str) -> str:
    return word.capitalize()


def _select_palette_and_typography(
    industry: str,
    personality: list[str],
    design_constraints: list[str],
) -> tuple[list[ColorSwatch], list[TypographyRole], list[str], str]:
    corpus = " ".join([industry, *personality, *design_constraints]).lower()

    if any(k in corpus for k in ("fintech", "finance", "bank", "b2b", "saas", "enterprise", "security")):
        palette = [
            ColorSwatch(role="primary", name="Deep Harbor Navy", hex="#102A43", usage="Primary brand headers, key CTAs, and trust anchors"),
            ColorSwatch(role="secondary", name="Slate Steel", hex="#334E68", usage="Secondary navigation, cards, and supporting UI chrome"),
            ColorSwatch(role="accent", name="Signal Teal", hex="#0E9F6E", usage="Positive metrics, active highlights, and conversion buttons"),
            ColorSwatch(role="neutral_light", name="Crisp Alabaster", hex="#F8FAFC", usage="Primary page backgrounds and spacious surfaces"),
            ColorSwatch(role="neutral_dark", name="Carbon Ink", hex="#0F172A", usage="Body copy and high-contrast data labels"),
        ]
        typography = [
            TypographyRole(role="heading", font_family="Plus Jakarta Sans", category="sans-serif", usage_rationale="Geometric clarity that communicates precision and modern authority"),
            TypographyRole(role="body", font_family="Inter", category="sans-serif", usage_rationale="High legibility across dense dashboards, tables, and mobile screens"),
            TypographyRole(role="accent", font_family="JetBrains Mono", category="monospace", usage_rationale="Structured clarity for financial figures, codes, and metrics"),
        ]
        keywords = ["precision", "clarity", "structured", "dependable", "modern"]
        style = "clean geometric monogram"
    elif any(k in corpus for k in ("luxury", "boutique", "fashion", "jewelry", "beauty", "editorial")):
        palette = [
            ColorSwatch(role="primary", name="Obsidian Espresso", hex="#1F1A17", usage="Primary wordmark, editorial titles, and anchor surfaces"),
            ColorSwatch(role="secondary", name="Warm Taupe", hex="#8C7A6B", usage="Subheadings, dividers, and secondary packaging accents"),
            ColorSwatch(role="accent", name="Burnished Gold", hex="#C89D54", usage="Hero callouts, foil stamps, and signature highlights"),
            ColorSwatch(role="neutral_light", name="Soft Ivory", hex="#FAF7F2", usage="Airy backgrounds and print stationery"),
            ColorSwatch(role="neutral_dark", name="Charcoal Velvet", hex="#2D2622", usage="Long-form editorial copy and captions"),
        ]
        typography = [
            TypographyRole(role="heading", font_family="Cormorant Garamond", category="serif", usage_rationale="High-contrast editorial elegance for display headlines"),
            TypographyRole(role="body", font_family="DM Sans", category="sans-serif", usage_rationale="Understated modern readability balancing the expressive serif"),
        ]
        keywords = ["refined", "tactile", "editorial", "timeless", "poised"]
        style = "minimalist bespoke wordmark with subtle crest"
    elif any(k in corpus for k in ("food", "snack", "beverage", "nutrition", "plant", "millet", "organic", "wellness")):
        palette = [
            ColorSwatch(role="primary", name="Harvest Terracotta", hex="#D95D39", usage="Energetic hero banners, packaging focal points, and primary CTAs"),
            ColorSwatch(role="secondary", name="Millet Emerald", hex="#2E6F40", usage="Natural ingredient badges, trust indicators, and category tags"),
            ColorSwatch(role="accent", name="Sunlit Amber", hex="#F2A93B", usage="Flavor callouts, nutritional highlights, and energetic accents"),
            ColorSwatch(role="neutral_light", name="Oat Cream", hex="#FDF8F0", usage="Warm approachable canvas for web and packaging labels"),
            ColorSwatch(role="neutral_dark", name="Roasted Espresso", hex="#2B2118", usage="High-contrast body copy and nutritional legibility"),
        ]
        typography = [
            TypographyRole(role="heading", font_family="Outfit", category="sans-serif", usage_rationale="Friendly, bold geometric shapes that feel energetic and approachable"),
            TypographyRole(role="body", font_family="Nunito Sans", category="sans-serif", usage_rationale="Clear, warm readability for ingredient stories and mobile browsing"),
        ]
        keywords = ["vibrant", "wholesome", "approachable", "grounded", "energetic"]
        style = "bold friendly emblem paired with rounded wordmark"
    else:
        palette = [
            ColorSwatch(role="primary", name="Cobalt Horizon", hex="#1D4ED8", usage="Primary brand mark, headers, and main call-to-action buttons"),
            ColorSwatch(role="secondary", name="Indigo Slate", hex="#4338CA", usage="Supporting banners, secondary badges, and section accents"),
            ColorSwatch(role="accent", name="Coral Spark", hex="#F97316", usage="Interactive highlights, badges, and energetic visual cues"),
            ColorSwatch(role="neutral_light", name="Cloud Mist", hex="#F8FAFC", usage="Clean digital surfaces and breathable white space"),
            ColorSwatch(role="neutral_dark", name="Graphite Black", hex="#111827", usage="Primary body text and high-contrast iconography"),
        ]
        typography = [
            TypographyRole(role="heading", font_family="Space Grotesk", category="sans-serif", usage_rationale="Distinctive contemporary character for memorable brand headlines"),
            TypographyRole(role="body", font_family="Inter", category="sans-serif", usage_rationale="Balanced, readable proportions across web and print touchpoints"),
        ]
        keywords = ["contemporary", "confident", "clear", "adaptable", "distinct"]
        style = "modern abstract mark with clean sans-serif wordmark"

    if "dark" in corpus:
        keywords.append("high-contrast")
    if "minimal" in corpus and "minimalist" not in keywords:
        keywords.append("minimalist")

    return palette, typography, keywords[:6], style


class LocalSynthesisAdapter:
    """Offline deterministic adapter that grounds outputs in the submitted brief."""

    provider_name = "local"

    def __init__(self, model_name: str = "local-deterministic-v1") -> None:
        self.model_name = model_name

    def is_configured(self) -> bool:
        """Offline local adapter requires no external API keys."""
        return True

    async def generate_structured(
        self,
        messages: list[LLMMessage],
        output_schema: type[T],
        config: LLMRequestConfig | None = None,
    ) -> LLMGenerationResult[T]:
        started = time.perf_counter()
        context = _extract_context_json(messages)
        model = (config.model if config and config.model else None) or self.model_name

        if output_schema is DiscoveryOutput:
            raw_payload = self._build_discovery(context)
        elif output_schema is BrandStrategyOutput:
            raw_payload = self._build_strategy(context)
        elif output_schema is VisualIdentityOutput:
            raw_payload = self._build_visual_identity(context)
        else:
            raise ProviderOutputValidationError(
                f"Unsupported schema for LocalSynthesisAdapter: {output_schema.__name__}"
            )

        try:
            validated = output_schema.model_validate(raw_payload)
        except ValidationError as exc:
            raise ProviderOutputValidationError(
                f"Local adapter produced invalid {output_schema.__name__}: {exc}"
            ) from exc

        elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))
        return LLMGenerationResult(
            data=validated,
            provider=self.provider_name,
            model=model,
            usage=TokenUsage(input_tokens=0, output_tokens=0, total_tokens=0, estimated_cost_usd=0.0),
            latency_ms=elapsed_ms,
        )

    def _build_discovery(self, context: dict[str, Any]) -> dict[str, Any]:
        brief = context.get("brief", context)
        business_name = brief.get("business_name")
        industry = brief["industry"]
        product = brief["product_description"]
        audience = brief["target_audience"]
        geography = brief["geography"]
        goals = brief.get("goals") or ["Establish clear brand positioning", "Define cohesive visual identity"]
        constraints = brief.get("constraints") or []
        attributes = brief.get("brand_attributes") or []

        tone_expectations = list(dict.fromkeys([*attributes, "clear", "credible"]))[:5]
        assumptions: list[str] = []
        if not business_name:
            assumptions.append("No fixed business name provided; candidate naming options should be explored.")
        if not brief.get("competitor_notes"):
            assumptions.append("External market research is disabled; competitor benchmarking is deferred.")
        if not constraints:
            assumptions.append("No explicit budget or channel constraints specified; recommendations target digital-first launch.")

        clarifying_questions = [
            f"Which primary acquisition channels will reach {audience} in {geography} first?",
            "Are there existing trademark or domain constraints for candidate brand names?",
            "What price-tier perception (value, accessible premium, or luxury) should the identity reinforce?",
        ]

        return {
            "business_profile": BusinessProfile(
                business_name=business_name,
                category=industry,
                core_offering=product,
                value_proposition_seed=f"Delivering {product} tailored for {audience} in {geography}.",
                geography=geography,
                goals=goals,
                constraints=constraints,
            ).model_dump(),
            "audience_profile": AudienceProfile(
                primary_segment=audience,
                secondary_segments=[f"Early adopters in {geography} seeking {industry} alternatives"],
                pain_points=[
                    f"Difficulty finding {industry.lower()} options that balance quality and relevance",
                    "Inconsistent brand trust and unclear product differentiation",
                ],
                desired_outcomes=[
                    f"Reliable experience with {product}",
                    "Confidence in a brand aligned with their everyday priorities",
                ],
                tone_expectations=tone_expectations,
            ).model_dump(),
            "assumptions": assumptions,
            "clarifying_questions": clarifying_questions,
        }

    def _build_strategy(self, context: dict[str, Any]) -> dict[str, Any]:
        bp = context["business_profile"]
        ap = context["audience_profile"]
        attributes = context.get("brand_attributes") or ap.get("tone_expectations") or ["authentic", "clear", "reliable"]
        feedback = context.get("refinement_feedback")

        keywords = _extract_keywords(f"{bp['core_offering']} {bp['category']}")
        lead_kw = _title_word(keywords[0])
        second_kw = _title_word(keywords[1] if len(keywords) > 1 else "craft")

        name_options: list[BrandNameOption] = []
        if bp.get("business_name"):
            name_options.append(
                BrandNameOption(
                    name=bp["business_name"],
                    rationale="Preserves the founder-supplied brand name while grounding positioning in the brief.",
                )
            )
        candidates = [
            (f"{lead_kw}Craft", f"Pairs '{lead_kw}' from the core offering with craftsmanship and reliability."),
            (f"{lead_kw}{second_kw}", f"Blends two defining domain cues ({lead_kw} + {second_kw}) into a memorable mark."),
            (f"True{lead_kw}", f"Signals transparency and everyday trust for {ap['primary_segment']}."),
        ]
        for cand_name, cand_rationale in candidates:
            if len(name_options) >= 3:
                break
            if any(opt.name.lower() == cand_name.lower() for opt in name_options):
                continue
            name_options.append(BrandNameOption(name=cand_name, rationale=cand_rationale))

        values = list(dict.fromkeys([*(_title_word(a) for a in attributes), *(_title_word(c) for c in bp.get("constraints", []))]))
        for default_val in ("Clarity", "Integrity", "Customer Focus"):
            if len(values) >= 4:
                break
            if default_val not in values:
                values.append(default_val)
        values = values[:5]

        personality = list(dict.fromkeys([*(a.lower() for a in attributes), "purposeful", "consistent", "human"]))[:5]
        differentiation = (
            f"purpose-built {bp['core_offering']} designed around {', '.join(personality[:3])} principles"
        )
        if feedback:
            differentiation = f"{differentiation} ({feedback.strip()})"

        positioning = PositioningStatement(
            target_audience=ap["primary_segment"],
            category=bp["category"],
            differentiation=differentiation,
            reason_to_believe=bp["value_proposition_seed"],
            statement=(
                f"For {ap['primary_segment']} in {bp['geography']}, {name_options[0].name} is the "
                f"{bp['category']} brand that delivers {bp['core_offering']} with a {', '.join(personality[:3])} experience."
            ),
        )

        tone = ToneOfVoice(
            traits=personality[:4],
            dos=[
                "Lead with concrete benefits relevant to the customer's daily context",
                "Use plain, active language that matches the brand's core promise",
                "Keep claims grounded in actual product features",
            ],
            donts=[
                "Avoid generic buzzwords or unverified superlatives",
                "Do not contradict the stated brand attributes or constraints",
            ],
            sample_copy=(
                f"{name_options[0].name} brings {bp['core_offering']} to {ap['primary_segment']} — "
                f"built to feel {personality[0]} and {personality[1]} every day."
            ),
        )

        taglines = [
            f"{lead_kw}, made {personality[0]}.",
            f"Built for {ap['primary_segment']}.",
            f"Everyday {bp['category'].lower()}, elevated.",
        ]

        return BrandStrategyOutput(
            brand_name_options=name_options,
            mission=f"Empower {ap['primary_segment']} in {bp['geography']} with {bp['core_offering']}.",
            vision=f"Become the most trusted {bp['category']} choice across {bp['geography']} through consistent quality.",
            values=values,
            positioning=positioning,
            personality=personality,
            tone_of_voice=tone,
            taglines=taglines,
        ).model_dump()

    def _build_visual_identity(self, context: dict[str, Any]) -> dict[str, Any]:
        bp = context["business_profile"]
        strategy = context["brand_strategy"]
        design_constraints = context.get("design_constraints") or []
        feedback = context.get("refinement_feedback") or ""

        palette, typography, keywords, style = _select_palette_and_typography(
            industry=bp["category"],
            personality=strategy.get("personality", []),
            design_constraints=[*design_constraints, *bp.get("constraints", []), feedback],
        )

        primary_name = strategy["brand_name_options"][0]["name"]
        kw_list = _extract_keywords(bp["core_offering"], limit=2)

        logo_concepts = [
            LogoConceptBrief(
                concept_name=f"{primary_name} Signature Mark",
                style=style,
                symbolism=f"Abstractly connects '{kw_list[0]}' and {bp['category'].lower()} heritage with forward momentum.",
                composition_notes=f"Balanced icon-left horizontal lockup using {palette[0].hex} primary mark and {typography[0].font_family} wordmark.",
            ),
            LogoConceptBrief(
                concept_name=f"{primary_name} Compact Emblem",
                style="geometric badge for mobile icons and packaging stamps",
                symbolism=f"Distills the brand's {', '.join(strategy.get('personality', ['core'])[:2])} character into a single recognizable silhouette.",
                composition_notes=f"Monogram badge designed to remain legible at 24px favicon size in {palette[4].hex} and {palette[3].hex}.",
            ),
        ]

        return VisualIdentityOutput(
            palette=palette,
            typography=typography,
            logo_concepts=logo_concepts,
            visual_keywords=keywords,
        ).model_dump()


def create_llm_adapter(settings: Settings) -> LLMProviderAdapter:
    """Instantiate the configured LLM adapter without hardcoding credentials."""
    if settings.llm_provider == "local":
        return LocalSynthesisAdapter(model_name=settings.llm_model)
    raise ProviderConfigError(
        f"LLM provider '{settings.llm_provider}' adapter is not yet registered. "
        "Configure LLM_PROVIDER=local or register an approved provider adapter."
    )
