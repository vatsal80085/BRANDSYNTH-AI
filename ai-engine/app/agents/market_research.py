"""Market Research Agent: optional, non-blocking competitor and category insights."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import MarketResearchInput, MarketResearchOutput


class MarketResearchAgent(BaseBrandAgent[MarketResearchInput, MarketResearchOutput]):
    """Synthesizes competitor and category positioning insights without fabricating citations."""

    node_name = "market_research"
    input_schema = MarketResearchInput
    output_schema = MarketResearchOutput

    def system_instruction(self) -> str:
        return (
            "You are the Market Research Agent for BrandSynth AI. "
            "Analyze knownCompetitors from the brief alongside category context from discovery. "
            "NEVER invent competitor names, market statistics, percentages, or fake URLs. "
            "If no known competitors or research sources are provided, set available=false or "
            "confidenceLevel='low' and provide an explicit researchDisclaimer. "
            "Always distinguish brief-supplied context from inferred category opportunities."
        )
