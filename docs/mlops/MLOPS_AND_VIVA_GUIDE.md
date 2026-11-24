# MLOps, LLMOps, Deployment and Viva Preparation

## 1. What is the ML component in BrandSynth?

BrandSynth is an LLM-powered multi-agent application. The team primarily
consumes pretrained models through inference APIs; the initial scope
does not require training a foundation model. ML concepts still matter
because the system uses model inference, prompt design, structured
generation, embeddings if retrieval is added, evaluation and monitoring.

## 2. Core concepts every member must know

  -----------------------------------------------------------------------
  Concept                 Viva-ready explanation  BrandSynth relevance
  ----------------------- ----------------------- -----------------------
  Machine Learning        Systems learn patterns  Underlying pretrained
                          from data to make       models have learned
                          predictions or generate language patterns from
                          outputs.                training data.

  Deep Learning           ML using multi-layer    Transformer-based LLMs
                          neural networks.        are deep-learning
                                                  models.

  Transformer             Neural architecture     Most modern LLM APIs
                          using attention to      use transformer-family
                          model relationships     models.
                          between tokens.         

  Token                   A unit of text          Input/output length and
                          processed by a language cost are often
                          model; not necessarily  token-based.
                          a whole word.           

  Embedding               Dense numeric vector    Optional semantic
                          representing semantic   retrieval of
                          information.            research/brand
                                                  knowledge.

  Vector search           Retrieves vectors close Optional retrieval of
                          under a similarity      relevant research
                          metric.                 chunks.

  Prompt engineering      Designing instructions, Each agent has a
                          context and output      task-specific prompt
                          constraints for model   and context.
                          behavior.               

  RAG                     Retrieval-Augmented     Optional
                          Generation: retrieve    research-grounded
                          relevant external       competitor/category
                          content and provide it  analysis.
                          to the model during     
                          generation.             

  Fine-tuning             Further training a      Not required for MVP;
                          pretrained model on a   do not claim it is
                          task/domain dataset.    implemented.

  Inference               Using a trained model   Main ML operation in
                          to produce an output    the MVP.
                          from input.             

  Hallucination           Fluent but unsupported  Mitigated with sources,
                          or incorrect model      schema checks,
                          output.                 validator and human
                                                  review.

  Evaluation              Measuring output        Brand relevance,
                          quality against         consistency,
                          criteria or reference   completeness, factual
                          examples.               grounding and latency.
  -----------------------------------------------------------------------

## 3. MLOps vs LLMOps

**MLOps** applies engineering practices to the ML lifecycle: data,
experiments, model versions, evaluation, deployment, monitoring and
retraining.

**LLMOps** adapts operational practices to LLM applications:
prompt/model versioning, provider configuration, token and cost
tracking, structured output validation, safety, latency, evaluation
datasets and tracing multi-step calls.

For BrandSynth, LLMOps is immediately relevant. Traditional model
training pipelines are not part of the initial scope unless the team
later builds a custom classifier or other trained model.

## 4. BrandSynth LLMOps lifecycle

``` mermaid
flowchart LR
  A[Business brief] --> B[Input validation]
  B --> C[Versioned prompt + model config]
  C --> D[LLM inference]
  D --> E[Schema validation]
  E --> F[Brand consistency evaluation]
  F --> G[Human review]
  G --> H[Persist result and trace]
  H --> I[Monitor quality, latency, errors and cost]
  I --> J[Improve prompt, workflow or model choice]
```

## 5. What to log and monitor

For each run, capture: - `runId`, `requestId`, timestamp and status. -
Agent/node name and duration. - Provider and model identifier. -
Prompt/template version. - Input/output token counts and cost if
provider exposes them. - Retry count and failure category. - Schema
validation result. - Validator issues and severity. - User acceptance or
refinement feedback.

Do not log API keys. Avoid storing full sensitive prompts in
general-purpose logs. Apply access control and retention limits.

## 6. Evaluation strategy

Build a small fixed evaluation set of 10--20 synthetic business briefs
across different industries. For each run, assess:

  -----------------------------------------------------------------------
  Metric                              How to evaluate
  ----------------------------------- -----------------------------------
  Completeness                        Required fields present / total
                                      required fields

  Schema validity                     Percentage of outputs passing
                                      schema validation

  Relevance                           Human rubric score against brief

  Consistency                         Number/severity of contradictions
                                      found

  Grounded research                   Claims with valid supporting
                                      sources / claims requiring sources

  Refinement effectiveness            Whether requested component changes
                                      without breaking approved
                                      components

  Latency                             End-to-end and per-agent duration

  Cost                                Token/provider cost per successful
                                      run
  -----------------------------------------------------------------------

