# Local application architecture

Commercial target update (2026-11-13): add a separate minimal account/order/license/device/institution-seat control service and static sales/account website, while keeping learner data and ordinary agent execution local. The [commercial-launch plan](commercial-launch-plan.md) defines the proposed records, service boundaries, license enforcement, payment and deployment/recovery contracts. This supersedes older blanket deferral of all commercial accounts/billing; it does not adopt a cloud learning backend or claim implementation. Current work is documentation only.

Implementation note (2026-11-07): [mvp-status.md](mvp-status.md) records the implemented subset, actual checks and limitations. The design below remains the full target; it is not a claim that every feature or release gate is complete.

Status: design proposal for a fresh app, 2026-11-07. See decisions.md for authority and unresolved implementation choices.

## System shape

    Local app interface
        → local application services
            → local database, selected files, resource cache
            → durable jobs and run manager
                → adapters → installed coding agents → configured model providers

    External coding agents
        → Kynetic local MCP interface
            → the same application services

There are two integration directions: Kynetic invoking an installed agent, and an externally used agent invoking Kynetic tools. MCP is not assumed to be the control protocol for every agent.

## Nine meta-modules

| Meta-module                | Owns                                                                                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source and project context | Approved roots/files, modules, multiple resumes/imports, source versions/locators, extraction/review, conflicts and scoped context retrieval                      |
| Learning planner           | Goals, personalized roadmaps, tasks/milestones, canonical topics/prerequisites, time/depth constraints, versioning, goal completion and Today                     |
| Resource selector          | Internet discovery, bounded permitted fetches, source chunks/index/retrieval, exact section validation, resource provenance, notes and read progress              |
| Assessment engine          | Dynamic question generation/validation, issued sessions/questions/rubrics, adaptive sequencing within basic/advanced scope, grading, attempts and retry rules     |
| Capability history         | Claims, artifact observations, eligible demonstrations, uncertainty, revisions, invalidation                                                                      |
| Career preparation         | Public job search, JDs, reviewed requirements, project-to-JD/goal comparison, skill-based opportunity recommendations, dynamic adaptive interviews and follow-ups                    |
| Agent gateway              | Discovery, supported native configuration, typed requests/results, conversation lifecycle, validated user-intended application actions and authentication handoff |
| Local runtime and storage  | Database/files, migrations, settings, access grants, durable jobs, leases, recovery, export/backup/deletion                                                       |
| Kynetic MCP interface      | Local transport, client/workspace grants, bounded context reads and pending evidence writes using shared services                                                 |

Interview sequencing and evaluation live inside Career preparation; they reuse the Assessment and Capability services. These boundaries are modules in one app, not nine independently deployed services.

The latest eight-tab navigation is Agent, Today, Projects, Roadmaps, Jobs, Skills, Quiz, Interview. Primary Projects and supporting Library/settings views reuse the same services. Personalization centers on skill evidence across all eligible sources, not a required current position or latest resume. Track goal/roadmap completion; the user withdrew separate project progress tracking. The authorized 2026-11-10 redesign preserves the shared-service contracts.

## Retrieval and adaptive-session boundaries

Proposed retrieval pipeline: discover permitted internet resources, fetch with bounded safe networking/parsing, retain source versions and exact section locators, chunk/index locally, retrieve relevant candidate sections against the learning outcome and user prerequisites, validate and publish task/resource links. Choose storage/embedding/ranking tools during implementation; no cloud vector store is assumed. Keep public content discovery separate from workspace-private source retrieval. Personal context spans multiple resumes, local projects and connected sources with explicit inclusion and deduplication. Indexing does not expand filesystem or provider permissions.

Dynamic quiz/interview sessions may be skill-only, project/module-scoped, JD-scoped or a reviewed combination. Persist scoped context and adaptive state; do not require a fake module for a general skill check. Issue immutable question/rubric versions before accepting answers, keep grading inputs protected, evaluate under shared policy and choose subsequent questions within declared depth. Cancellation, restart and retry cannot duplicate issuance or publish against stale sources. These are expanded target contracts, not existing runtime capabilities.

## Proposed stack and packaging

Retain Next.js App Router, React, and TypeScript for the application interface. Proposed defaults: local Node.js runtime, SQLite, and Drizzle if its driver/migration fit is validated. Persist data in the platform's user-data directory, not the repository.

