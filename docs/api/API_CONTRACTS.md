# 5. API Contracts

Base paths are proposals. Finalize exact route names and authentication
policy in the first API review.

## 5.1 Browser → Express

### `POST /api/v1/projects`

Create a brand project.

Request:

``` json
{
  "name": "Millet Snack Brand",
  "businessBrief": {
    "businessName": "optional",
    "industry": "Food and Beverage",
    "productDescription": "Millet-based protein snacks",
    "targetAudience": "Urban professionals in India",
    "geography": "India",
    "goals": ["brand positioning", "visual identity"],
    "constraints": ["accessible", "trustworthy"]
  }
}
```

Response `201`:

``` json
{
  "projectId": "project_id",
  "name": "Millet Snack Brand",
  "createdAt": "ISO-8601 timestamp"
}
```

### `POST /api/v1/projects/{projectId}/runs`

Start brand generation.

Request:

``` json
{
  "brief": {
    "industry": "Food and Beverage",
    "productDescription": "Millet-based protein snacks",
    "targetAudience": "Urban professionals in India",
    "geography": "India",
    "brandAttributes": ["energetic", "trustworthy", "accessible"]
  }
}
```

Response `202` for asynchronous implementation, or `200` for synchronous
implementation:

``` json
{
  "runId": "run_id",
  "status": "queued",
  "requestId": "correlation_id"
}
```

### `GET /api/v1/runs/{runId}`

Response:

``` json
{
  "runId": "run_id",
  "status": "completed",
  "result": {
    "strategy": {},
    "visualIdentity": {},
    "validation": {}
  },
  "createdAt": "ISO-8601 timestamp",
  "completedAt": "ISO-8601 timestamp"
}
```

### `POST /api/v1/runs/{runId}/refinements`

Request:

``` json
{
  "component": "palette",
  "feedback": "Make the palette feel calmer while retaining energy."
}
```

Response:

``` json
{
  "revisionId": "revision_id",
  "runId": "run_id",
  "component": "palette",
  "updatedValue": {}
}
```

## 5.2 Express → FastAPI

### `POST /internal/v1/generate`

Request:

``` json
{
  "runId": "run_id",
  "brief": {
    "industry": "Food and Beverage",
    "productDescription": "Millet-based protein snacks",
    "targetAudience": "Urban professionals in India",
    "geography": "India",
    "brandAttributes": ["energetic", "trustworthy", "accessible"]
  },
  "options": {
    "enableResearch": false,
    "maxRefinementAttempts": 2
  }
}
```

Response:

``` json
{
  "runId": "run_id",
  "status": "completed",
  "brandProfile": {
    "businessProfile": {},
    "marketInsights": {},
    "strategy": {},
    "visualIdentity": {}
  },
  "validation": {
    "passed": true,
    "issues": []
  },
  "execution": {
    "model": "provider-model-id",
    "promptVersion": "v1",
    "durationMs": 0
  }
}
```

### `POST /internal/v1/refine`

Request:

``` json
{
  "runId": "run_id",
  "component": "palette",
  "currentBrandProfile": {},
  "feedback": "Make the palette calmer."
}
```

## 5.3 Error format

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The business description is required.",
    "requestId": "correlation_id",
    "details": []
  }
}
```

## 5.4 Contract rules

-   Use JSON and ISO-8601 timestamps.
-   Validate with Pydantic in FastAPI and a request-validation
    library/schema in Express.
-   Do not expose internal provider errors or stack traces.
-   Set explicit maximum input lengths.
-   Add `requestId` to logs and error responses.
-   Document whether each endpoint is synchronous or asynchronous before
    implementation.
-   Keep API schema examples in sync with tests.
