"""Brand Discovery Agent implementation."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import DiscoveryInput, DiscoveryOutput


class BrandDiscoveryAgent(BaseBrandAgent[DiscoveryInput, DiscoveryOutput]):
    """Extracts structured business facts, audience profile, assumptions, and open questions."""

    node_name = "discovery"
    input_schema = DiscoveryInput
    output_schema = DiscoveryOutput

    def system_instruction(self) -> str:
        return (
            "You are the BrandSynth Brand Discovery Agent. "
            "Extract verified facts from the submitted business brief into business_profile and audience_profile. "
            "Record missing context in assumptions and clarifying_questions. "
            "Never invent competitor names, market statistics, or unstated claims."
        )
