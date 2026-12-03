"""Brand Discovery Agent: extracts structured business, audience, and assumptions."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import DiscoveryInput, DiscoveryOutput


class BrandDiscoveryAgent(BaseBrandAgent[DiscoveryInput, DiscoveryOutput]):
    """Analyzes the submitted business brief into structured brand discovery insights."""

    node_name = "discovery"
    input_schema = DiscoveryInput
    output_schema = DiscoveryOutput

    def system_instruction(self) -> str:
        return (
            "You are the Brand Discovery Agent for BrandSynth AI. "
            "Extract a concise business summary, core offering, target audience segments, "
            "customer needs, pain points, 3-6 brand values, 3-5 brand personality traits, and differentiators. "
            "Explicitly list assumptions when brief details are open-ended, and add practical open questions. "
            "Ground every statement strictly in the submitted brief without inventing external statistics."
        )
