"""Consistency Validation Agent: combines authoritative deterministic and semantic checks."""

from app.agents.base import BaseBrandAgent
from app.schemas.agents import (
    ConsistencyValidationIssue,
    ConsistencyValidationReport,
    ConsistencyValidatorInput,
    SemanticConsistencyAssessment,
    ValidationChecks,
)
from app.schemas.common import ExecutionLogEntry, ValidationOverallStatus
from app.tools.validation_checks import run_deterministic_checks


class ConsistencyValidatorAgent(
    BaseBrandAgent[ConsistencyValidatorInput, SemanticConsistencyAssessment]
):
    """Audits brief-to-output consistency, WCAG AA contrast, HEX format, and tonal alignment."""

    node_name = "consistency_validator"
    input_schema = ConsistencyValidatorInput
    output_schema = SemanticConsistencyAssessment

    def system_instruction(self) -> str:
        return (
            "You are the Consistency Validation Agent for BrandSynth AI. "
            "Evaluate toneToPaletteAlignment, taglineToVoiceAlignment, audienceFit, and any "
            "internalContradictions across Discovery, Market Research, Brand Strategy, and Visual Identity. "
            "Provide specific, evidence-backed issues with severity (critical/major/minor), affectedSection, "
            "and concrete suggested fixes."
        )

    async def validate_brand(
        self,
        raw_input: ConsistencyValidatorInput | dict,
        attempt: int = 1,
    ) -> tuple[ConsistencyValidationReport, ExecutionLogEntry, list[str]]:
        """Run deterministic checks first, merge semantic assessment, and compute score."""
        validated_input = (
            raw_input
            if isinstance(raw_input, ConsistencyValidatorInput)
            else ConsistencyValidatorInput.model_validate(raw_input)
        )

        det = run_deterministic_checks(
            brief=validated_input.brief,
            discovery=validated_input.discovery,
            market_research=validated_input.market_research,
            strategy=validated_input.strategy,
            visual_identity=validated_input.visual_identity,
        )

        semantic_result = await self.run(validated_input, attempt=attempt)
        sem = semantic_result.output

        checks = ValidationChecks(
            completeness=det.completeness,
            hex_colour_format=det.hex_colour_format,
            wcag_contrast=det.wcag_contrast,
            tone_to_palette_alignment=sem.tone_to_palette_alignment,
            tagline_to_voice_alignment=sem.tagline_to_voice_alignment,
            audience_fit=sem.audience_fit,
        )

        all_issues: list[ConsistencyValidationIssue] = [*det.issues, *sem.semantic_issues]
        contradictions = list(dict.fromkeys([*det.contradictions, *sem.internal_contradictions]))
        suggestions = list(dict.fromkeys([*det.suggestions, *sem.actionable_suggestions]))

        affected_sections = list(det.affected_sections)
        for issue in sem.semantic_issues:
            if issue.severity in {"critical", "major"}:
                top_section = issue.affected_section.split(".")[0]
                if top_section not in affected_sections:
                    affected_sections.append(top_section)

        # Authoritative score calculation (0-100)
        score = 100
        for issue in all_issues:
            if issue.severity == "critical":
                score -= 30
            elif issue.severity == "major":
                score -= 15
            else:
                score -= 4
        if not checks.tone_to_palette_alignment.passed:
            score -= 10
        if not checks.tagline_to_voice_alignment.passed:
            score -= 10
        if not checks.audience_fit.passed:
            score -= 10
        score = max(0, min(100, score))

        has_critical = det.has_critical or any(i.severity == "critical" for i in all_issues)
        has_major = det.has_recoverable_major or any(i.severity == "major" for i in all_issues)

        overall_status: ValidationOverallStatus
        if has_critical or has_major or score < 70:
            overall_status = "fail"
        elif score < 85 or contradictions or (
            validated_input.market_research is not None
            and not validated_input.market_research.available
        ):
            overall_status = "warn"
        else:
            overall_status = "pass"

        report = ConsistencyValidationReport(
            overall_status=overall_status,
            validation_score=score,
            checks=checks,
            internal_contradictions=contradictions,
            issues=all_issues,
            actionable_suggestions=suggestions,
            note="Deterministic checks (completeness, HEX format, WCAG AA contrast) verified in code alongside semantic alignment.",
        )
        return report, semantic_result.log, affected_sections
