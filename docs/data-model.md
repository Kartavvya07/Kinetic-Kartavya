# Proposed data model

This is a conceptual PostgreSQL model, not a migration or a final column contract. Use explicit relational keys for ownership and relationships; reserve JSONB for versioned structured outputs and metadata. Generate Better Auth's required schema from the selected configuration.

## Entities

| Entity | Main fields and relationships |
| --- | --- |
| Better Auth entities | Library-managed users, sessions, linked auth accounts, and verification data |
| `user_profiles` | Auth user ID, display preferences, interests, time budget, onboarding state |
| `capabilities` | Stable ID, domain, name, description, aliases, catalog version |
| `capability_prerequisites` | Capability, prerequisite capability, applicability/context; no cycles |
| `rubrics` | Capability, version, criterion definitions, level anchors, approval state |
| `sources` | Owner, type, label, connector ID, lifecycle state, current version, deletion state |
| `source_versions` | Source, owner, content hash, private object reference, extraction reference, captured time |
| `claims` | Owner, capability or unresolved label, asserted description/level, optional source version |
| `evidence_items` | Owner, source version or submission, artifact locator, attribution, capture time, review state |
| `capability_observations` | Owner, capability, evidence, inference, provenance, rubric, processing run, review state |
| `profile_revisions` | Owner, revision number, evidence generation token, policy version, update reason |
| `capability_estimates` | Profile revision, owner, capability, nullable level, confidence reason, freshness, explanation |
| `estimate_evidence` | Estimate-to-observation/result links used to explain a calculation |
| `goals` | Owner, career/project type, description, constraints, lifecycle state, current requirement version |
| `goal_requirement_sets` | Goal, owner, version, generation run, reviewed/adopted state |
| `goal_requirements` | Requirement set, capability, nullable target level, target criteria, importance, rationale |
| `roadmaps` | Owner, goal, version, profile revision, requirement set, generation run, proposal/adoption state |
| `roadmap_steps` | Roadmap, owner, kind, outcome, order, effort, capability links, completion criteria |
| `step_dependencies` | Roadmap, dependent and prerequisite steps; same-roadmap references and no cycles |
| `step_progress` | Owner, step, status, timestamps; carry-forward mapping when adopting a new roadmap |
| `resources` | Curated catalog entry, URL, capability tags, prerequisites, format, known cost/language, last checked |
| `step_resources` | Step, resource, recommendation rationale |
| `projects` / `work_submissions` | Owner, goal/step, project brief, artifact references, revision, submission state |
| `assessments` | Owner, goal/capability scope, task, rubric version, expected effort, secured grading data |
| `assessment_attempts` | Owner, assessment, submitted response/artifact, attempt number, lifecycle state |
| `assessment_results` | Attempt, owner, criterion results, grading run, assessor type, policy, verification eligibility |
| `ai_runs` | Owner, task type, prompt/schema/model versions, input references, usage, status, redacted failure |
| `jobs` / `outbox_events` | Owner, kind, target version, deduplication key, attempts, lease, next retry, state |
| `integration_connections` | Owner, provider, selected scopes/resources, encrypted credential reference, revoked time |
| `agent_credentials` | Owner, credential hash, scopes, expiry, last used, revoked time; later MCP/CLI |
| `audit_events` | Owner/actor, action, target ID, time, correlation ID, minimal non-content metadata |
| `data_requests` | Owner, export/deletion type, scope, workflow state, completion/failure timestamps |

Global catalogs contain reviewed public definitions and resources, never private learner artifacts. User-private custom capabilities can be added with an explicit visibility/ownership model; do not place private text in a global catalog.

## Relationships

```mermaid
erDiagram
    USER ||--o{ SOURCE : owns
    SOURCE ||--o{ SOURCE_VERSION : versions
    SOURCE_VERSION ||--o{ EVIDENCE_ITEM : supports
    EVIDENCE_ITEM ||--o{ OBSERVATION : grounds
    CAPABILITY ||--o{ OBSERVATION : describes
    USER ||--o{ PROFILE_REVISION : has
    PROFILE_REVISION ||--o{ CAPABILITY_ESTIMATE : contains
    USER ||--o{ GOAL : pursues
    GOAL ||--o{ REQUIREMENT_SET : versions
    REQUIREMENT_SET ||--o{ GOAL_REQUIREMENT : contains
    GOAL ||--o{ ROADMAP : versions
    ROADMAP ||--o{ ROADMAP_STEP : contains
    ROADMAP_STEP ||--o{ WORK_SUBMISSION : receives
    ASSESSMENT ||--o{ ASSESSMENT_ATTEMPT : has
    ASSESSMENT_ATTEMPT ||--o| ASSESSMENT_RESULT : yields
```

## Constraints and indexes

- Private records carry an owner ID even when ownership is inferable through a parent. Use composite owner/parent foreign keys or equivalent constraints to prevent cross-owner references, alongside service authorization.
- Unique keys include `(owner_id, revision)` for profiles; `(goal_id, version)` for requirement sets and roadmaps; `(source_id, version)` for source versions; and actor/operation-scoped idempotency keys for writes.
- Use text IDs compatible with Better Auth for auth-user references. App entity IDs may use UUIDs; settle that convention at schema implementation.
- Check nullable levels are within 0-10 when present. Require compatible rubric references for numerical interpretations and assessment verification.
- Index owner plus common list filters, parent foreign keys, job dispatch/retry fields, and external source identity. Paginate lists. Add full-text/vector indexes only for measured queries.
- Use `timestamptz` and UTC storage. Domain versions are immutable after adoption; changes produce new versions. Reject dependency cycles before adoption.
- Maintain at most one adopted/current roadmap per goal through a transactional pointer or partial unique constraint. Adoption checks the expected previous version to prevent lost updates.
- Deletion cascades and retention rules must cover all private child entities, objects, embeddings, caches, and jobs. Avoid orphaning an object reference or retaining private text in an audit record.

## Lifecycle examples

- Source processing: `pending → processing → ready | needs_review | failed | unsupported`; deletion is a separate state that supersedes processing.
- Roadmap: `draft → proposed → adopted → superseded`; rejected proposals remain separate from the active plan.
- Job: `queued → running → succeeded | retry_wait | failed | cancelled`. Claiming/lease expiry must permit safe recovery.
- Assessment attempt: `draft → submitted → grading → graded | ungradable | failed`. Retrying a job is distinct from a new learner attempt.

Versioned history supports explanations, not indefinite retention. If a source is deleted, remove its private content and dependent excerpts, invalidate affected estimates, and mark historical explanations as unavailable rather than retaining hidden copies. See [security-and-privacy.md](security-and-privacy.md).
