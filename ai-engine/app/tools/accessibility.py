"""Deterministic WCAG 2.1 colour-contrast calculation and hex validation helpers."""

import re
from dataclasses import dataclass

from app.schemas.agents import BrandColourSwatch

HEX_PATTERN = re.compile(r"^#[0-9A-Fa-f]{6}$")


def is_valid_hex(value: str) -> bool:
    """Return True when value is a valid 6-digit #RRGGBB hex string."""
    return bool(HEX_PATTERN.match(value.strip()))


def hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    """Convert #RRGGBB string into (R, G, B) integers in 0..255."""
    cleaned = hex_color.strip().lstrip("#")
    if len(cleaned) != 6:
        raise ValueError(f"Invalid 6-digit hex color: {hex_color}")
    return (
        int(cleaned[0:2], 16),
        int(cleaned[2:4], 16),
        int(cleaned[4:6], 16),
    )


def rgb_to_hex(r: int, g: int, b: int) -> str:
    """Format clamped (R, G, B) channels as uppercase #RRGGBB."""
    rc = max(0, min(255, r))
    gc = max(0, min(255, g))
    bc = max(0, min(255, b))
    return f"#{rc:02X}{gc:02X}{bc:02X}"


def _linearize_channel(channel_8bit: int) -> float:
    c = channel_8bit / 255.0
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def relative_luminance(hex_color: str) -> float:
    """Compute WCAG 2.1 relative luminance in [0.0, 1.0]."""
    r, g, b = hex_to_rgb(hex_color)
    return (
        0.2126 * _linearize_channel(r)
        + 0.7152 * _linearize_channel(g)
        + 0.0722 * _linearize_channel(b)
    )


def contrast_ratio(hex_a: str, hex_b: str) -> float:
    """Compute WCAG 2.1 contrast ratio in [1.0, 21.0]."""
    lum_a = relative_luminance(hex_a)
    lum_b = relative_luminance(hex_b)
    lighter = max(lum_a, lum_b)
    darker = min(lum_a, lum_b)
    return round((lighter + 0.05) / (darker + 0.05), 2)


def ensure_aa_contrast(
    foreground_hex: str,
    background_hex: str,
    min_ratio: float = 4.5,
) -> str:
    """Darken or lighten foreground_hex in small steps until WCAG AA ratio is met."""
    if contrast_ratio(foreground_hex, background_hex) >= min_ratio:
        return foreground_hex.upper()

    r, g, b = hex_to_rgb(foreground_hex)
    bg_lum = relative_luminance(background_hex)
    darken = bg_lum >= 0.5

    for step in range(1, 26):
        factor = step / 25.0
        if darken:
            nr = int(round(r * (1.0 - factor)))
            ng = int(round(g * (1.0 - factor)))
            nb = int(round(b * (1.0 - factor)))
        else:
            nr = int(round(r + (255 - r) * factor))
            ng = int(round(g + (255 - g) * factor))
            nb = int(round(b + (255 - b) * factor))
        candidate = rgb_to_hex(nr, ng, nb)
        if contrast_ratio(candidate, background_hex) >= min_ratio:
            return candidate

    return "#111827" if darken else "#F8FAFC"


@dataclass(frozen=True)
class WcagPairResult:
    """Contrast evaluation for a single foreground/neutral pair."""

    role: str
    foreground_hex: str
    background_hex: str
    ratio: float
    passes_aa: bool
    passes_aa_large: bool


@dataclass(frozen=True)
class WcagEvaluation:
    """Aggregate WCAG AA evaluation across a palette."""

    passed: bool
    neutral_hex: str
    pair_results: list[WcagPairResult]
    failing_roles: list[str]
    advisory_roles: list[str]
    summary: str


def evaluate_palette_wcag(palette: list[BrandColourSwatch]) -> WcagEvaluation:
    """Verify primary and secondary colours meet WCAG AA (>=4.5:1) against neutral canvas."""
    neutral = next((s for s in palette if str(s.role).lower() == "neutral"), None)
    neutral_hex = neutral.hex if neutral and is_valid_hex(neutral.hex) else "#FFFFFF"

    pair_results: list[WcagPairResult] = []
    failing_roles: list[str] = []
    advisory_roles: list[str] = []

    for swatch in palette:
        role = str(swatch.role).lower()
        if role == "neutral" or not is_valid_hex(swatch.hex):
            continue
        ratio = contrast_ratio(swatch.hex, neutral_hex)
        passes_aa = ratio >= 4.5
        passes_aa_large = ratio >= 3.0
        pair_results.append(
            WcagPairResult(
                role=role,
                foreground_hex=swatch.hex,
                background_hex=neutral_hex,
                ratio=ratio,
                passes_aa=passes_aa,
                passes_aa_large=passes_aa_large,
            )
        )
        if role in {"primary", "secondary"} and not passes_aa:
            failing_roles.append(f"{swatch.name} ({swatch.hex}: {ratio}:1)")
        elif role == "accent" and not passes_aa:
            advisory_roles.append(f"{swatch.name} ({swatch.hex}: {ratio}:1)")

    passed = len(failing_roles) == 0
    if passed and not advisory_roles:
        summary = (
            f"All primary, secondary, and accent colours achieve >= 4.5:1 contrast against {neutral_hex}."
        )
    elif passed:
        summary = (
            f"Primary and secondary colours meet WCAG AA (>= 4.5:1) against {neutral_hex}; "
            f"pair accent colours ({', '.join(advisory_roles)}) with dark ink for text."
        )
    else:
        summary = (
            f"Contrast below 4.5:1 against {neutral_hex} for: {', '.join(failing_roles)}."
        )

    return WcagEvaluation(
        passed=passed,
        neutral_hex=neutral_hex,
        pair_results=pair_results,
        failing_roles=failing_roles,
        advisory_roles=advisory_roles,
        summary=summary,
    )
