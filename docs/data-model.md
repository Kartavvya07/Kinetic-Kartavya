# Proposed local data model

## Extensible topic records — 2026-11-14

`plans.topics` retains the original `{ id, relevance }` catalog shape and optionally embeds a custom `definition: { version: 1, title, description, domain, aliases, prerequisites, criterion }`. Normalization stores lowercase unique aliases and sorted prerequisite IDs. Definitions and IDs are immutable once adopted; a conflicting concurrent proposal fails adoption. Only adopted/superseded source-owned plans contribute reusable topic records. Rejected/proposed definitions cannot become accepted topic inventory. Deleting a project cascades through these records; no new global private cache or destructive migration is introduced. A definition deliberately reused in another adopted plan belongs to that independent plan as well. Old question/attempt JSON retains its issued topic/criterion unchanged. Future definition-version upgrades remain a separate migration contract.

Implementation note (2026-11-07): [mvp-status.md](mvp-status.md) records the implemented subset, actual checks and limitations. The design below remains the full target; it is not a claim that every feature or release gate is complete.

Conceptual model for a fresh app, not a migration or a requirement to create every table before the first working slice. Default proposal: SQLite with reviewed migrations, foreign keys, transactional updates, and versioned JSON stored only where appropriate.

Persist application data outside the source tree. Use one schema/business-policy implementation for app, jobs, and MCP.

## Entity groups

| Area                  | Proposed entities and important fields                                                                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Workspace             | Workspaces: ID, data location, preferences, active project/module; explicit scope on all private records                                                                                                                                                                       |
| Goals and roadmaps    | Goal outcome/constraints; adopted roadmap revisions, milestones/tasks, scheduling preferences, status and goal-progress revisions with a declared completion basis; no separate project completion tracker                                                                     |
| Imported sources      | Multiple resumes and supported profile/account sources; source identity, inclusion state, immutable import versions, extracted skill claims, provenance, review/corrections and conflicts; no single-primary-resume requirement                                                |
| Projects              | Projects: workspace, approved real root path, label, description, lifecycle; modules: project, purpose, selected paths, current context/plan pointers                                                                                                                          |
| Context               | Source snapshots: workspace/project/module, generation, optional Git commit, capture time; snapshot files: path, content hash, bounded stored content/ref, locators, inclusion state                                                                                           |
| Topics                | Canonical topics: stable ID, description, aliases, domain; prerequisites: topic links/context; rubrics: immutable version, criterion definitions, assessor eligibility/review state                                                                                            |
| Learning plans        | Module plan versions: snapshot, task/run, proposed/reviewed/adopted/rejected state; module-topic links: relevance, prerequisite role, target criteria, effort range where known                                                                                                |
| Resources/retrieval   | Discovered source URL, exact section/chapter locator, content hash/version, permission/access/freshness, format/language/cost; chunks with heading/path/page/time locators, index/model version, visibility and retrieval provenance; task selections and notes/read progress  |
| Assessments           | Immutable generated question/rubric versions and protected grading data; sessions scoped to skills and/or project/module/JD/goal source versions with basic/advanced depth, policy, adaptive state and assistance; issued assignments and idempotent next-question transitions |
| Attempts and results  | Immutable submitted answers, assignment, idempotency key, assistance context/provenance; criterion results, grader/run/policy version, explanations, limitations, graded/ungradable state                                                                                      |
| Learning history      | Claims, artifact observations, evidence links, source/attempt references; summary revisions: eligible evidence, criterion state, uncertainty, freshness, causal reason                                                                                                         |
| Job preparation       | Saved JDs; versioned reviewed requirement sets with exact text spans, required/preferred labels and topic mappings; coverage records using eligible evidence; preparation plan versions and progress                                                                           |
| Interviews            | Sessions: optional JD/plan, focus, context references, coaching mode; question versions, answer records, assistance, feedback by criterion, follow-up learning references                                                                                                      |
| Agent installations   | Provider, user-selected executable/config endpoint, discovered version, supported capabilities, check result; never copied provider credentials                                                                                                                                |
| Conversations/actions | Private saved conversation/context references; proposed/validated/executed app actions, expected revisions, idempotency keys and actual result links; redacted general diagnostics                                                                                             |
| Permissions           | Workspace/project grants, allowed files/actions/client, expiry/revocation and scope; optional verifiable local client credential references if chosen transport requires them                                                                                                  |
| Execution             | Jobs: kind, owned target/version, deduplication key, state, attempts, lease, cancellation; runs: adapter/executable version, task/schema/prompt versions, input references, status, bounded redacted usage/errors                                                              |
| Operations            | Export/backup/deletion requests; minimal audit events with correlation IDs and no private prompt/content bodies                                                                                                                                                                |

