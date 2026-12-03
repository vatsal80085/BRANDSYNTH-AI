"""Visual Identity Agent: produces HEX palette, typography, logo direction, and UI rules."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import (
    BrandColourSwatch,
    VisualIdentityInput,
    VisualIdentityOutput,
)
from app.tools.accessibility import ensure_aa_contrast, is_valid_hex


class VisualIdentityAgent(BaseBrandAgent[VisualIdentityInput, VisualIdentityOutput]):
    """Produces visual identity guidelines and enforces WCAG AA contrast in code."""

    node_name = "visual_identity"
    input_schema = VisualIdentityInput
    output_schema = VisualIdentityOutput

    def system_instruction(self) -> str:
        return (
            "You are the Visual Identity Agent for BrandSynth AI. "
            "Produce a cohesive palette of 3-6 swatches with roles (primary, secondary, accent, neutral) "
            "and valid 6-digit #RRGGBB HEX codes, honouring colourPreferences and strictly omitting colourAvoid. "
            "Recommend heading and body typography pairings with category, fallbacks, and usageRationale, "
            "plus a written logoConcept direction, imageryStyle, and uiStyleGuidelines. "
            "When refinementFeedback is provided, adapt only the targeted visual aspect while preserving coherence."
        )

    def post_process(
        self,
        output: VisualIdentityOutput,
        validated_input: VisualIdentityInput,
    ) -> VisualIdentityOutput:
        """Guarantee WCAG AA (>= 4.5:1) contrast for primary and secondary colours on neutral."""
        neutral = next(
            (s for s in output.palette if str(s.role).lower() == "neutral"),
            None,
        )
        neutral_hex = neutral.hex if neutral and is_valid_hex(neutral.hex) else "#F8FAFC"

        adjusted_palette: list[BrandColourSwatch] = []
        for swatch in output.palette:
            role = str(swatch.role).lower()
            if role in {"primary", "secondary"} and is_valid_hex(swatch.hex):
                fixed_hex = ensure_aa_contrast(swatch.hex, neutral_hex, min_ratio=4.5)
                adjusted_palette.append(swatch.model_copy(update={"hex": fixed_hex}))
            else:
                adjusted_palette.append(swatch)

        return output.model_copy(update={"palette": adjusted_palette})
