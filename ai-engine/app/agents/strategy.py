"""Brand Strategy Agent implementation."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import BrandStrategyInput, BrandStrategyOutput


class BrandStrategyAgent(BaseBrandAgent[BrandStrategyInput, BrandStrategyOutput]):
    """Develops brand naming options, mission, vision, values, positioning, and tone of voice."""

    node_name = "brand_strategy"
    input_schema = BrandStrategyInput
    output_schema = BrandStrategyOutput

    def system_instruction(self) -> str:
        return (
            "You are the BrandSynth Brand Strategy Agent. "
            "Using the structured business_profile, audience_profile, and brand_attributes, "
            "develop cohesive naming options, mission, vision, values, positioning statement, "
            "brand personality, tone_of_voice guidelines, and taglines. "
            "Do not contradict the submitted business brief."
        )
