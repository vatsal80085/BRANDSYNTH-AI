"""Unit tests for brief boundary validation, WCAG AA math, and deterministic checks."""

import pytest
from pydantic import ValidationError

from app.schemas.agents import (
    BrandColourSwatch,
    BrandNameSuggestion,
    BrandStrategyOutput,
    DiscoveryOutput,
    LogoConceptDirection,
    TypographyPairingItem,
    TypographyPairingSet,
    VisualIdentityOutput,
)
from app.schemas.brief import BusinessBriefInput
from app.tools.accessibility import (
    contrast_ratio,
    ensure_aa_contrast,
    evaluate_palette_wcag,
)
from app.tools.validation_checks import run_deterministic_checks


def test_brief_rejects_29_char_description_and_accepts_30_chars() -> None:
    base = {
        "industry": "Food and Beverage",
        "targetAudience": "Students and young professionals aged 18 to 35",
    }
    with pytest.raises(ValidationError):
        BusinessBriefInput.model_validate({**base, "description": "x" * 29})

    valid = BusinessBriefInput.model_validate({**base, "description": "x" * 30})
    assert len(valid.description) == 30


def test_brief_rejects_more_than_five_tones_and_deduplicates() -> None:
    with pytest.raises(ValidationError):
        BusinessBriefInput.model_validate(
            {
                "description": "A specialty coffee and pastry shop for remote workers.",
                "industry": "Food & Beverage",
                "targetAudience": "Remote workers and students in urban neighborhoods",
                "tonePreferences": ["warm", "playful", "bold", "modern", "calm", "extra"],
            }
        )

    brief = BusinessBriefInput.model_validate(
        {
            "businessName": "   ",
            "description": "A cosy bookstore-café that serves specialty chai and hosts weekly reading circles.",
            "industry": "Food, beverage and retail",
            "targetAudience": "College students, young professionals and book lovers aged 18 to 35",
            "tonePreferences": ["warm", "Warm", "playful"],
            "constraints": "Must look good on small chai cups, Instagram posts",
        }
    )
    assert brief.business_name is None
    assert brief.tone_preferences == ["warm", "playful"]
    assert brief.practical_constraints == [
        "Must look good on small chai cups",
        "Instagram posts",
    ]


def test_wcag_contrast_and_auto_adjustment() -> None:
    assert contrast_ratio("#000000", "#FFFFFF") == 21.0
    low_contrast = "#CBD5E1"
    fixed = ensure_aa_contrast(low_contrast, "#FFFFFF", min_ratio=4.5)
    assert contrast_ratio(fixed, "#FFFFFF") >= 4.5

    palette = [
        BrandColourSwatch(role="primary", name="Soft Grey", hex="#CBD5E1", usage="Primary headings"),
        BrandColourSwatch(role="secondary", name="Navy", hex="#1E3A8A", usage="Secondary accents"),
        BrandColourSwatch(role="neutral", name="White", hex="#FFFFFF", usage="Background surface"),
    ]
    evaluation = evaluate_palette_wcag(palette)
    assert evaluation.passed is False
    assert len(evaluation.failing_roles) == 1


def test_deterministic_checks_catch_avoided_colour_and_missing_tones() -> None:
    brief = BusinessBriefInput.model_validate(
        {
            "businessName": "Chai & Chapters",
            "description": "A cosy bookstore-café that serves specialty chai and hosts weekly reading circles.",
            "industry": "Food & Retail",
            "targetAudience": "Students and book lovers aged 18 to 35",
            "tonePreferences": ["warm", "playful"],
            "colourAvoid": ["neon pink"],
        }
    )
    discovery = DiscoveryOutput(
        business_summary="Chai & Chapters is a warm bookstore-café combining specialty chai and reading circles.",
        core_offering="Specialty chai and curated books with community events.",
        audience_segments=["College students", "Book lovers"],
        customer_needs=["Cosy third space"],
        pain_points=["Sterile chain cafés"],
        brand_values=["Community", "Curiosity", "Slow living"],
        brand_personality=["Warm", "Playful", "Welcoming"],
        differentiators=["Curated reading circles"],
    )
    strategy = BrandStrategyOutput(
        positioning_statement="A rigorous industrial logistics enterprise positioning statement.",
        brand_promise="Always deliver fast outcomes every single day.",
        voice_and_tone_descriptors=["Corporate", "Formal"],
        dos=["Keep copy formal", "Use concise bullets"],
        donts=["Never use slang", "Avoid casual phrasing"],
        messaging_pillars=["Industrial Speed", "Formal Precision"],
        taglines=["Fast outcomes daily.", "Precision first.", "Built for speed."],
        name_suggestions=[BrandNameSuggestion(name="Chai & Chapters", rationale="Original name")],
    )
    visual = VisualIdentityOutput(
        palette=[
            BrandColourSwatch(role="primary", name="Neon Pink Pop", hex="#FF1E8E", usage="Primary brand colour"),
            BrandColourSwatch(role="secondary", name="Deep Navy", hex="#102A43", usage="Secondary UI anchors"),
            BrandColourSwatch(role="neutral", name="Warm Cream", hex="#FBF7F0", usage="Canvas background"),
        ],
        colour_rationale="Selected high energy shades.",
        typography=TypographyPairingSet(
            heading=TypographyPairingItem(
                role="heading",
                font_family="Playfair Display",
                category="serif",
                fallbacks=["Georgia"],
                usage_rationale="Editorial headings",
            ),
            body=TypographyPairingItem(
                role="body",
                font_family="Inter",
                category="sans-serif",
                fallbacks=["sans-serif"],
                usage_rationale="Readable body text",
            ),
        ),
        logo_concept=LogoConceptDirection(
            logo_style="Crest",
            symbol_idea="Steaming teacup forming an open book spine.",
            wordmark_treatment="Playfair Display title case wordmark.",
        ),
        imagery_style="Warm natural bookstore photography with soft morning light.",
        ui_style_guidelines=["Keep >= 4.5:1 contrast across all primary UI text."],
    )

    det = run_deterministic_checks(brief, discovery, None, strategy, visual)
    assert det.has_recoverable_major is True
    assert "visualIdentity" in det.affected_sections
    assert "strategy" in det.affected_sections
    assert any("colourAvoid" in issue.message for issue in det.issues)
