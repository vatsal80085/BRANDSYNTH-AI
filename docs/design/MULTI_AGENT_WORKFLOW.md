# 3. Multi-Agent Workflow, Shared State and Validation

## 3.1 Workflow

``` mermaid
flowchart TD
  A[User submits business brief] --> B[Validate brief]
  B -->|Invalid| X[Return field-level errors]
  B -->|Valid| C[Initialize BrandState]
  C --> D[Brand Discovery]
  D --> E[Market Research]
  E --> F[Brand Strategy]
  F --> G[Visual Identity]
  G --> H[Consistency Validation]
  H --> I{Passed and no critical issues?}
  I -->|Yes| J[Assemble Brand Identity]
  I -->|No, attempts remain| K[Identify affected components]
  K --> L[Targeted regeneration]
  L --> H
  I -->|No attempts remain| M[Return draft with unresolved issues]
  J --> N[Persist and return result]
  M --> N
```

## 3.2 State transitions

`RECEIVED → VALIDATING → RUNNING → VALIDATING_OUTPUT → COMPLETED`

Failure path: `RUNNING → FAILED`

Refinement path: `VALIDATING_OUTPUT → REFINING → VALIDATING_OUTPUT`

Persist status changes at the application service boundary. The graph
should return final state and execution metadata; Express is responsible
for updating the database in the MVP.

## 3.3 Validation policy

-   Start with a maximum of two targeted refinement attempts.
-   Critical issue: direct contradiction with business brief, missing
    required output, invalid structured data.
-   Major issue: inconsistent audience, positioning, tone or visual
    direction.
-   Minor issue: stylistic preference or optional completeness.
-   A run may be returned as `completed_with_warnings` if non-critical
    issues remain.
-   Do not loop indefinitely. Use a graph counter and explicit terminal
    condition.

## 3.4 Node contract

Every node should: 1. Accept the shared state or a typed subset. 2. Call
only the tools it needs. 3. Return only its state updates. 4. Validate
model output. 5. Add trace metadata (node, duration, model, prompt
version, error if any). 6. Avoid writing directly to the database.

## 3.5 Example acceptance scenario

Input: "A plant-based snack startup selling millet-based protein snacks
to urban professionals in India. Brand should feel energetic,
trustworthy and accessible."

Expected: - Discovery extracts product, audience, market and
constraints. - Strategy produces positioning and messaging for the
stated audience. - Visual identity proposes a coherent palette and
typography direction. - Validator flags unsupported claims or mismatched
tone. - Final result is structured JSON and visible in the UI.

This example is a test fixture, not a claim about actual market
research.
