"""Pydantic schemas for incoming business briefs and generation options."""

from typing import Any

from pydantic import Field, field_validator, model_validator

from app.schemas.common import CamelModel

BRIEF_LIMITS = {
    "business_name_min": 2,
    "business_name_max": 80,
    "description_min": 30,
    "description_max": 2000,
    "industry_min": 2,
    "industry_max": 60,
    "target_audience_min": 10,
    "target_audience_max": 500,
    "tone_preferences_max": 5,
    "tag_list_max": 10,
    "tag_item_max_length": 80,
}


def _clean_tag_list(values: list[str], max_items: int, field_label: str) -> list[str]:
    if len(values) > max_items:
        raise ValueError(f"You can add at most {max_items} {field_label} values.")

    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in values:
        stripped = raw.strip()
        if not stripped:
            raise ValueError(f"{field_label} items cannot be empty.")
        if len(stripped) > BRIEF_LIMITS["tag_item_max_length"]:
            raise ValueError(
                f"Each {field_label} item must be at most {BRIEF_LIMITS['tag_item_max_length']} characters."
            )
        key = stripped.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(stripped)
    return cleaned


class BusinessBriefInput(CamelModel):
    """Normalized business brief aligned with frontend/src/types/brand.ts."""

    business_name: str | None = Field(default=None)
    description: str = Field(...)
    industry: str = Field(...)
    target_audience: str = Field(...)
    tone_preferences: list[str] = Field(default_factory=list)
    values_keywords: list[str] = Field(default_factory=list)
    known_competitors: list[str] = Field(default_factory=list)
    colour_preferences: list[str] = Field(default_factory=list)
    colour_avoid: list[str] = Field(default_factory=list)
    practical_constraints: list[str] = Field(default_factory=list)

    @model_validator(mode="before")
    @classmethod
    def _normalize_legacy_aliases(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        normalized = dict(data)
        # Support Appendix C "constraints" string/list if practicalConstraints is omitted
        if (
            "practicalConstraints" not in normalized
            and "practical_constraints" not in normalized
            and "constraints" in normalized
        ):
            raw_constraints = normalized.pop("constraints")
            if isinstance(raw_constraints, str):
                items = [part.strip() for part in raw_constraints.split(",") if part.strip()]
                normalized["practicalConstraints"] = items
            elif isinstance(raw_constraints, list):
                normalized["practicalConstraints"] = raw_constraints
        return normalized

    @field_validator("business_name")
    @classmethod
    def _validate_business_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            return None
        if (
            len(stripped) < BRIEF_LIMITS["business_name_min"]
            or len(stripped) > BRIEF_LIMITS["business_name_max"]
        ):
            raise ValueError(
                f"Business name must be between {BRIEF_LIMITS['business_name_min']} "
                f"and {BRIEF_LIMITS['business_name_max']} characters when provided."
            )
        return stripped

    @field_validator("description")
    @classmethod
    def _validate_description(cls, value: str) -> str:
        stripped = value.strip()
        if len(stripped) < BRIEF_LIMITS["description_min"]:
            raise ValueError(
                f"Business description must be at least {BRIEF_LIMITS['description_min']} characters."
            )
        if len(stripped) > BRIEF_LIMITS["description_max"]:
            raise ValueError(
                f"Business description must be at most {BRIEF_LIMITS['description_max']} characters."
            )
        return stripped

    @field_validator("industry")
    @classmethod
    def _validate_industry(cls, value: str) -> str:
        stripped = value.strip()
        if len(stripped) < BRIEF_LIMITS["industry_min"]:
            raise ValueError(
                f"Industry must be at least {BRIEF_LIMITS['industry_min']} characters."
            )
        if len(stripped) > BRIEF_LIMITS["industry_max"]:
            raise ValueError(
                f"Industry must be at most {BRIEF_LIMITS['industry_max']} characters."
            )
        return stripped

    @field_validator("target_audience")
    @classmethod
    def _validate_target_audience(cls, value: str) -> str:
        stripped = value.strip()
        if len(stripped) < BRIEF_LIMITS["target_audience_min"]:
            raise ValueError(
                f"Target audience must be at least {BRIEF_LIMITS['target_audience_min']} characters."
            )
        if len(stripped) > BRIEF_LIMITS["target_audience_max"]:
            raise ValueError(
                f"Target audience must be at most {BRIEF_LIMITS['target_audience_max']} characters."
            )
        return stripped

    @field_validator("tone_preferences")
    @classmethod
    def _validate_tones(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(
            value, BRIEF_LIMITS["tone_preferences_max"], "tone preferences"
        )

    @field_validator("values_keywords")
    @classmethod
    def _validate_values(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(value, BRIEF_LIMITS["tag_list_max"], "values keywords")

    @field_validator("known_competitors")
    @classmethod
    def _validate_competitors(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(value, BRIEF_LIMITS["tag_list_max"], "known competitors")

    @field_validator("colour_preferences")
    @classmethod
    def _validate_colour_prefs(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(value, BRIEF_LIMITS["tag_list_max"], "colour preferences")

    @field_validator("colour_avoid")
    @classmethod
    def _validate_colour_avoid(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(value, BRIEF_LIMITS["tag_list_max"], "colours to avoid")

    @field_validator("practical_constraints")
    @classmethod
    def _validate_constraints(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(
            value, BRIEF_LIMITS["tag_list_max"], "practical constraints"
        )


class GenerationOptions(CamelModel):
    """Execution controls for a brand generation run."""

    enable_research: bool = True
    max_refinement_attempts: int = Field(default=2, ge=0, le=3)
