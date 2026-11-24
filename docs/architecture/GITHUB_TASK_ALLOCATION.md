# 7. GitHub Task Allocation and Team Operating Model

## 7.1 Proposed role allocation

  -----------------------------------------------------------------------
  Member                  Primary ownership       Secondary/report
                                                  ownership
  ----------------------- ----------------------- -----------------------
  Vatsal Agarwal          Technical lead,         Chapter 1; consolidate
                          architecture, API       Chapter 3; final
                          integration, release    integration and demo
                          coordination            

  Sparsh Agarwal          LangGraph               Agent matrix, workflow
                          orchestration, shared   explanation; Chapter 3
                          state, agent interfaces workflow sections

  Tanisha                 React UI, user journey, UI screenshots; Chapter
                          results and refinement  4 frontend section;
                          screens                 presentation design

  Aditya Verma            Express API,            Chapter 2
                          validation, project/run requirements/API
                          endpoints, service      description; Chapter 4
                          communication           backend section

  Ishank Sharma           MongoDB schemas,        ER diagram/database
                          persistence, test data, section; Chapter 5 test
                          test coordination       cases; report
                                                  references formatting
  -----------------------------------------------------------------------

This is a suggested split. Confirm availability and skills with members
before assignment. Every member should be able to explain the overall
architecture and their own module.

## 7.2 Documentation ownership

  -------------------------------------------------------------------------
  Deliverable             Driver                    Reviewers
  ----------------------- ------------------------- -----------------------
  System architecture     Vatsal                    All

  Agent responsibility    Sparsh                    Vatsal, Aditya
  matrix                                            

  Multi-agent workflow    Sparsh                    Vatsal, Ishank

  Database design         Ishank                    Aditya, Vatsal

  API contracts           Aditya + Vatsal           Tanisha, Sparsh

  UML/DFD diagrams        Vatsal coordinates; each  All
                          module owner supplies     
                          details                   

  GitHub setup/issues     Vatsal                    All

  Report Chapter 1        Vatsal                    All

  Report Chapter 2        Aditya                    Vatsal

  Report Chapter 3        Sparsh (workflow/agents), All
                          Ishank (database), Vatsal 
                          (architecture/diagrams)   

  Report Chapter 4        Tanisha (frontend),       Vatsal
                          Aditya (backend), Sparsh  
                          (AI)                      

  Report Chapter 5        Ishank coordinates; all   Vatsal
                          owners supply tests       

  Report Chapter 6,       Vatsal coordinates; all   Supervisor
  abstract and final      members contribute        
  compilation                                       
  -------------------------------------------------------------------------

**Do not make Vatsal the sole report writer.** Each owner writes their
assigned section from implementation evidence. Vatsal edits for
consistency and assembles the final document; the supervisor reviews it.

## 7.3 Suggested GitHub Issues

Create one issue per task. Assign one owner and at least one reviewer.

### Milestone 0 --- Architecture and team readiness

1.  `[DOCS] Review and approve system architecture` --- Vatsal
2.  `[AI] Define agent responsibility and JSON schemas` --- Sparsh
3.  `[AI] Define LangGraph shared state and workflow` --- Sparsh
4.  `[DB] Design MongoDB collections and indexes` --- Ishank
5.  `[API] Finalize browser-to-Express API contracts` --- Aditya
6.  `[API] Finalize Express-to-FastAPI contract` --- Aditya + Sparsh
7.  `[DOCS] Create DFD, UML and sequence diagrams` --- Vatsal
    coordinating module owners
8.  `[GITHUB] Add collaborators, branch rules and labels` --- Vatsal
9.  `[DOCS] Review report chapter ownership and outline` --- All

### Milestone 1 --- Skeleton services

10. `[FE] Scaffold React application and shared layout` --- Tanisha
11. `[BE] Scaffold Express application and health route` --- Aditya
12. `[AI] Scaffold FastAPI application and health route` --- Sparsh
13. `[DB] Add MongoDB connection and project/run models` --- Ishank
14. `[DEVOPS] Add environment examples and Docker Compose baseline` ---
    Vatsal + service owners

### Milestone 2 --- First vertical slice

15. `[FE] Build business brief form` --- Tanisha
16. `[BE] Implement create project and create run endpoints` --- Aditya
17. `[AI] Implement discovery and strategy generation nodes` --- Sparsh
18. `[AI] Implement visual identity structured output` --- Sparsh
19. `[AI] Implement basic consistency validator` --- Sparsh + Vatsal
20. `[DB] Persist run status, result and revision snapshots` --- Ishank
21. `[INT] Connect React → Express → FastAPI` --- Aditya + Tanisha +
    Sparsh
22. `[TEST] Add end-to-end happy-path test` --- Ishank coordinates

### Milestone 3 --- Demonstration readiness

23. `[FE] Display generated brand profile and validation issues` ---
    Tanisha
24. `[INT] Add bounded targeted refinement` --- Sparsh + Aditya
25. `[DEVOPS] Add CI checks and container build verification` --- Vatsal
26. `[DOCS] Capture actual implementation evidence for report` --- All
27. `[DEMO] Prepare reproducible demo dataset and fallback recording`
    --- All

## 7.4 Branch and PR policy

-   `main`: stable demonstration/release branch.
-   `develop`: integration branch.
-   Feature branches: `feature/<area>-<short-name>`.
-   Bug fixes: `fix/<short-name>`.
-   Pull requests target `develop`; release PRs target `main`.
-   At least one reviewer other than the author.
-   Never approve your own PR.
-   Require successful lint/test checks where configured.
-   Delete merged feature branches.
-   Use small PRs; avoid combining unrelated frontend, API and AI
    changes.

## 7.5 PR template

``` markdown
## What changed?
## Linked issue
Closes #

## How was it tested?
- [ ] Automated tests
- [ ] Manual verification
- [ ] Screenshot/log attached where useful

## Contract or schema changes?
- [ ] No
- [ ] Yes (documented)

## Checklist
- [ ] No secrets committed
- [ ] Documentation updated
- [ ] Error handling included
- [ ] Reviewer requested
```