An installed desktop shell should own startup and shutdown. Default candidate: Electron around a loopback-only local Next.js/Node service. This is a candidate, not a settled dependency. First validate packaged Next.js output, Node runtime availability, SQLite driver compatibility, subprocess lifecycle, and current-machine operation. Record the selected shell/runtime in decisions.md before expanding the app. Use development browser access during implementation.

The renderer has no direct filesystem, subprocess, database, or credential access. A narrow bridge/local service handles approved operations. Validate app-local authorization and origins, not just binding to localhost. Do not expose a remote service by default.

Earlier cloud accounts, Better Auth, Neon, hosted storage/queues, Vercel deployment, and GitHub OAuth are not dependencies of this local build. A later sync/account feature requires a separate design.

## Proposed source layout

    src/app/          Routes and views
    src/components/   Small reused/new interaction components
    src/modules/      Domain services, schemas, focused tests
    src/server/       Local database/files, access, jobs, diagnostics
    src/agents/       Shared adapter contract and provider adapters
    src/mcp/          MCP transport and tool schemas
    desktop/          Selected launcher/shell integration
    migrations/       Reviewed local database migrations
    resources/        Reviewed public topic/resource/question fixtures
    tests/            Service/database, adapter-contract, E2E tests
    docs/             Product and engineering source of truth
    implementation/   Reference checkout; not imported wholesale

Avoid a multi-package monorepo until an independently shipped adapter/CLI requires one. Create modules as working behavior needs them, not empty future directories.

## Main flows

Module learning: select project/module → capture approved snapshot → enqueue plan task → agent proposes topic map → validate sources/prerequisites → user adopts version → select resources → issue assessment → validate/grade answers → publish bounded understanding → choose next action.

Career: paste JD → extract requirements with text spans → user reviews version → map eligible evidence → adopt preparation plan → interview session → criterion feedback → proposed learning follow-ups.

MCP: validate client/workspace grant → load bounded context or accept an idempotent evidence submission → call shared services → return a size-limited response/job reference. Submissions remain pending evaluation.

## Durability and version checks

Use persisted local jobs with deduplication keys, attempts, leases, expiry, cancellation and terminal states. Record job creation atomically with the state change requesting it; a dispatcher recovers work after restart.

Do not hold database transactions during agent or network calls. Publish only if the workspace grant, source snapshot, plan generation, and expected current revision are still valid. A cancelled, deleted, or stale run cannot overwrite newer state. Preserve the last valid result on failure.

Local background execution means an app-owned worker/process with explicit lifecycle, not an always-on project watcher. Start with deliberate refresh/capture; add automatic watching only after measured need and user-controlled scope.

## Operations

Stop owned processes and local listeners when the app exits; offer explicit ongoing-job behavior rather than leaving orphan workers. A renderer reload must not kill durable work. Bound job/process concurrency, outputs, disk use, and context size.

Provide redacted run diagnostics, startup failure recovery, migration history, portable export, and tested backup/restore. The first packaged release must work without a separate global Node installation unless that prerequisite is explicitly chosen and disclosed.

## Current expansion implementation

Planner, Sources, Resources, Adaptive, Comparison and Conversations are focused services composed by LearningService inside the same authenticated local runtime. They add no independent deployment or cloud requirement. Durable records precede native CLI tasks; the runtime owns cancellation and restart recovery. Public retrieval uses bounded HTTPS and local heading/lexical indexing. The renderer receives ordinary service state, never database/process access or hidden rubrics. See the 2026-11-10 mvp-status.md section for tested behavior and remaining integration/scoring gates.


## Unified document service — 2026-11-11

Documents composes the existing Sources service with bounded binary parsing, durable index state, a single local embedding worker and SQLite vector/character-span storage. The renderer uploads selected bytes; it receives only document metadata until opening authenticated text detail. Worker code is copied into `dist/document-worker.mjs` for the production runtime. Automatic private retrieval is shared by Conversations, Adaptive and the module Gateway, keeping validation and inclusion/version checks in one service. Public resource retrieval continues to use its separate safe-fetch and section-review service. Profile navigation is replaced by nested Documents detail and legacy-link redirects.
