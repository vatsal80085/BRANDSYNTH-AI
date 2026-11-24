# 1. System Architecture Document

## 1.1 Purpose

Define the first implementation architecture for BrandSynth AI so that
five contributors can develop modules against stable boundaries.

## 1.2 System boundary

**User-facing system:** a user submits a business brief, reviews
generated brand components, requests edits, and exports an approved
brand guideline.

**External dependencies:** LLM provider API; optional web/market
research source; MongoDB; optional vector store; hosting platform.

## 1.3 Logical components

  ------------------------------------------------------------------------
  Component               Responsibility           Technology
  ----------------------- ------------------------ -----------------------
  Web client              Forms, progress,         React, Tailwind
                          results, review and      
                          export UI                

  Application API         Authentication/session   Node.js, Express
                          boundary if implemented, 
                          validation, project      
                          CRUD, orchestration      
                          request, status/result   
                          endpoints                

  AI service              Agent graph, prompt      Python, FastAPI,
                          construction, LLM calls, LangGraph
                          structured output        
                          validation, evaluation   

  Agent nodes             Discovery, research,     Python modules
                          strategy, visual         
                          direction, consistency   
                          evaluation               

  Persistence             Users/projects/brand     MongoDB
                          runs and generated       
                          artifacts                

  Retrieval (optional)    Store/retrieve sourced   ChromaDB
                          research chunks or brand 
                          knowledge                

  Observability           Request IDs, structured  Python/Node logging;
                          logs, latency,           later OpenTelemetry if
                          token/cost and failure   needed
                          tracking                 
  ------------------------------------------------------------------------

## 1.4 Service boundaries

1.  React communicates only with Express for application operations.
2.  Express calls FastAPI for AI generation and refinement.
3.  FastAPI owns agent orchestration and LLM-provider integration.
4.  MongoDB is the system of record. Initially, Express owns application
    persistence; the AI service returns structured results. If AI-run
    persistence is needed, Express persists the result after receiving
    it.
5.  ChromaDB is not mandatory for the first milestone. Use it only if
    the research workflow needs semantic retrieval over stored
    documents.
6.  Services exchange JSON over HTTP. Do not share in-memory objects
    across services.

## 1.5 Proposed end-to-end architecture

``` mermaid
flowchart LR
  U[User] --> FE[React Web Client]
  FE -->|HTTPS JSON| API[Express Application API]
  API -->|HTTP JSON| AI[FastAPI AI Service]
  AI --> ORCH[LangGraph Orchestrator]
  ORCH --> DISC[Discovery Agent]
  ORCH --> RES[Research Agent]
  ORCH --> STR[Strategy Agent]
  ORCH --> VIS[Visual Identity Agent]
  ORCH --> VAL[Consistency Validator]
  DISC --> LLM[LLM Provider Adapter]
  RES --> LLM
  STR --> LLM
  VIS --> LLM
  VAL --> LLM
  API --> DB[(MongoDB)]
  AI -. optional retrieval .-> VDB[(ChromaDB)]
  API --> OBS[Logs / Metrics]
  AI --> OBS
```

## 1.6 Recommended request lifecycle

1.  Frontend validates required fields and sends a generation request to
    Express.
2.  Express validates the payload, creates a `brandRun` record with
    `queued` status and a request ID.
3.  Express calls FastAPI synchronously for the MVP. For long-running
    jobs, introduce a queue/background worker later rather than
    prematurely adding infrastructure.
4.  FastAPI validates input and invokes the LangGraph workflow.
5.  Agent outputs are validated against typed schemas before being
    passed downstream.
6.  Validator returns issues and a pass/fail decision with evidence.
7.  FastAPI returns a structured result and execution metadata.
8.  Express stores the result and updates run status.
9.  Frontend renders the result and allows user edits/regeneration.

## 1.7 Reliability and security requirements

-   Set request timeouts and bounded retry policy for transient provider
    failures.
-   Do not retry invalid requests or schema errors blindly.
-   Keep provider keys in environment variables/secrets.
-   Redact secrets and sensitive user content from logs.
-   Validate all external input and all LLM output.
-   Set maximum input length, output length and generation budget.
-   Store prompt/template versions and model identifiers for
    reproducibility.
-   Return a request ID for support/debugging.
-   Use explicit `failed` status and safe error messages; do not expose
    stack traces to the browser.

## 1.8 Architecture decisions to confirm

-   Synchronous MVP vs background job: start synchronous if demo latency
    is acceptable; otherwise add job status polling.
-   Authentication: decide whether required for evaluation. Do not build
    a complex auth system before core generation works.
-   Research source: decide whether the agent uses user-provided
    references, curated sources or a permitted search API. Never
    fabricate competitor facts.
-   Image generation: decide whether visual identity means
    prompts/concepts/palettes initially or actual generated logo files.
-   Vector database: defer until retrieval is a real requirement.

## 1.9 Non-goals for the first demonstration

-   Training a foundation model from scratch.
-   Guaranteed legal trademark availability.
-   Fully autonomous, unrestricted web browsing.
-   Production-scale distributed microservices.
-   Claiming objective brand quality from an unvalidated score.
