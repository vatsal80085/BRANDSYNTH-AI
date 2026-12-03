"""Brand Strategy Agent: synthesizes positioning, voice & tone, pillars, and taglines."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import BrandStrategyInput, BrandStrategyOutput


class BrandStrategyAgent(BaseBrandAgent[BrandStrategyInput, BrandStrategyOutput]):
    """Develops verbal identity, positioning, messaging pillars, and taglines."""

    node_name = "brand_strategy"
    input_schema = BrandStrategyInput
    output_schema = BrandStrategyOutput

    def system_instruction(self) -> str:
        return (
            "You are the Brand Strategy Agent for BrandSynth AI. "
            "Synthesize a clear positioningStatement, brandPromise, voiceAndToneDescriptors "
            "aligned with requested tonePreferences, actionable dos and donts, 2-5 messagingPillars, "
            "3-5 concise taglines, and candidate nameSuggestions. "
            "When refinementFeedback and previousStrategy are provided, preserve unaffected pillars "
            "while addressing the requested refinementTarget and feedback."
        )
