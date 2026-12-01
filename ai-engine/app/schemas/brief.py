"""Pydantic schemas for incoming business briefs and generation options."""

from pydantic import Field, field_validator

from app.schemas.common import CamelModel


def _clean_string_list(values: list[str], max_item_len: int = 200) -> list[str]:
    cleaned: list[str] = []
    for item in values:
        stripped = item.strip()
        if not stripped:
            continue
        if len(stripped) > max_item_len:
            raise ValueError(f"List item exceeds maximum length of {max_item_len} characters.")
        cleaned.append(stripped)
    return cleaned


class BusinessBriefInput(CamelModel):
    """Normalized business brief accepted by the AI Engine."""

    business_name: str | None = Field(default=None, max_length=120)
    industry: str = Field(..., min_length=2, max_length=100)
    product_description: str = Field(..., min_length=10, max_length=2000)
    target_audience: str = Field(..., min_length=3, max_length=500)
    geography: str = Field(..., min_length=2, max_length=200)
    goals: list[str] = Field(default_factory=list, max_length=10)
    constraints: list[str] = Field(default_factory=list, max_length=10)
    brand_attributes: list[str] = Field(default_factory=list, max_length=10)
    competitor_notes: list[str] = Field(default_factory=list, max_length=10)
    design_constraints: list[str] = Field(default_factory=list, max_length=10)

    @field_validator("business_name")
    @classmethod
    def _strip_optional_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @field_validator("industry", "product_description", "target_audience", "geography")
    @classmethod
    def _require_non_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Field cannot be blank.")
        return stripped

    @field_validator(
        "goals",
        "constraints",
        "brand_attributes",
        "competitor_notes",
        "design_constraints",
    )
    @classmethod
    def _validate_list_items(cls, value: list[str]) -> list[str]:
        return _clean_string_list(value)


class GenerationOptions(CamelModel):
    """Execution controls for a brand generation run."""

    enable_research: bool = False
    max_refinement_attempts: int = Field(default=2, ge=0, le=3)
