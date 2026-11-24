# Contributing to BrandSynth AI

## Before starting

-   Read `README.md`, the system architecture, and the contract for your
    module.
-   Pick an assigned GitHub Issue.
-   Ask for clarification before changing shared schemas or API
    contracts.

## Branching

``` bash
git checkout develop
git pull origin develop
git checkout -b feature/<area>-<short-description>
```

## Commit and push

``` bash
git add .
git commit -m "feat(area): describe change"
git push -u origin feature/<area>-<short-description>
```

## Pull request

-   Open a PR into `develop`.
-   Link the issue.
-   Describe behavior and test evidence.
-   Mention API/schema/diagram changes.
-   Request review from the module owner or project lead.
-   Resolve review comments before merge.

## Commit prefixes

-   `feat`: new functionality
-   `fix`: bug fix
-   `docs`: documentation
-   `test`: tests
-   `refactor`: behavior-preserving refactor
-   `chore`: tooling/configuration

## Never commit

`.env`, API keys, access tokens, private credentials, real user data, or
generated secrets.