Canonical definitions may ship as reviewed public fixtures. User-created/private topics, resources, and notes must have explicit workspace visibility and must not silently enter a shared/public catalog.

## Relationships

A workspace contains multiple personal sources, projects, goals and saved jobs. Each project contains modules with immutable snapshots/plans; projects remain learning/comparison context without progress tracking. Goal roadmaps select topics, exact resource sections and tasks, retaining their current-scope completion basis across revisions. Personal source versions support deduplicated skill claims/observations and scoped retrieval. Dynamic quiz/interview sessions reference their selected skill/project/JD context and issue question/rubric assignments; a module is not mandatory for skill-only sessions. Attempts reference those immutable assignments. Eligible results and source observations support distinct learning-history revisions.

JD requirements map to canonical topics and applicable criteria, then to evidence. Interview sessions can reference a JD/preparation plan and selected project modules. Their feedback can suggest learning tasks through the same planner.

Agent runs reference permission grants and input versions. Jobs publish results conditionally against current pointers; they never choose authorization scope from model output.

## Constraints

- Use opaque IDs; resolve records with workspace and resource scope, including nested parent relationships. Enforce compatible workspace/parent references through database constraints or equivalent checked transactions.
- Enable SQLite foreign keys on every connection. Choose and test WAL/busy-timeout/connection behavior for the selected driver and desktop runtime.
- Unique version numbers per source/plan/rubric/question; unique operation-scoped idempotency keys; no dependency cycles.
- Adopted versions and submitted attempts are immutable. Current pointers change transactionally with an expected prior revision.
- Require exactly one issued assignment context for each submitted answer. Enforce supported answer schema and grading configuration before accepting/scoring.
- Store unassessed skills without a score; unknown is not zero. Basic overall/subtopic scores and separate optional advanced results reference reviewed scope/rubric/aggregation policy, assistance and assessment history. A position/title or source count cannot create a score.
- Multiple sources with the same claim do not inflate evidence. Bound individual imports and paginate collections rather than imposing a one-resume/latest-source-only rule. Store conflicts and provenance.
- Enforce chunk/source-version ownership and visibility before retrieval and again before publication. Source removal invalidates chunk/index/cache/job dependencies; grading keys must not enter user-visible retrieval.
- Preserve adaptive next-question decisions and issued assignments atomically/idempotently. Scope/depth changes require a new explicit session configuration rather than silently widening a basic check.
- Goal progress references the adopted roadmap scope and declared count/weight basis. Empty scope is unknown, and plan changes retain prior completion history. Reading/task progress does not overwrite assessed skill.
- Reading completion and module completion cannot write assessed-understanding fields.
- Record assistance conditions and whether they are declared, observed, or unknown.
- Bound and paginate lists, stored context, logs, and process output. Index workspace plus parent/status/version fields used by actual queries.
- Use one documented UTC timestamp convention. Preserve question/rubric/source versions needed to explain historical results.

## Lifecycle examples

Module plan: proposed → reviewed → adopted → superseded, with rejected proposals separate.
Assessment: draft → issued → in_progress → submitted → graded | ungradable | processing_failed.
Agent run: queued → starting → running | needs_approval → succeeded | failed | cancelled | stale.
Job: queued → leased/running → succeeded | retry_wait | failed | cancelled.
Source removal: hidden/revoked immediately → dependent processing cancelled → owned content/cache deletion → summaries invalidated → completion recorded.

Deletion must cover stored source copies, excerpts, derived private context, relevant cache entries, and pending job inputs. Removing a Kynetic project does not delete the original project directory. Backup restoration must respect recorded deletion intent before restoring normal service.

## Additive UI/project tables

The reviewed idempotent SQLite schema now also creates `project_tasks` (chosen remote/destination, lifecycle, resulting project reference, bounded redacted error, timestamps) and `interview_drafts` (issued interview FK, bounded draft payload, updated timestamp). Existing tables/data are preserved. Project removal clears its completed clone metadata; interview deletion cascades to its draft. Restore cancels unfinished clone tasks rather than resuming operations copied from a backup. New project/clone directories default to owner-only access.

## Implemented expansion records — 2026-11-10

