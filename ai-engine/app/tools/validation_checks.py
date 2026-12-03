"""Deterministic consistency checks (completeness, hex validity, WCAG AA, brief constraints)."""

from dataclasses import dataclass

from app.schemas.agents import (
    BrandStrategyOutput,
    ConsistencyValidationIssue,
    DiscoveryOutput,
    MarketResearchOutput,
    ValidationCheckItem,
    VisualIdentityOutput,
)
from app.schemas.brief import BusinessBriefInput
from app.tools.accessibility import evaluate_palette_wcag, hex_to_rgb, is_valid_hex


@dataclass(frozen=True)
class DeterministicCheckResult:
    """Authoritative deterministic check results combined with semantic checks."""

    completeness: ValidationCheckItem
    hex_colour_format: ValidationCheckItem
    wcag_contrast: ValidationCheckItem
    issues: list[ConsistencyValidationIssue]
    contradictions: list[str]
    suggestions: list[str]
    has_critical: bool
    has_recoverable_major: bool
    affected_sections: list[str]


def _swatch_matches_avoided_term(name: str, hex_code: str, avoided: str) -> bool:
    token = avoided.strip().lower()
    if not token:
        return False
    if token.startswith("#") and token == hex_code.lower():
        return True
    if token in name.lower():
        return True

    r, g, b = hex_to_rgb(hex_code)
    # Basic RGB hue sanity guards for common excluded colour words
    if "neon" in token and (max(r, g, b) > 235 and min(r, g, b) < 80):
        if "pink" in token and r > 210 and b > 140 and g < 110:
            return True
        if "green" in token and g > 210 and r < 110 and b < 110:
            return True
    if "pink" in token and r > 205 and b > 130 and g < 135:
        return True
    if "yellow" in token and r > 210 and g > 185 and b < 110:
        return True
    if "purple" in token and r > 120 and b > 145 and g < 100:
        return True
    return False


