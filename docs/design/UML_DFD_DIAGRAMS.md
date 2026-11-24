# 6. UML and DFD Diagrams

These are baseline diagrams for review. Confirm them with the team
before treating them as final design.

## 6.1 DFD Level 0 --- Context diagram

``` mermaid
flowchart LR
  User[External Entity: User]
  System((BrandSynth AI))
  LLM[External Entity: LLM Provider]
  Research[External Entity: Research Source]
  User -->|Business brief / feedback| System
  System -->|Brand package / status| User
  System -->|Prompts / structured requests| LLM
  LLM -->|Generated structured content| System
  System -->|Search request, if enabled| Research
  Research -->|Source material| System
```

## 6.2 DFD Level 1 --- Major processes

``` mermaid
flowchart TD
  U[User] --> P1[1.0 Capture and Validate Brief]
  P1 --> D1[(D1 Project and Brief Store)]
  P1 --> P2[2.0 Orchestrate Brand Workflow]
  P2 --> P3[3.0 Discovery and Research]
  P3 --> D2[(D2 Research Sources)]
  P3 --> P4[4.0 Generate Brand Strategy]
  P4 --> P5[5.0 Generate Visual Identity]
  P5 --> P6[6.0 Validate Consistency]
  P6 -->|Issues| P7[7.0 Targeted Refinement]
  P7 --> P6
  P6 -->|Accepted or warnings| P8[8.0 Assemble and Persist Package]
  P8 --> D3[(D3 Brand Runs and Revisions)]
  P8 --> U
```

## 6.3 Use case diagram

``` mermaid
flowchart LR
  User[User]
  subgraph BrandSynth
    UC1((Create brand project))
    UC2((Submit business brief))
    UC3((Generate brand identity))
    UC4((Review generated results))
    UC5((Request refinement))
    UC6((Export brand guidelines))
  end
  User --> UC1
  User --> UC2
  User --> UC3
  User --> UC4
  User --> UC5
  User --> UC6
```

## 6.4 Sequence diagram --- generation

``` mermaid
sequenceDiagram
  actor User
  participant UI as React
  participant API as Express
  participant AI as FastAPI
  participant Graph as LangGraph
  participant LLM as LLM Provider
  participant DB as MongoDB
  User->>UI: Submit business brief
  UI->>API: POST /projects/{id}/runs
  API->>DB: Create run
  API->>AI: POST /internal/v1/generate
  AI->>Graph: Invoke workflow
  Graph->>LLM: Agent inference calls
  LLM-->>Graph: Structured outputs
  Graph-->>AI: Final state + validation
  AI-->>API: Brand profile
  API->>DB: Persist result/status
  API-->>UI: Run result/status
  UI-->>User: Display brand package
```

## 6.5 Class/component view

``` mermaid
classDiagram
  class BrandProject {
    +id
    +name
    +businessBrief
    +createdAt
  }
  class BrandRun {
    +id
    +status
    +inputSnapshot
    +result
    +validation
  }
  class BrandOrchestrator {
    +invoke(state)
    +refine(state)
  }
  class BrandAgent {
    <<interface>>
    +run(state)
  }
  class DiscoveryAgent
  class ResearchAgent
  class StrategyAgent
  class VisualIdentityAgent
  class ConsistencyValidator
  BrandProject "1" --> "many" BrandRun
  BrandOrchestrator --> BrandAgent
  BrandAgent <|.. DiscoveryAgent
  BrandAgent <|.. ResearchAgent
  BrandAgent <|.. StrategyAgent
  BrandAgent <|.. VisualIdentityAgent
  BrandAgent <|.. ConsistencyValidator
```

## 6.6 Deployment view (target)

``` mermaid
flowchart TB
  Browser[User Browser]
  subgraph AppHost[Application Hosting Environment]
    FE[Frontend static hosting]
    BE[Express container]
    AI[FastAPI container]
  end
  DB[(Managed MongoDB)]
  Provider[External LLM API]
  Browser --> FE
  FE --> BE
  BE --> AI
  BE --> DB
  AI --> Provider
```

## 6.7 Diagram maintenance

-   Keep source Mermaid files in version control.
-   Update diagrams when service boundaries, agent dependencies or
    persistence change.
-   Use the same names in diagrams, code, API contracts and report.
