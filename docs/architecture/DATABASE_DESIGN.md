# 4. Database Design

## 4.1 Database choice

MongoDB is the primary system of record because the generated brand
package contains nested, evolving structures. Use explicit schema
validation at the application layer. Do not store secrets or raw
provider credentials.

## 4.2 Collections

### `users` (only if authentication is included)

  Field         Type       Notes
  ------------- ---------- --------------------
  `_id`         ObjectId   Primary identifier
  `name`        string     Display name
  `email`       string     Unique, normalized
  `createdAt`   Date       Audit field

### `brandProjects`

  -----------------------------------------------------------------------
  Field                   Type                    Notes
  ----------------------- ----------------------- -----------------------
  `_id`                   ObjectId                Project ID

  `ownerId`               ObjectId/string         User reference;
                                                  nullable for guest MVP

  `name`                  string                  User-defined project
                                                  label

  `businessBrief`         object                  Industry, product,
                                                  audience, geography,
                                                  goals, constraints

  `createdAt`,            Date                    Audit fields
  `updatedAt`                                     
  -----------------------------------------------------------------------

### `brandRuns`

  ---------------------------------------------------------------------------------------------------------
  Field                   Type                    Notes
  ----------------------- ----------------------- ---------------------------------------------------------
  `_id`                   ObjectId                Run ID

  `projectId`             ObjectId                Reference to brandProjects

  `status`                enum string             queued/running/completed/completed_with_warnings/failed

  `inputSnapshot`         object                  Immutable brief snapshot for this run

  `result`                object                  Structured brand identity package

  `validation`            object                  pass flag, issues, severity, attempts

  `execution`             object                  model, prompt versions, node timings, token/cost metadata
                                                  if available

  `error`                 object/null             Safe error code/message

  `createdAt`,            Date                    Lifecycle timestamps
  `completedAt`                                   
  ---------------------------------------------------------------------------------------------------------

### `brandRevisions`

  Field             Type       Notes
  ----------------- ---------- ------------------------------------------
  `_id`             ObjectId   Revision ID
  `runId`           ObjectId   Parent run
  `component`       string     e.g. brand_strategy, palette, typography
  `userFeedback`    string     User's requested change
  `previousValue`   object     Prior component snapshot
  `newValue`        object     Regenerated component
  `createdAt`       Date       Audit field

### `researchSources` (only if source-backed research is implemented)

  Field           Type       Notes
  --------------- ---------- ----------------------------
  `_id`           ObjectId   Source ID
  `runId`         ObjectId   Associated run
  `url`           string     Canonical URL
  `title`         string     Source title
  `publisher`     string     Publisher/domain
  `retrievedAt`   Date       Retrieval timestamp
  `claimIds`      array      Claims supported by source

## 4.3 Relationships

``` mermaid
erDiagram
  USERS ||--o{ BRANDPROJECTS : owns
  BRANDPROJECTS ||--o{ BRANDRUNS : has
  BRANDRUNS ||--o{ BRANDREVISIONS : contains
  BRANDRUNS ||--o{ RESEARCHSOURCES : cites
```

For guest mode, `ownerId` may be absent. Do not create a `users`
collection until authentication is actually selected.

## 4.4 Indexes

-   `users.email`: unique (if users/auth exists).
-   `brandProjects.ownerId, updatedAt`: compound index.
-   `brandRuns.projectId, createdAt`: compound index.
-   `brandRuns.status, createdAt`: operational lookup.
-   `brandRevisions.runId, createdAt`: revision history.
-   `researchSources.runId`: lookup sources for a run.

## 4.5 Persistence rules

-   Store input snapshots so a run can be reproduced.
-   Store structured output, not only rendered text.
-   Keep generated logo/image binaries in object storage or file
    storage; store URLs and metadata in MongoDB.
-   Add retention and deletion rules before using real personal/business
    data.
-   Version schema changes and validate migration impact.