def run_deterministic_checks(
    brief: BusinessBriefInput,
    discovery: DiscoveryOutput,
    market_research: MarketResearchOutput | None,
    strategy: BrandStrategyOutput,
    visual_identity: VisualIdentityOutput,
) -> DeterministicCheckResult:
    """Execute authoritative non-LLM checks on generated brand artifacts."""
    issues: list[ConsistencyValidationIssue] = []
    contradictions: list[str] = []
    suggestions: list[str] = []
    affected_sections: list[str] = []
    has_critical = False
    has_recoverable_major = False

    # 1. Completeness
    missing_parts: list[str] = []
    if not discovery.business_summary.strip() or not discovery.brand_values:
        missing_parts.append("discovery")
    if not strategy.positioning_statement.strip() or len(strategy.taglines) < 3:
        missing_parts.append("strategy")
    if len(visual_identity.palette) < 3 or not visual_identity.typography.heading:
        missing_parts.append("visualIdentity")

    completeness_passed = len(missing_parts) == 0
    if completeness_passed:
        research_note = (
            "including market research."
            if market_research and market_research.available
            else "core discovery, strategy, and visual identity complete."
        )
        completeness = ValidationCheckItem(
            label="Completeness",
            passed=True,
            detail=f"All required sections populated; {research_note}",
        )
    else:
        has_critical = True
        affected_sections.extend(missing_parts)
        completeness = ValidationCheckItem(
            label="Completeness",
            passed=False,
            detail=f"Missing or incomplete sections: {', '.join(missing_parts)}.",
        )
        issues.append(
            ConsistencyValidationIssue(
                id="det-completeness-01",
                severity="critical",
                category="Completeness",
                message=f"Incomplete required sections detected: {', '.join(missing_parts)}.",
                affected_section=missing_parts[0],
                suggestion="Regenerate the incomplete section so all required fields are populated.",
            )
        )

    # 2. HEX Colour Format
    invalid_hexes = [
        f"{s.name} ({s.hex})"
        for s in visual_identity.palette
        if not is_valid_hex(s.hex)
    ]
    if not invalid_hexes:
        hex_check = ValidationCheckItem(
            label="HEX Colour Format",
            passed=True,
            detail=f"All {len(visual_identity.palette)} palette colours match valid #RRGGBB format.",
        )
    else:
        has_critical = True
        affected_sections.append("visualIdentity")
        hex_check = ValidationCheckItem(
            label="HEX Colour Format",
            passed=False,
            detail=f"Invalid HEX codes found: {', '.join(invalid_hexes)}.",
        )
        issues.append(
            ConsistencyValidationIssue(
                id="det-hex-01",
                severity="critical",
                category="HEX Format",
                message=f"Invalid HEX colour formatting: {', '.join(invalid_hexes)}.",
                affected_section="visualIdentity.palette",
                suggestion="Replace invalid colours with 6-digit #RRGGBB hexadecimal values.",
            )
        )

    # 3. WCAG AA Contrast (Authoritative in-code check)
    if invalid_hexes:
        wcag_check = ValidationCheckItem(
            label="WCAG AA Contrast",
            passed=False,
            detail="Cannot verify WCAG AA contrast because one or more HEX codes are invalid.",
        )
    else:
        wcag_eval = evaluate_palette_wcag(visual_identity.palette)
        wcag_check = ValidationCheckItem(
            label="WCAG AA Contrast",
            passed=wcag_eval.passed,
            detail=wcag_eval.summary,
        )
        if not wcag_eval.passed:
            has_recoverable_major = True
            affected_sections.append("visualIdentity")
            issues.append(
                ConsistencyValidationIssue(
                    id="det-wcag-01",
                    severity="major",
                    category="WCAG AA Accessibility",
                    message=wcag_eval.summary,
                    affected_section="visualIdentity.palette",
                    suggestion=(
                        f"Darken or adjust primary/secondary swatches against {wcag_eval.neutral_hex} "
                        "to achieve at least a 4.5:1 contrast ratio."
                    ),
                )
            )
        elif wcag_eval.advisory_roles:
            issues.append(
                ConsistencyValidationIssue(
                    id="det-wcag-adv-01",
                    severity="minor",
                    category="Contrast Advisory",
                    message=(
                        f"Accent swatch {', '.join(wcag_eval.advisory_roles)} is below 4.5:1 "
                        f"against {wcag_eval.neutral_hex}."
                    ),
                    affected_section="visualIdentity.palette",
                    suggestion="Use accent colours for badges/highlights paired with dark high-contrast text.",
                )
            )
            suggestions.append(
                "Pair accent swatches with dark charcoal text rather than white text for small UI badges."
            )

    # 4. Excluded colour check (colourAvoid)
    for swatch in visual_identity.palette:
        if not is_valid_hex(swatch.hex):
            continue
        for avoided in brief.colour_avoid:
            if _swatch_matches_avoided_term(swatch.name, swatch.hex, avoided):
                has_recoverable_major = True
                affected_sections.append("visualIdentity")
                contradictions.append(
                    f"Palette colour '{swatch.name}' ({swatch.hex}) conflicts with excluded colour '{avoided}'."
                )
                issues.append(
                    ConsistencyValidationIssue(
                        id=f"det-avoid-{swatch.role}",
                        severity="major",
                        category="Brief Constraint Violation",
                        message=(
                            f"Swatch '{swatch.name}' ({swatch.hex}) appears to conflict with colourAvoid='{avoided}'."
                        ),
                        affected_section="visualIdentity.palette",
                        suggestion=f"Replace '{swatch.name}' with a hue outside '{avoided}'.",
                    )
                )

    # 5. Requested tone coverage check
    if brief.tone_preferences:
        strategy_tone_blob = " ".join(
            strategy.voice_and_tone_descriptors + [strategy.positioning_statement]
        ).lower()
        missing_tones = [
            tone
            for tone in brief.tone_preferences
            if tone.lower() not in strategy_tone_blob
        ]
        if len(missing_tones) == len(brief.tone_preferences):
            has_recoverable_major = True
            affected_sections.append("strategy")
            contradictions.append(
                f"None of the requested tones ({', '.join(brief.tone_preferences)}) appear in voiceAndToneDescriptors."
            )
            issues.append(
                ConsistencyValidationIssue(
                    id="det-tone-01",
                    severity="major",
                    category="Tone Alignment",
                    message="Generated voice descriptors omit all requested tone preferences.",
                    affected_section="strategy.voiceAndToneDescriptors",
                    suggestion=(
                        f"Incorporate requested tones ({', '.join(brief.tone_preferences)}) "
                        "into voiceAndToneDescriptors and sample copy."
                    ),
                )
            )

    deduped_sections = list(dict.fromkeys(affected_sections))
    return DeterministicCheckResult(
        completeness=completeness,
        hex_colour_format=hex_check,
        wcag_contrast=wcag_check,
        issues=issues,
        contradictions=contradictions,
        suggestions=suggestions,
        has_critical=has_critical,
        has_recoverable_major=has_recoverable_major,
        affected_sections=deduped_sections,
    )