The additive `002_expansion.sql` contains the actual goals/roadmaps/versions/tasks/events, profile_sources/source_versions, learning_resources/resource_selections/resource_discoveries, adaptive_sessions/issued_questions/adaptive_answers, conversations/conversation_turns/action_receipts tables. Roadmap versions retain their base revision. Issued public questions and protected grading JSON are separate columns; authenticated normal state omits grading. Import snapshots retain reviewed claim spans and source versions. Source/project deletion clears private dependent sessions/conversations while keeping unrelated goal work/history. Public chunks stay distinct from personal imports and carry manual-versus-fetched provenance. Existing module plans and attempts remain in their original tables.

## Conversation execution choices — 2026-11-10

The additive, idempotent `003_conversation_agents.sql` preserves existing conversation/turn tables and adds `conversation_settings` (conversation FK and next-message model) and `conversation_turn_agents` (turn FK, provider, native profile and requested model). Migration backfills legacy turns from their original conversation and records an empty model for native defaults; it does not invent a resolved model. New turns snapshot choices before invocation, so switching providers cannot relabel older responses or change an in-flight request. Turn insertion, execution snapshot and next-message defaults update in one transaction. Both tables cascade on parent deletion and remain covered by existing SQLite backup/restore. Schema-1 backups still migrate on open.

## Daily task planning — 2026-11-11

Additive idempotent `004_task_planning.sql` stores `task_planning`: task FK with cascading deletion, nullable `planned_date` (local `YYYY-MM-DD` calendar date), nullable Eisenhower `priority` (`do`, `schedule`, `delegate`, `eliminate`), and UTC update timestamp. Existing tasks remain unscheduled/unprioritized. Roadmap versions, task status, notes and event history retain their original meaning; retained task IDs retain planning, while retired planning is kept out of Today. Required-task completion ignores planning metadata.

`task.plan` validates 1–100 unique current adopted task IDs before an atomic patch. Date-only changes preserve priorities and priority-only changes preserve dates; null clears a value. Service validation rejects impossible dates, missing/foreign/retired tasks and empty patches. `task.update` optionally saves a full planning object in the same transaction as status/note/history, retaining prerequisite checks. The table is included in ordinary SQLite backup/restore and migrates on Store open without changing the schema-1 compatibility marker. External MCP grants and the conversation action allowlist do not acquire `task.plan` authority.


## Document upload and semantic index — 2026-11-11

Additive idempotent `005_documents.sql` keeps existing profile/source versions. `documents` is keyed by source FK and stores filename, validated MIME, byte count, optional original BLOB, editable category, queued/indexing/ready/failed state, sanitized error, indexed source-version FK, model revision and timestamp. `document_chunks` stores exact character spans, overlapping text and normalized 384-dimensional embeddings under source/version FKs. `document_uses` associates automatically retrieved versions with conversations/module runs, enabling invalidation even without manually selected source IDs. Adaptive sessions keep retrieved passages and version identities in their private context. Deletion cascades through originals and vectors; dependent private sessions/conversations/runs are invalidated or erased. SQLite backups include the originals and index with the existing backup/deletion-intent policy. No separate file-store backup is needed.


## Single goal pathway — 2026-11-11

`goal.save` creates the goal and its draft roadmap atomically, returning `{ id, roadmapId }`. Goal edits update the primary pathway title and invalidate all associated roadmap revisions for stale-proposal protection. `roadmap.create` remains compatible with existing callers but returns the existing primary pathway (oldest creation time, ID tie-breaker); its historical title argument does not create or rename another plan. Legacy goals without a pathway receive one on save/create. `006_goal_roadmap.sql` prevents new sibling roadmaps through an insert trigger, while retaining all existing alternate records. No source, version, task or event is rewritten/deleted. Normal backups retain the trigger and migration is idempotent.

Nullable task dates now mean automatically available goal work in Today, rather than excluded work. Future dates still defer tasks. No planned date is fabricated in storage.

## Saved public listings — 2026-11-24

`job_listing_sources` links a saved Jobs record to its public board listing ID and HTTPS posting URL. Both locators are unique. The row records whether the normalized description hit the local text limit and is deleted with the saved job. Pasted JDs have no listing row.

## Project analysis and quiz scope

Migration `008_project_analysis.sql` adds one analysis record per project with its status, notice and discovered module identities. Analysis writes module snapshots transactionally, reuses identities on rescans, and archives modules whose source disappears during a complete scan. Historical snapshots and attempts remain associated with their original versions. Project-scoped adaptive sessions record the project ID and selected module IDs, snapshot IDs and revisions in their existing context JSON. Earlier session records continue to use their single-module context.