Use a 1--5 human rubric for relevance and coherence. Report sample size
and evaluation method. Do not present an LLM-as-judge score as objective
truth; use it as a supporting signal with human review.

## 7. Deployment plan

### Development

-   Each service runs locally.
-   MongoDB runs locally or in a controlled development environment.
-   `.env` stores local secrets and is gitignored.

### Integration

-   Docker Compose runs frontend, Express, FastAPI and MongoDB.
-   Internal service URLs use Compose service names, not `localhost`
    from inside containers.
-   Health endpoints: `/health` for Express and FastAPI.
-   Use a non-production API key and synthetic test data.

### Demonstration / hosting

-   Deploy frontend, Express and FastAPI as separate services or
    containers.
-   Use managed MongoDB or secured hosted database.
-   Configure HTTPS, CORS allowlist, environment secrets, request limits
    and timeouts.
-   Verify provider quotas and billing before the demo.
-   Add a fallback recorded demo and known-good sample result.

## 8. Docker and CI/CD concepts

-   Docker image: packaged application plus runtime dependencies.
-   Container: running instance of an image.
-   Dockerfile: instructions to build an image.
-   Docker Compose: defines and runs multi-container local environments.
-   CI: automatically runs linting, tests and build checks on
    pushes/PRs.
-   CD: automates delivery/deployment after checks and approvals.
-   Environment variables: configuration injected at runtime, not
    committed to source control.
-   Health check: determines whether a service is responsive/ready.

Suggested GitHub Actions pipeline: 1. On PR: install dependencies, lint,
run unit tests, build frontend/backend/AI service. 2. On merge to
`develop`: integration tests and Docker build. 3. On approved
release/tag: deploy to selected hosting platform. Deployment target must
be selected by the team; do not hard-code a provider in architecture
until chosen.

## 9. Security and reliability viva points

-   API keys stay server-side in environment secrets.
-   CORS is restricted to known frontend origins.
-   Validate user input and model output.
-   Rate-limit expensive generation endpoints.
-   Set timeouts and bounded retries.
-   Use idempotency/request IDs to prevent duplicate runs if retrying.
-   Sanitize exported content and filenames.
-   Do not treat LLM output as executable code or trusted instructions.
-   Research content is untrusted input; defend against prompt injection
    by isolating retrieved content from system instructions.

## 10. Viva questions every member should be able to answer

1.  Why use multiple agents instead of one large prompt?
2.  What does LangGraph do in this project?
3.  What is the difference between an agent, a tool and a workflow node?
4.  What is shared state and why is it needed?
5.  How do you prevent infinite refinement loops?
6.  What is a hallucination and how do you reduce its impact?
7.  What is structured output and why validate it?
8.  What are embeddings and when would BrandSynth need them?
9.  What is RAG? Is it implemented or only proposed?
10. What is inference? Are you training a model?
11. How do you evaluate brand consistency?
12. How do you track latency, tokens and cost?
13. Why separate Express and FastAPI?
14. Why MongoDB for generated nested brand profiles?
15. How do Docker and CI/CD help the team?
16. How do you handle provider outage or rate limiting?
17. What is the difference between MLOps and LLMOps?
18. How would you reproduce a previous generation run?

## 11. Member-specific viva ownership

  -----------------------------------------------------------------------
  Member                  Deep-dive area          Must explain
  ----------------------- ----------------------- -----------------------
  Vatsal                  Architecture,           Service boundaries,
                          integration, deployment request lifecycle,
                          and CI/CD               Docker, CI,
                                                  reliability, system
                                                  trade-offs

  Sparsh                  ML/LLM and multi-agent  Transformer inference,
                          orchestration           prompts, LangGraph
                                                  state, agent
                                                  dependencies,
                                                  validation loop,
                                                  hallucinations

  Tanisha                 Frontend and            React state, API calls,
                          human-in-the-loop       loading/error states,
                          design                  user review, refinement
                                                  UX, accessibility

  Aditya                  Backend and API         REST, Express
                          engineering             middleware, validation,
                                                  FastAPI communication,
                                                  status/error handling,
                                                  security

  Ishank                  Data engineering,       MongoDB schema/indexes,
                          evaluation and testing  persistence, test
                                                  design, evaluation
                                                  metrics, logs and run
                                                  reproducibility
  -----------------------------------------------------------------------

**All five members must know the complete system at a high level.**
Ownership is for depth, not permission to ignore other modules.
