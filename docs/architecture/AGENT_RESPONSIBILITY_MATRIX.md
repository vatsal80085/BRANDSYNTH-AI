# 2. Agent Responsibility Matrix

## 2.1 Agent design principle

Each agent is a bounded workflow node with a defined input schema,
output schema, responsibility and failure behavior. Agents should not
independently mutate the database. The orchestrator owns shared state
and persistence is handled through the service boundary.

  -------------------------------------------------------------------------------------------------------------
  Agent                       Input          Main processing        Output                       Depends on
  --------------------------- -------------- ---------------------- ---------------------------- --------------
  Brand Discovery             Business       Extract business       `business_profile`,          User brief
                              description,   facts, audience        `audience_profile`,          
                              industry,      hypotheses, needs and  `assumptions`,               
                              geography,     missing information    `clarifying_questions`       
                              audience,                                                          
                              goals,                                                             
                              constraints                                                        

  Market Research             Business       Gather/structure       `market_insights`,           Discovery;
                              profile,       competitor and         `competitor_observations`,   approved
                              target market, category observations; `sources`,                   research
                              geography,     distinguish sourced    `confidence_notes`           source
                              research       facts from hypotheses                               
                              constraints                                                        

  Brand Strategy              Business       Develop positioning    `brand_name_options`,        Discovery +
                              profile,       and messaging          `mission`, `vision`,         Research
                              audience       direction              `values`, `positioning`,     
                              profile,                              `personality`,               
                              market                                `tone_of_voice`, `taglines`  
                              insights                                                           

  Visual Identity             Approved       Produce visual         `palette` with HEX values,   Strategy
                              strategy,      direction and          typography suggestions, logo 
                              industry,      structured             concept briefs, visual       
                              design         recommendations        keywords                     
                              constraints                                                        

  Consistency Validator       All prior      Check contradictions,  `passed`, `issues[]`,        Strategy +
                              outputs and    audience/positioning   `severity`, `evidence`,      Visual
                              validation     alignment, tone and    `suggested_fixes`            Identity +
                              rules          visual-strategy fit                                 discovery
                                                                                                 context

  Refinement                  Failed         Re-run only affected   Revised component(s),        Validator
  (orchestrator-controlled)   validation     generation node(s),    revision metadata            
                              issues,        preserving approved                                 
                              affected       components                                          
                              component,                                                         
                              original                                                           
                              context                                                            
  -------------------------------------------------------------------------------------------------------------

## 2.2 Shared state (initial proposal)

``` python
class BrandState(TypedDict, total=False):
    run_id: str
    user_id: str
    brief: dict
    business_profile: dict
    audience_profile: dict
    market_insights: dict
    research_sources: list
    brand_strategy: dict
    visual_identity: dict
    validation: dict
    revision_count: int
    user_feedback: dict
    errors: list
    status: str
```

Use Pydantic models for API boundaries and validated structured outputs.
The LangGraph state can be a TypedDict or a compatible schema. Keep
state minimal; avoid placing large documents or binary assets in graph
state.

## 2.3 Output quality rules

-   Every research claim must be marked as sourced, inferred or unknown.
-   Do not invent competitor names, market statistics or citations.
-   Every colour must be a valid HEX code.
-   Typography suggestions should name a font family/category and
    explain its intended role.
-   Mission, positioning and tone must not contradict the submitted
    business brief.
-   Validator must return specific issues and evidence, not just a vague
    score.
-   If an agent fails, record which node failed and return a safe,
    traceable error.

## 2.4 Initial ownership

-   Discovery + research node contracts: AI/orchestration owner, with
    project lead review.
-   Strategy + visual identity node contracts: AI/orchestration owner,
    with design/front-end review.
-   Validator rules and acceptance examples: project lead + AI owner;
    all members review.
-   UI rendering requirements: frontend owner.
-   API schemas and persistence: backend/data owners.

## 2.5 MVP scope

For the first working vertical slice, implement Discovery → Strategy →
Visual Identity → basic Validation. Market research can initially use
user-supplied competitor notes or a small curated dataset until a
reliable external research source is selected.
