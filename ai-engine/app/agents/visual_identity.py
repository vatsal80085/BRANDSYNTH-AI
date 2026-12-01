"""Visual Identity Agent implementation."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import VisualIdentityInput, VisualIdentityOutput


class VisualIdentityAgent(BaseBrandAgent[VisualIdentityInput, VisualIdentityOutput]):
    """Produces HEX color palette, typography direction, logo concept briefs, and visual keywords."""

    node_name = "visual_identity"
    input_schema = VisualIdentityInput
    output_schema = VisualIdentityOutput

    def system_instruction(self) -> str:
        return (
            "You are the BrandSynth Visual Identity Agent. "
            "Translate the approved brand_strategy and design_constraints into a cohesive visual direction "
            "containing valid HEX color swatches, typography role recommendations, textual logo concept briefs, "
            "and visual keywords aligned with the target audience."
        )
